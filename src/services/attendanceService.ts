import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ATTENDANCE_COLLECTION,
  AttendanceRecord,
  AttendanceStatus,
  BLUEPRINT_LIMITS,
  LOCAL_CACHE_KEY,
  NewAttendancePayload,
  ShiftId,
} from '../types/attendance';

const FIRESTORE_TIMEOUT_MS = 6000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => reject(new Error(label)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== undefined) clearTimeout(timerId);
  });
}

export function sanitizeAndValidatePayload(
  input: NewAttendancePayload
): NewAttendancePayload {
  const name = input.name.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX);
  const noteRaw = input.note.trim();
  const note = (noteRaw.length > 0 ? noteRaw : '-').slice(0, BLUEPRINT_LIMITS.NOTE_MAX);
  const shift: ShiftId = ['1', '2', '3'].includes(input.shift) ? input.shift : '1';
  const status: AttendanceStatus = ['Hadir', 'Terlambat', 'Izin/Backup'].includes(input.status)
    ? input.status
    : 'Hadir';

  if (name.length < BLUEPRINT_LIMITS.NAME_MIN) {
    throw new Error('Nama anggota wajib diisi.');
  }
  if (!BLUEPRINT_LIMITS.DATE_KEY_PATTERN.test(input.dateKey)) {
    throw new Error('Format tanggal tidak valid.');
  }
  if (!BLUEPRINT_LIMITS.TIME_STR_PATTERN.test(input.timeStr)) {
    throw new Error('Format waktu tidak valid.');
  }
  if (
    !BLUEPRINT_LIMITS.CLIENT_SYNC_ID_PATTERN.test(input.clientSyncId) ||
    input.clientSyncId.length < BLUEPRINT_LIMITS.CLIENT_SYNC_ID_MIN ||
    input.clientSyncId.length > BLUEPRINT_LIMITS.CLIENT_SYNC_ID_MAX
  ) {
    throw new Error('ID sinkronisasi tidak valid.');
  }

  return {
    name,
    shift,
    status,
    note,
    dateKey: input.dateKey,
    timeStr: input.timeStr,
    createdAtMs: input.createdAtMs,
    clientSyncId: input.clientSyncId,
  };
}

export function readLocalCache(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AttendanceRecord[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalCache(records: AttendanceRecord[]): void {
  try {
    const slim = records.slice(-500);
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(slim));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildRecordDedupKey(record: Pick<AttendanceRecord, 'dateKey' | 'shift' | 'name'>): string {
  return `${record.dateKey}::${record.shift}::${record.name.trim().toLowerCase()}`;
}

export function isLocalOnlyId(id: string): boolean {
  return id.startsWith('opt-') || id.startsWith('local-');
}

export function subscribeDateRecords(
  dateKey: string,
  onData: (records: AttendanceRecord[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const colRef = collection(db, ATTENDANCE_COLLECTION);
  const q = query(colRef, where('dateKey', '==', dateKey), limit(20));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: AttendanceRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          clientSyncId: String(data.clientSyncId ?? docSnap.id),
          name: String(data.name ?? ''),
          shift: (['1', '2', '3'].includes(String(data.shift)) ? String(data.shift) : '1') as ShiftId,
          status: (['Hadir', 'Terlambat', 'Izin/Backup'].includes(String(data.status))
            ? String(data.status)
            : 'Hadir') as AttendanceStatus,
          note: String(data.note ?? '-'),
          dateKey: String(data.dateKey ?? dateKey),
          timeStr: String(data.timeStr ?? '00:00:00'),
          createdAtMs: typeof data.createdAtMs === 'number' ? data.createdAtMs : 0,
          syncState: 'synced',
        });
      });
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(items);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, ATTENDANCE_COLLECTION);
      onError(info.error);
    }
  );
}

export async function createAttendanceRecord(
  rawPayload: NewAttendancePayload
): Promise<string> {
  const payload = sanitizeAndValidatePayload(rawPayload);
  const colRef = collection(db, ATTENDANCE_COLLECTION);
  try {
    const docRef = await withTimeout(
      addDoc(colRef, payload),
      FIRESTORE_TIMEOUT_MS,
      'Timeout saat menyimpan ke server Firestore'
    );
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, ATTENDANCE_COLLECTION);
    throw error;
  }
}

export async function deleteAttendanceRecord(recordId: string): Promise<void> {
  if (isLocalOnlyId(recordId)) return;
  const docPath = `${ATTENDANCE_COLLECTION}/${recordId}`;
  try {
    await withTimeout(
      deleteDoc(doc(db, ATTENDANCE_COLLECTION, recordId)),
      FIRESTORE_TIMEOUT_MS,
      'Timeout saat menghapus dari server Firestore'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
    throw error;
  }
}

export async function deleteMultipleAttendanceRecords(recordIds: string[]): Promise<void> {
  const remoteIds = recordIds.filter((id) => id && !isLocalOnlyId(id));
  if (remoteIds.length === 0) return;
  try {
    await withTimeout(
      Promise.all(remoteIds.map((id) => deleteDoc(doc(db, ATTENDANCE_COLLECTION, id)))),
      FIRESTORE_TIMEOUT_MS,
      'Timeout saat mereset data di server Firestore'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, ATTENDANCE_COLLECTION);
    throw error;
  }
}

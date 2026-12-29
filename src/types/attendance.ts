export type ShiftId = '1' | '2' | '3';

export type AttendanceStatus = 'Hadir' | 'Terlambat' | 'Izin/Backup';

export type SyncState = 'synced' | 'pending' | 'retry';

export interface AttendanceRecord {
  id: string;
  clientSyncId: string;
  name: string;
  shift: ShiftId;
  status: AttendanceStatus;
  note: string;
  dateKey: string;
  timeStr: string;
  createdAtMs: number;
  syncState?: SyncState;
}

export interface NewAttendancePayload {
  name: string;
  shift: ShiftId;
  status: AttendanceStatus;
  note: string;
  dateKey: string;
  timeStr: string;
  createdAtMs: number;
  clientSyncId: string;
}

export interface ShiftMeta {
  id: ShiftId;
  name: string;
  shortName: string;
  timeRange: string;
  labelWib: string;
}

// Validation constants synced verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  NAME_MIN: 1,
  NAME_MAX: 45,
  NOTE_MIN: 1,
  NOTE_MAX: 60,
  CLIENT_SYNC_ID_MIN: 4,
  CLIENT_SYNC_ID_MAX: 64,
  DATE_KEY_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  TIME_STR_PATTERN: /^\d{2}:\d{2}:\d{2}$/,
  CLIENT_SYNC_ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
} as const;

export const MAX_SLOTS_PER_SHIFT = 4;
export const TOTAL_DAILY_SLOTS = MAX_SLOTS_PER_SHIFT * 3;
export const ATTENDANCE_COLLECTION = 'attendance_records';
export const LOCAL_CACHE_KEY = 'absensi_bps_records_cache_v1';

export const SHIFT_ORDER: readonly ShiftId[] = ['1', '2', '3'];

export const SHIFT_CONFIG: Record<ShiftId, ShiftMeta> = {
  '1': {
    id: '1',
    name: 'Shift 1 (Pagi)',
    shortName: 'Shift 1 Pagi',
    timeRange: '07:00 - 15:00',
    labelWib: '07:00 - 15:00 WIB',
  },
  '2': {
    id: '2',
    name: 'Shift 2 (Siang/Sore)',
    shortName: 'Shift 2 Siang',
    timeRange: '15:00 - 23:00',
    labelWib: '15:00 - 23:00 WIB',
  },
  '3': {
    id: '3',
    name: 'Shift 3 (Malam)',
    shortName: 'Shift 3 Malam',
    timeRange: '23:00 - 07:00',
    labelWib: '23:00 - 07:00 WIB',
  },
};

export const ATTENDANCE_STATUS_OPTIONS: readonly { value: AttendanceStatus; label: string }[] = [
  { value: 'Hadir', label: 'Hadir' },
  { value: 'Terlambat', label: 'Terlambat' },
  { value: 'Izin/Backup', label: 'Izin / Backup' },
];

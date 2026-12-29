import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CapacitySummaryBar } from './components/CapacitySummaryBar';
import { CheckInForm } from './components/CheckInForm';
import { ConfirmModal } from './components/ConfirmModal';
import { GlobalActionBar } from './components/GlobalActionBar';
import { ConnectionState, HeaderBanner } from './components/HeaderBanner';
import { ShiftCard } from './components/ShiftCard';
import { ToastContainer, ToastItem, ToastType } from './components/ToastContainer';
import { testConnection } from './lib/firebase';
import {
  buildRecordDedupKey,
  createAttendanceRecord,
  deleteAttendanceRecord,
  deleteMultipleAttendanceRecords,
  isLocalOnlyId,
  readLocalCache,
  subscribeDateRecords,
  writeLocalCache,
} from './services/attendanceService';
import {
  AttendanceRecord,
  AttendanceStatus,
  BLUEPRINT_LIMITS,
  MAX_SLOTS_PER_SHIFT,
  SHIFT_CONFIG,
  SHIFT_ORDER,
  ShiftId,
} from './types/attendance';
import {
  buildAllShiftsWhatsAppReport,
  buildCsvContent,
  buildSingleShiftWhatsAppReport,
  copyTextToClipboard,
  detectCurrentActiveShift,
  formatDateKeyToIndonesian,
  formatDateObjectToIndonesian,
  getCurrentTimeString,
  getTodayDateKey,
  triggerCsvDownload,
} from './utils/dateAndFormat';

interface PendingConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export default function App() {
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayDateKey());
  const [selectedShift, setSelectedShift] = useState<ShiftId>(() =>
    detectCurrentActiveShift(new Date())
  );
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>(() => readLocalCache());
  const [isLoadingDate, setIsLoadingDate] = useState<boolean>(true);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [connectionLabel, setConnectionLabel] = useState<string>('Menghubungkan...');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<PendingConfirmState | null>(null);

  const pendingSyncRef = useRef<Map<string, AttendanceRecord>>(new Map());
  const inFlightSyncIdsRef = useRef<Set<string>>(new Set());
  const recentlySyncedRef = useRef<Map<string, number>>(new Map());
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const todayDateKey = getTodayDateKey(now);
  const activeShiftId = detectCurrentActiveShift(now);
  const liveDateText = formatDateObjectToIndonesian(now);
  const liveTimeText = getCurrentTimeString(now);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, message: string, type: ToastType = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, 3800);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  // Clean up toast timers on unmount
  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Real-time Indonesian clock (updates every second)
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Startup connection check
  useEffect(() => {
    let cancelled = false;
    testConnection().then((ok) => {
      if (!cancelled && !ok) {
        setConnectionState('offline');
        setConnectionLabel('Mode Sesi Lokal');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Flush optimistic queue to Firestore
  const flushPendingQueue = useCallback(async () => {
    const entries = Array.from(pendingSyncRef.current.entries());
    if (entries.length === 0) return;

    for (const [syncId, rec] of entries) {
      if (inFlightSyncIdsRef.current.has(syncId)) continue;
      inFlightSyncIdsRef.current.add(syncId);
      setConnectionState('syncing');
      setConnectionLabel(`Sinkronisasi (${pendingSyncRef.current.size})...`);

      try {
        const remoteId = await createAttendanceRecord({
          name: rec.name,
          shift: rec.shift,
          status: rec.status,
          note: rec.note,
          dateKey: rec.dateKey,
          timeStr: rec.timeStr,
          createdAtMs: rec.createdAtMs,
          clientSyncId: syncId,
        });

        pendingSyncRef.current.delete(syncId);
        inFlightSyncIdsRef.current.delete(syncId);
        recentlySyncedRef.current.set(syncId, Date.now() + 15000);

        setAllRecords((prev) => {
          const next = prev.map((item) =>
            item.clientSyncId === syncId
              ? { ...item, id: remoteId, syncState: 'synced' as const }
              : item
          );
          writeLocalCache(next);
          return next;
        });

        if (pendingSyncRef.current.size === 0) {
          setConnectionState('live');
          setConnectionLabel('Live Publik · Terhubung');
        }
      } catch {
        inFlightSyncIdsRef.current.delete(syncId);
        setAllRecords((prev) =>
          prev.map((item) =>
            item.clientSyncId === syncId ? { ...item, syncState: 'retry' as const } : item
          )
        );
        setConnectionState('offline');
        setConnectionLabel('Menunggu Sync Ulang');
      }
    }
  }, []);

  // Retry pending queue when browser reconnects
  useEffect(() => {
    const handleOnline = () => {
      flushPendingQueue();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [flushPendingQueue]);

  // Real-time Firestore listener scoped by selectedDateKey
  useEffect(() => {
    setIsLoadingDate(true);

    const unsubscribe = subscribeDateRecords(
      selectedDateKey,
      (remoteForDate) => {
        const nowMs = Date.now();
        for (const [syncId, exp] of recentlySyncedRef.current.entries()) {
          if (exp <= nowMs) recentlySyncedRef.current.delete(syncId);
        }

        setAllRecords((prevAll) => {
          const otherDates = prevAll.filter((r) => r.dateKey !== selectedDateKey);
          const mergedById = new Map<string, AttendanceRecord>();
          const remoteDedupKeys = new Set<string>();

          for (const rec of remoteForDate) {
            mergedById.set(rec.id, { ...rec, syncState: 'synced' });
            remoteDedupKeys.add(buildRecordDedupKey(rec));
          }

          // Reconcile pending queue entries for the selected date
          for (const [syncId, pendingRec] of pendingSyncRef.current.entries()) {
            if (pendingRec.dateKey !== selectedDateKey) continue;
            const existsRemotely = remoteForDate.some(
              (r) =>
                r.clientSyncId === syncId ||
                buildRecordDedupKey(r) === buildRecordDedupKey(pendingRec)
            );
            if (existsRemotely) {
              pendingSyncRef.current.delete(syncId);
              recentlySyncedRef.current.set(syncId, nowMs + 15000);
            } else if (!mergedById.has(pendingRec.id)) {
              mergedById.set(pendingRec.id, { ...pendingRec, syncState: 'pending' });
            }
          }

          // Prevent flicker if snapshot arrives slightly before a recently synced write is indexed
          const prevForDate = prevAll.filter((r) => r.dateKey === selectedDateKey);
          for (const localRec of prevForDate) {
            if (
              recentlySyncedRef.current.has(localRec.clientSyncId) &&
              !remoteDedupKeys.has(buildRecordDedupKey(localRec)) &&
              !mergedById.has(localRec.id)
            ) {
              mergedById.set(localRec.id, localRec);
            }
          }

          const mergedForDate = Array.from(mergedById.values()).sort(
            (a, b) => a.createdAtMs - b.createdAtMs
          );
          const combined = [...otherDates, ...mergedForDate].sort(
            (a, b) => a.createdAtMs - b.createdAtMs
          );
          writeLocalCache(combined);
          return combined;
        });

        setIsLoadingDate(false);
        if (pendingSyncRef.current.size > 0) {
          setConnectionState('syncing');
          setConnectionLabel(`Sinkronisasi (${pendingSyncRef.current.size})...`);
        } else {
          setConnectionState('live');
          setConnectionLabel('Live Publik · Terhubung');
        }
      },
      () => {
        setIsLoadingDate(false);
        setConnectionState('offline');
        setConnectionLabel('Mode Sesi Lokal');
      }
    );

    return () => {
      unsubscribe();
    };
  }, [selectedDateKey]);

  const recordsForDate = useMemo(
    () =>
      allRecords
        .filter((r) => r.dateKey === selectedDateKey)
        .sort((a, b) => a.createdAtMs - b.createdAtMs),
    [allRecords, selectedDateKey]
  );

  const recordsByShift = useMemo(() => {
    const grouped: Record<ShiftId, AttendanceRecord[]> = { '1': [], '2': [], '3': [] };
    for (const r of recordsForDate) {
      grouped[r.shift].push(r);
    }
    return grouped;
  }, [recordsForDate]);

  const shiftCounts = useMemo<Record<ShiftId, number>>(
    () => ({
      '1': recordsByShift['1'].length,
      '2': recordsByShift['2'].length,
      '3': recordsByShift['3'].length,
    }),
    [recordsByShift]
  );

  const handleSubmitAttendance = useCallback(
    (input: {
      name: string;
      shift: ShiftId;
      status: AttendanceStatus;
      note: string;
    }): boolean => {
      const cleanName = input.name.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX);
      const cleanNote = input.note.trim().slice(0, BLUEPRINT_LIMITS.NOTE_MAX) || '-';

      if (!cleanName) {
        showToast(
          'Nama Wajib Diisi',
          'Silakan masukkan nama anggota terlebih dahulu.',
          'warning'
        );
        return false;
      }

      const shiftRecords = recordsByShift[input.shift];
      if (shiftRecords.length >= MAX_SLOTS_PER_SHIFT) {
        showToast(
          'Kuota Shift Penuh!',
          `${SHIFT_CONFIG[input.shift].name} sudah terisi penuh (4/4 anggota).`,
          'error'
        );
        return false;
      }

      const isDuplicate = shiftRecords.some(
        (r) => r.name.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (isDuplicate) {
        showToast(
          'Sudah Tercatat',
          `${cleanName} sudah terdaftar pada ${SHIFT_CONFIG[input.shift].shortName} tanggal ini.`,
          'warning'
        );
        return false;
      }

      const nowMs = Date.now();
      const timeStr = getCurrentTimeString(new Date(nowMs));
      const clientSyncId = `sync-${nowMs}-${Math.random().toString(36).slice(2, 8)}`;

      const optimisticRecord: AttendanceRecord = {
        id: `opt-${clientSyncId}`,
        clientSyncId,
        name: cleanName,
        shift: input.shift,
        status: input.status,
        note: cleanNote,
        dateKey: selectedDateKey,
        timeStr,
        createdAtMs: nowMs,
        syncState: 'pending',
      };

      pendingSyncRef.current.set(clientSyncId, optimisticRecord);

      setAllRecords((prev) => {
        const next = [...prev, optimisticRecord].sort(
          (a, b) => a.createdAtMs - b.createdAtMs
        );
        writeLocalCache(next);
        return next;
      });

      showToast(
        'Absensi Tercatat',
        `${cleanName} masuk ke ${SHIFT_CONFIG[input.shift].shortName} (${timeStr}).`,
        'success'
      );

      // Background non-blocking Firestore sync
      void flushPendingQueue();
      return true;
    },
    [flushPendingQueue, recordsByShift, selectedDateKey, showToast]
  );

  const handleRequestDeleteRecord = useCallback(
    (record: AttendanceRecord) => {
      setConfirmState({
        title: 'Hapus Data Kehadiran?',
        message: `Hapus absensi atas nama "${record.name}" dari ${SHIFT_CONFIG[record.shift].name}?`,
        confirmLabel: 'Ya, Hapus',
        onConfirm: () => {
          setConfirmState(null);
          pendingSyncRef.current.delete(record.clientSyncId);
          recentlySyncedRef.current.delete(record.clientSyncId);

          setAllRecords((prev) => {
            const next = prev.filter((item) => item.id !== record.id);
            writeLocalCache(next);
            return next;
          });

          showToast('Slot Dikosongkan', `Data ${record.name} telah dihapus.`, 'info');

          if (!isLocalOnlyId(record.id)) {
            deleteAttendanceRecord(record.id).catch(() => {
              setConnectionState('offline');
              setConnectionLabel('Gagal Hapus di Server');
              showToast(
                'Sinkronisasi Tertunda',
                `Data ${record.name} dihapus lokal, namun server belum merespons.`,
                'warning'
              );
            });
          }
        },
      });
    },
    [showToast]
  );

  const handleRequestResetDate = useCallback(() => {
    if (recordsForDate.length === 0) {
      showToast(
        'Data Sudah Kosong',
        'Tidak ada catatan absensi pada tanggal yang dipilih.',
        'info'
      );
      return;
    }

    const humanDate = formatDateKeyToIndonesian(selectedDateKey);
    const snapshotToDelete = [...recordsForDate];

    setConfirmState({
      title: 'Reset Seluruh Absensi Tanggal Ini?',
      message: `Semua (${snapshotToDelete.length}) catatan kehadiran pada ${humanDate} akan dihapus permanen untuk memulai jadwal baru.`,
      confirmLabel: 'Ya, Reset Semua',
      onConfirm: () => {
        setConfirmState(null);
        for (const rec of snapshotToDelete) {
          pendingSyncRef.current.delete(rec.clientSyncId);
          recentlySyncedRef.current.delete(rec.clientSyncId);
        }

        setAllRecords((prev) => {
          const next = prev.filter((r) => r.dateKey !== selectedDateKey);
          writeLocalCache(next);
          return next;
        });

        showToast(
          'Reset Berhasil',
          `Seluruh data absensi tanggal ${humanDate} telah dibersihkan.`,
          'success'
        );

        const remoteIds = snapshotToDelete.map((r) => r.id);
        deleteMultipleAttendanceRecords(remoteIds).catch(() => {
          setConnectionState('offline');
          setConnectionLabel('Gagal Reset di Server');
          showToast(
            'Sinkronisasi Tertunda',
            'Data dibersihkan lokal, namun server belum merespons reset.',
            'warning'
          );
        });
      },
    });
  }, [recordsForDate, selectedDateKey, showToast]);

  const handleCopySingleShiftWa = useCallback(
    async (shiftId: ShiftId) => {
      const cfg = SHIFT_CONFIG[shiftId];
      const text = buildSingleShiftWhatsAppReport(shiftId, selectedDateKey, recordsForDate);
      const ok = await copyTextToClipboard(text);
      if (ok) {
        showToast(
          `Laporan ${cfg.shortName} Disalin!`,
          `Laporan WhatsApp ${cfg.name} (${shiftCounts[shiftId]}/4 anggota) berhasil disalin.`,
          'success'
        );
      } else {
        showToast(
          'Gagal Menyalin',
          'Browser tidak mengizinkan penyalinan otomatis.',
          'error'
        );
      }
    },
    [recordsForDate, selectedDateKey, shiftCounts, showToast]
  );

  const handleCopyAllShiftsWa = useCallback(async () => {
    const text = buildAllShiftsWhatsAppReport(selectedDateKey, recordsForDate);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast(
        'Laporan Lengkap Disalin!',
        'Format laporan WhatsApp semua shift berhasil disalin ke clipboard.',
        'success'
      );
    } else {
      showToast(
        'Gagal Menyalin',
        'Browser tidak mengizinkan penyalinan otomatis.',
        'error'
      );
    }
  }, [recordsForDate, selectedDateKey, showToast]);

  const handleDownloadCsv = useCallback(() => {
    const csvContent = buildCsvContent(selectedDateKey, recordsForDate);
    triggerCsvDownload(selectedDateKey, csvContent);
    showToast(
      'CSV Diunduh',
      `File ABsenbps_${selectedDateKey}.csv berhasil disimpan.`,
      'success'
    );
  }, [recordsForDate, selectedDateKey, showToast]);

  const handleResetToToday = useCallback(() => {
    const today = getTodayDateKey();
    setSelectedDateKey(today);
    showToast(
      'Tanggal Hari Ini',
      `Menampilkan data untuk ${formatDateKeyToIndonesian(today)}.`,
      'info'
    );
  }, [showToast]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <ConfirmModal
        open={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <HeaderBanner
        connectionState={connectionState}
        connectionLabel={connectionLabel}
        liveDateText={liveDateText}
        liveTimeText={liveTimeText}
        activeShiftId={activeShiftId}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <CapacitySummaryBar
          totalFilled={recordsForDate.length}
          selectedDateKey={selectedDateKey}
          isToday={selectedDateKey === todayDateKey}
          onDateChange={setSelectedDateKey}
          onResetToToday={handleResetToToday}
        />

        <CheckInForm
          selectedShift={selectedShift}
          onShiftChange={setSelectedShift}
          shiftCounts={shiftCounts}
          onSubmitAttendance={handleSubmitAttendance}
        />

        <section aria-label="Papan Pantau 3 Shift">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {SHIFT_ORDER.map((shiftId) => (
              <ShiftCard
                key={shiftId}
                shiftId={shiftId}
                records={recordsByShift[shiftId]}
                isActiveNow={selectedDateKey === todayDateKey && activeShiftId === shiftId}
                isLoading={isLoadingDate}
                onCopyWhatsApp={handleCopySingleShiftWa}
                onDeleteRecord={handleRequestDeleteRecord}
              />
            ))}
          </div>
        </section>

        <GlobalActionBar
          totalRecordsForDate={recordsForDate.length}
          onCopyAllWhatsApp={handleCopyAllShiftsWa}
          onDownloadCsv={handleDownloadCsv}
          onResetDate={handleRequestResetDate}
        />
      </main>

      <footer className="bg-slate-900 border-t border-slate-800 py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p className="font-bold text-slate-200">
            ABsenbps &middot; Sistem Monitoring Kehadiran Shift Real-Time
          </p>
          <p className="font-semibold text-slate-400">
            Sinkronisasi publik real-time &middot; {formatDateKeyToIndonesian(selectedDateKey)}
          </p>
        </div>
      </footer>
    </div>
  );
}

import {
  Check,
  Clock,
  CloudSun,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceStatus,
  MAX_SLOTS_PER_SHIFT,
  SHIFT_CONFIG,
  ShiftId,
} from '../types/attendance';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ShiftCardProps {
  shiftId: ShiftId;
  records: AttendanceRecord[];
  isActiveNow: boolean;
  isLoading: boolean;
  onCopyWhatsApp: (shiftId: ShiftId) => void;
  onDeleteRecord: (record: AttendanceRecord) => void;
}

const SHIFT_THEME: Record<
  ShiftId,
  {
    headerBg: string;
    headerBorder: string;
    iconBg: string;
    timeText: string;
    subLabel: string;
    Icon: typeof Sun;
  }
> = {
  '1': {
    headerBg: 'bg-gradient-to-r from-amber-950/70 to-slate-900',
    headerBorder: 'border-amber-900/50',
    iconBg: 'bg-amber-500 text-slate-950',
    timeText: 'text-amber-300',
    subLabel: 'text-amber-300/90',
    Icon: Sun,
  },
  '2': {
    headerBg: 'bg-gradient-to-r from-sky-950/70 to-slate-900',
    headerBorder: 'border-sky-900/50',
    iconBg: 'bg-sky-500 text-slate-950',
    timeText: 'text-sky-300',
    subLabel: 'text-sky-300/90',
    Icon: CloudSun,
  },
  '3': {
    headerBg: 'bg-gradient-to-r from-indigo-950/80 to-slate-900',
    headerBorder: 'border-indigo-900/50',
    iconBg: 'bg-indigo-500 text-white',
    timeText: 'text-indigo-300',
    subLabel: 'text-indigo-300/90',
    Icon: Moon,
  },
};

function StatusIndicator({ status }: { status: AttendanceStatus }) {
  if (status === 'Terlambat') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
        <Clock className="w-3 h-3" />
        <span>Terlambat</span>
      </span>
    );
  }
  if (status === 'Izin/Backup') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-300">
        <ShieldCheck className="w-3 h-3" />
        <span>Izin/Backup</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
      <Check className="w-3 h-3" />
      <span>Hadir</span>
    </span>
  );
}

export function ShiftCard({
  shiftId,
  records,
  isActiveNow,
  isLoading,
  onCopyWhatsApp,
  onDeleteRecord,
}: ShiftCardProps) {
  const cfg = SHIFT_CONFIG[shiftId];
  const theme = SHIFT_THEME[shiftId];
  const ShiftIcon = theme.Icon;
  const isFull = records.length >= MAX_SLOTS_PER_SHIFT;

  return (
    <article
      className={`bg-slate-900 rounded-2xl border flex flex-col overflow-hidden transition-colors ${
        isActiveNow ? 'border-blue-500/70' : 'border-slate-800'
      }`}
    >
      {/* Shift Header */}
      <div
        className={`p-4 sm:p-5 ${theme.headerBg} border-b ${theme.headerBorder} flex items-center justify-between gap-2`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl ${theme.iconBg} flex items-center justify-center shrink-0`}
          >
            <ShiftIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-extrabold text-white text-base truncate">
              {cfg.name}
            </h3>
            <p className={`text-xs font-bold font-mono tabular-nums ${theme.timeText}`}>
              {cfg.labelWib}
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono tabular-nums whitespace-nowrap shrink-0 border ${
            isFull
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-slate-950/90 text-slate-200 border-slate-700'
          }`}
        >
          {records.length}/{MAX_SLOTS_PER_SHIFT} Anggota
        </span>
      </div>

      {/* Report Action Sub-bar */}
      <div className="px-4 sm:px-5 py-2.5 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-2">
        <span className={`text-[11px] font-bold ${theme.subLabel} truncate`}>
          Laporan Khusus Shift {shiftId}
          {isActiveNow ? ' · Sedang Berjalan' : ''}
        </span>
        <button
          type="button"
          onClick={() => onCopyWhatsApp(shiftId)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <WhatsAppIcon className="w-3.5 h-3.5" />
          <span>Salin WA</span>
        </button>
      </div>

      {/* 4 Attendance Slots */}
      <div className="p-4 sm:p-5 space-y-2.5 flex-1">
        {isLoading && records.length === 0
          ? Array.from({ length: MAX_SLOTS_PER_SHIFT }, (_, idx) => (
              <div
                key={`skel-${shiftId}-${idx}`}
                className="rounded-xl border border-slate-800 bg-slate-800/40 p-3 animate-pulse flex items-center gap-2.5"
              >
                <div className="w-6 h-6 rounded-lg bg-slate-700 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 bg-slate-700 rounded w-2/3" />
                  <div className="h-2.5 bg-slate-800 rounded w-1/3" />
                </div>
              </div>
            ))
          : Array.from({ length: MAX_SLOTS_PER_SHIFT }, (_, idx) => {
              const record = records[idx];
              const slotNumber = idx + 1;

              if (record) {
                const hasNote = record.note && record.note !== '-';
                return (
                  <div
                    key={record.id}
                    className="group rounded-xl border border-slate-700/80 bg-slate-800/75 hover:bg-slate-800 hover:border-blue-500/70 p-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-extrabold font-mono tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                          {slotNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-extrabold text-white truncate">
                              {record.name}
                            </p>
                            {record.syncState === 'pending' && (
                              <span
                                title="Sedang menyinkronkan ke server..."
                                className="text-sky-400 shrink-0"
                              >
                                <UploadCloud className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                            <StatusIndicator status={record.status} />
                            <span className="text-slate-600 text-xs" aria-hidden="true">
                              &middot;
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums font-bold text-slate-300">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {record.timeStr}
                            </span>
                          </div>
                          {hasNote && (
                            <p
                              className="text-xs font-semibold text-slate-300 mt-1.5 italic truncate"
                              title={record.note}
                            >
                              &ldquo;{record.note}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record)}
                        title={`Hapus ${record.name} dari slot ${slotNumber}`}
                        aria-label={`Hapus ${record.name} dari ${cfg.name}`}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/90 flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={`empty-${shiftId}-${slotNumber}`}
                  className="rounded-xl border border-dashed border-slate-700/90 bg-slate-950/40 p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-400 text-xs font-bold font-mono tabular-nums flex items-center justify-center shrink-0">
                      {slotNumber}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 italic truncate">
                      Menunggu anggota...
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 shrink-0">
                    Kosong
                  </span>
                </div>
              );
            })}
      </div>
    </article>
  );
}

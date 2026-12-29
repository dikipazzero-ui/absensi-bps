import { CalendarCheck, Clock, Zap } from 'lucide-react';
import { SHIFT_CONFIG, ShiftId } from '../types/attendance';

export type ConnectionState = 'connecting' | 'live' | 'syncing' | 'offline';

interface HeaderBannerProps {
  connectionState: ConnectionState;
  connectionLabel: string;
  liveDateText: string;
  liveTimeText: string;
  activeShiftId: ShiftId;
}

const SYNC_STYLE: Record<ConnectionState, { dot: string; text: string }> = {
  live: { dot: 'bg-emerald-400 animate-pulse', text: 'text-emerald-300' },
  syncing: { dot: 'bg-sky-400 animate-ping', text: 'text-sky-300' },
  connecting: { dot: 'bg-amber-400 animate-pulse', text: 'text-amber-300' },
  offline: { dot: 'bg-slate-400', text: 'text-slate-300' },
};

const APP_LOGO_SRC = '/assets/aistudio/eab2f7d4-e454-4817-b887-a2730bbcbacc_04b18f4c.jpeg';

export function HeaderBanner({
  connectionState,
  connectionLabel,
  liveDateText,
  liveTimeText,
  activeShiftId,
}: HeaderBannerProps) {
  const syncStyle = SYNC_STYLE[connectionState];

  return (
    <header className="bg-slate-900/95 border-b border-slate-800 md:sticky md:top-0 z-30 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Brand Title */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white p-1 border border-slate-700/60 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={APP_LOGO_SRC}
                alt="Logo ABsenbps"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
                  ABsenbps
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${syncStyle.text}`}
                  aria-live="polite"
                >
                  <span className={`w-2 h-2 rounded-full ${syncStyle.dot}`} aria-hidden="true" />
                  <span>{connectionLabel}</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 font-semibold mt-0.5 truncate">
                Papan Pantau Kehadiran Publik &middot; 3 Shift &times; 4 Anggota
              </p>
            </div>
          </div>

          {/* Real-time Date, Clock & Active Shift Strip */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4 bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 text-blue-400 flex items-center justify-center shrink-0">
                <CalendarCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 leading-none">
                  Hari &amp; Tanggal
                </p>
                <p className="text-xs sm:text-sm font-bold text-white mt-1 whitespace-nowrap">
                  {liveDateText}
                </p>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-700 hidden sm:block" aria-hidden="true" />

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-700 text-emerald-400 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 leading-none">
                  Waktu Sekarang
                </p>
                <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-white mt-1 whitespace-nowrap">
                  {liveTimeText} WIB
                </p>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-700 hidden md:block" aria-hidden="true" />

            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-300 bg-blue-950/90 border border-blue-800/80 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0">
              <Zap className="w-3.5 h-3.5 text-blue-400" />
              <span>Aktif: {SHIFT_CONFIG[activeShiftId].shortName}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

import { Calendar, Filter } from 'lucide-react';
import { TOTAL_DAILY_SLOTS } from '../types/attendance';

interface CapacitySummaryBarProps {
  totalFilled: number;
  selectedDateKey: string;
  isToday: boolean;
  onDateChange: (dateKey: string) => void;
  onResetToToday: () => void;
}

export function CapacitySummaryBar({
  totalFilled,
  selectedDateKey,
  isToday,
  onDateChange,
  onResetToToday,
}: CapacitySummaryBarProps) {
  const percentage = Math.min(100, Math.round((totalFilled / TOTAL_DAILY_SLOTS) * 100));

  return (
    <section className="bg-slate-900 rounded-2xl border border-slate-800 p-4 sm:p-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Daily Capacity Progress */}
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-sm font-extrabold text-white">
              Kapasitas Kehadiran Harian
            </h2>
            <span className="text-xs sm:text-sm font-bold font-mono tabular-nums text-blue-300">
              {totalFilled} / {TOTAL_DAILY_SLOTS} Slot Terisi ({percentage}%)
            </span>
          </div>
          <div
            className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/80"
            role="progressbar"
            aria-valuenow={totalFilled}
            aria-valuemin={0}
            aria-valuemax={TOTAL_DAILY_SLOTS}
            aria-label="Kapasitas kehadiran harian"
          >
            <div
              className={`h-full rounded-full transition-transform duration-300 origin-left ${
                totalFilled >= TOTAL_DAILY_SLOTS ? 'bg-emerald-500' : 'bg-blue-500'
              }`}
              style={{ transform: `scaleX(${percentage / 100})` }}
            />
          </div>
          <p className="text-xs font-semibold text-slate-400">
            Setiap shift memiliki kuota maksimal{' '}
            <strong className="text-slate-200 font-bold">4 anggota</strong>. Data terbuka dan
            tersinkronisasi langsung ke seluruh perangkat personel.
          </p>
        </div>

        {/* Date Picker Filter */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 md:pt-0 border-t md:border-t-0 border-slate-800 shrink-0">
          <label
            htmlFor="filter-date"
            className="text-xs font-bold text-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Tanggal Pantau:</span>
          </label>
          <div className="relative">
            <input
              type="date"
              id="filter-date"
              value={selectedDateKey}
              onChange={(e) => {
                if (e.target.value) onDateChange(e.target.value);
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold font-mono tabular-nums text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={onResetToToday}
            disabled={isToday}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isToday
                ? 'bg-slate-800/50 text-slate-500 border-slate-800 cursor-default'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-600 cursor-pointer'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Hari Ini</span>
          </button>
        </div>
      </div>
    </section>
  );
}

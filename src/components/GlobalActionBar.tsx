import { Download, RotateCcw } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';

interface GlobalActionBarProps {
  totalRecordsForDate: number;
  onCopyAllWhatsApp: () => void;
  onDownloadCsv: () => void;
  onResetDate: () => void;
}

export function GlobalActionBar({
  totalRecordsForDate,
  onCopyAllWhatsApp,
  onDownloadCsv,
  onResetDate,
}: GlobalActionBarProps) {
  return (
    <section className="bg-slate-900 rounded-2xl border border-slate-800 p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs sm:text-sm font-semibold text-slate-300">
          <strong className="font-extrabold text-white">Ekspor &amp; Manajemen Data:</strong>{' '}
          Bagikan rekap kehadiran harian ke grup atau unduh arsip CSV.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCopyAllWhatsApp}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <WhatsAppIcon className="w-4 h-4" />
            <span>Salin Laporan WA (Semua Shift)</span>
          </button>

          <button
            type="button"
            onClick={onDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Download className="w-4 h-4" />
            <span>Unduh CSV</span>
          </button>

          <button
            type="button"
            onClick={onResetDate}
            disabled={totalRecordsForDate === 0}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
              totalRecordsForDate === 0
                ? 'bg-rose-950/40 text-rose-400/50 border-rose-900/50 cursor-not-allowed'
                : 'bg-rose-950 hover:bg-rose-900 text-rose-200 border-rose-800 cursor-pointer'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Tanggal Ini</span>
          </button>
        </div>
      </div>
    </section>
  );
}

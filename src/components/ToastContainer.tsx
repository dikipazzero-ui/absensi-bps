import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: ToastType;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TOAST_STYLES: Record<
  ToastType,
  { border: string; iconWrap: string; Icon: typeof Info }
> = {
  success: {
    border: 'border-emerald-700/80',
    iconWrap: 'bg-emerald-950 text-emerald-400 border border-emerald-800/80',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-rose-700/80',
    iconWrap: 'bg-rose-950 text-rose-400 border border-rose-800/80',
    Icon: AlertCircle,
  },
  warning: {
    border: 'border-amber-700/80',
    iconWrap: 'bg-amber-950 text-amber-400 border border-amber-800/80',
    Icon: AlertTriangle,
  },
  info: {
    border: 'border-blue-700/80',
    iconWrap: 'bg-blue-950 text-blue-400 border border-blue-800/80',
    Icon: Info,
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const { border, iconWrap, Icon } = TOAST_STYLES[toast.type];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto bg-slate-900 ${border} border rounded-2xl shadow-xl p-3.5 flex items-start gap-3 transition-all duration-200`}
          >
            <div
              className={`w-8 h-8 rounded-lg ${iconWrap} flex items-center justify-center shrink-0 mt-0.5`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold text-white">{toast.title}</p>
              <p className="text-xs font-semibold text-slate-300 mt-0.5 leading-snug">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

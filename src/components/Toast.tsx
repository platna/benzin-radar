import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastNotification {
  id: number;
  type: 'manual' | 'auto' | 'error';
  title: string;
  message: string;
  time: string;
}

interface ToastProps {
  toast: ToastNotification;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  const isError = toast.type === 'error';
  const isManual = toast.type === 'manual';

  const borderClass = isError
    ? 'border-rose-500/40'
    : isManual
    ? 'border-emerald-500/40'
    : 'border-sky-500/40';

  const iconContainerClass = isError
    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
    : isManual
    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
    : 'bg-sky-500/20 text-sky-400 border border-sky-500/30';

  const timeBadgeClass = isError
    ? 'text-rose-300 bg-rose-500/10 border-rose-500/20'
    : isManual
    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    : 'text-sky-300 bg-sky-500/10 border-sky-500/20';

  return (
    <aside
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[92%] sm:w-auto sm:min-w-[360px] max-w-md bg-slate-900/95 backdrop-blur-md border ${borderClass} rounded-2xl p-3 sm:p-3.5 shadow-2xl shadow-black/80 toast-enter`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-xl shrink-0 ${iconContainerClass}`}>
          {isError ? (
            <AlertCircle className="w-4 h-4" />
          ) : isManual ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Info className="w-4 h-4" />
          )}
        </div>

        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center justify-between gap-1.5">
            <h4 className="text-xs sm:text-sm font-bold text-white truncate">
              {toast.title}
            </h4>
            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border shrink-0 ${timeBadgeClass}`}>
              {toast.time}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-snug">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          aria-label="Закрыть уведомление"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};

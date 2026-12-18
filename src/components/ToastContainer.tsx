import { AlertCircle, CheckCircle2, Info, RotateCcw, X } from 'lucide-react';
import type { ToastItem } from '../types/expense';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900 px-4 py-3 text-white shadow-xl dark:bg-slate-800"
        >
          {toast.variant === 'success' && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          {toast.variant === 'danger' && (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          )}
          {toast.variant === 'info' && (
            <Info className="h-4 w-4 shrink-0 text-amber-400" />
          )}
          <span className="flex-1 text-xs font-medium text-slate-100">{toast.message}</span>
          {toast.onRetry && (
            <button
              type="button"
              onClick={() => {
                toast.onRetry?.();
                onDismiss(toast.id);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30"
            >
              <RotateCcw className="h-3 w-3" />
              {toast.retryLabel || 'Retry'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 transition hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

import { Database, Loader2, X } from 'lucide-react';
import type { LegacyLocalExpense } from '../types/expense';
import { formatINR } from '../utils/date';

interface MigrationPromptModalProps {
  open: boolean;
  items: LegacyLocalExpense[];
  migrating: boolean;
  error: string | null;
  onConfirm: () => void;
  onDismiss: () => void;
}

export function MigrationPromptModal({
  open,
  items,
  migrating,
  error,
  onConfirm,
  onDismiss,
}: MigrationPromptModalProps) {
  if (!open || items.length === 0) return null;

  const total = items.reduce((s, i) => s + i.amount, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="migration-title"
    >
      <div className="animate-fade-in fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]" />
      <div className="animate-sheet-up relative z-10 w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#141922]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Database className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onDismiss}
            disabled={migrating}
            aria-label="Dismiss migration"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="migration-title"
          className="font-display mt-4 text-lg font-bold text-slate-900 dark:text-white"
        >
          Import previous browser records?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Found <span className="font-semibold text-slate-900 dark:text-white">{items.length}</span>{' '}
          existing expense {items.length === 1 ? 'record' : 'records'} ({formatINR(total)}) saved on this browser. Importing saves them securely to your account and prevents duplicates.
        </p>

        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onDismiss}
            disabled={migrating}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Not Now
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={migrating}
            className="inline-flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950"
          >
            {migrating && <Loader2 className="h-4 w-4 animate-spin" />}
            {error ? 'Retry Import' : 'Import Records'}
          </button>
        </div>
      </div>
    </div>
  );
}

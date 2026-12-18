import { CalendarClock, Sparkles, WalletCards } from 'lucide-react';
import type { DashboardMetrics } from '../utils/analytics';
import { formatINR } from '../utils/date';

interface SummaryCardsProps {
  metrics: DashboardMetrics;
}

export function SummaryCards({ metrics }: SummaryCardsProps) {
  return (
    <section
      aria-label="Expense summary"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
    >
      {/* Total Expenses */}
      <article className="card-shadow card-shadow-hover relative overflow-hidden rounded-2xl border border-rose-200/70 bg-gradient-to-br from-white via-rose-50/40 to-rose-100/40 p-4 sm:p-5 dark:border-rose-500/20 dark:from-[#141922] dark:via-[#161a24] dark:to-rose-950/25">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600/90 dark:text-rose-400">
              Total Expenses
            </p>
            <p className="font-display tabular-nums mt-1.5 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              {formatINR(metrics.totalAll)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 ring-1 ring-inset ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400">
            <WalletCards className="h-[18px] w-[18px]" strokeWidth={2} />
          </div>
        </div>
      </article>

      {/* Today's Expenses */}
      <article className="card-shadow card-shadow-hover relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50/45 to-emerald-100/45 p-4 sm:p-5 dark:border-emerald-500/25 dark:from-[#141922] dark:via-[#121c1d] dark:to-emerald-950/30">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Today&apos;s Expenses
            </p>
            <p className="font-display tabular-nums mt-1.5 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              {formatINR(metrics.todayTotal)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 ring-1 ring-inset ring-emerald-500/25 dark:bg-emerald-500/20 dark:text-emerald-400">
            <Sparkles className="h-[18px] w-[18px]" strokeWidth={2} />
          </div>
        </div>
      </article>

      {/* This Month's Expenses */}
      <article className="card-shadow card-shadow-hover relative overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-br from-white via-amber-50/50 to-amber-100/45 p-4 sm:p-5 dark:border-amber-500/25 dark:from-[#141922] dark:via-[#1a1815] dark:to-amber-950/25">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              This Month&apos;s Expenses
            </p>
            <p className="font-display tabular-nums mt-1.5 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              {formatINR(metrics.thisMonthTotal)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 ring-1 ring-inset ring-amber-500/25 dark:bg-amber-500/20 dark:text-amber-400">
            <CalendarClock className="h-[18px] w-[18px]" strokeWidth={2} />
          </div>
        </div>
      </article>
    </section>
  );
}

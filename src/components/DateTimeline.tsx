import { CalendarDays, Pencil, Receipt, Trash2 } from 'lucide-react';
import { resolveCategoryMeta } from '../constants/categories';
import type { CustomCategory, DateGroup, Expense } from '../types/expense';
import { formatINR } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';

interface DateTimelineProps {
  groups: DateGroup[];
  customCategories: CustomCategory[];
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
}

export function DateTimeline({
  groups,
  customCategories,
  onEdit,
  onDelete,
  emptyTitle = 'No expenses recorded yet',
  emptyDescription = 'Tap the + button to record your first expense.',
  hasActiveFilters = false,
  onClearFilters,
}: DateTimelineProps) {
  if (groups.length === 0) {
    return (
      <div className="card-shadow flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300/90 bg-white/80 px-5 py-12 text-center dark:border-slate-700/80 dark:bg-[#141922]/70">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-400">
          <Receipt className="h-7 w-7" strokeWidth={1.7} />
        </div>
        <h3 className="font-display text-base font-bold text-slate-900 sm:text-lg dark:text-white">
          {hasActiveFilters ? 'No matching expenses' : emptyTitle}
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          {hasActiveFilters
            ? 'Adjust your date range, category, or search.'
            : emptyDescription}
        </p>
        {hasActiveFilters && onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Clear Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {groups.map((group) => (
        <article
          key={group.date}
          className="card-shadow overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800/90 dark:bg-[#141922]"
        >
          {/* Date Card Header */}
          <header className="flex items-center justify-between gap-2.5 border-b border-slate-100 bg-gradient-to-r from-slate-50/90 via-white to-slate-50/60 px-3.5 py-3 sm:px-5 dark:border-slate-800/80 dark:from-[#18202c] dark:via-[#141922] dark:to-[#18202c]">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h3 className="font-display truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                    {group.fullDateLabel}
                  </h3>
                  {group.relativeLabel && (
                    <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {group.relativeLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {group.dayName} · {group.count} {group.count === 1 ? 'transaction' : 'transactions'}
                </p>
              </div>
            </div>

            <p className="font-display tabular-nums shrink-0 text-sm font-bold text-rose-600 sm:text-lg dark:text-rose-400">
              {formatINR(group.total)}
            </p>
          </header>

          {/* Expense Records */}
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {group.expenses.map((expense) => {
              const cat = resolveCategoryMeta(expense.category, customCategories);
              return (
                <li
                  key={expense.id}
                  className="flex items-center justify-between gap-2.5 px-3.5 py-3 transition-colors hover:bg-slate-50/80 sm:px-5 dark:hover:bg-white/[0.025]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <CategoryIcon
                      category={expense.category}
                      customCategories={customCategories}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {expense.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px]">
                        <span
                          className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-medium ${
                            cat.isCustom ? '' : `${cat.badgeBg} ${cat.badgeText}`
                          }`}
                          style={
                            cat.isCustom
                              ? {
                                  backgroundColor: `${cat.hex}18`,
                                  color: cat.hex,
                                }
                              : undefined
                          }
                        >
                          {cat.label}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500">·</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {expense.paymentMethod}
                        </span>
                      </div>
                      {expense.note && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400 dark:text-slate-500">
                          {expense.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    <span className="tabular-nums text-sm font-bold text-slate-900 sm:text-[15px] dark:text-white">
                      {formatINR(expense.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit(expense)}
                      aria-label={`Edit ${expense.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:text-slate-500 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(expense)}
                      aria-label={`Delete ${expense.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </article>
      ))}
    </div>
  );
}

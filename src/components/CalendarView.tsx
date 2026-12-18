import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CustomCategory, Expense } from '../types/expense';
import {
  formatFullDate,
  formatINR,
  getMonthLabel,
  groupExpensesByDate,
  pad2,
  toISODate,
} from '../utils/date';
import { DateTimeline } from './DateTimeline';

interface CalendarViewProps {
  expenses: Expense[];
  customCategories: CustomCategory[];
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAYS_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({
  expenses,
  customCategories,
  onEdit,
  onDelete,
}: CalendarViewProps) {
  const todayISO = toISODate();
  const todayDate = new Date();
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedISO, setSelectedISO] = useState(todayISO);

  const dailyTotals = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const exp of expenses) {
      const prev = map.get(exp.date) ?? { total: 0, count: 0 };
      map.set(exp.date, {
        total: prev.total + exp.amount,
        count: prev.count + 1,
      });
    }
    return map;
  }, [expenses]);

  const monthPrefix = `${viewYear}-${pad2(viewMonth + 1)}`;
  const monthTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith(monthPrefix))
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, monthPrefix]
  );

  const cells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstWeekday; i++) list.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ iso: `${monthPrefix}-${pad2(d)}`, day: d });
    }
    return list;
  }, [viewYear, viewMonth, monthPrefix]);

  const maxDailyInMonth = useMemo(() => {
    let max = 0;
    dailyTotals.forEach((val, key) => {
      if (key.startsWith(monthPrefix) && val.total > max) max = val.total;
    });
    return max;
  }, [dailyTotals, monthPrefix]);

  const selectedDayGroups = useMemo(
    () => groupExpensesByDate(expenses.filter((e) => e.date === selectedISO), todayISO),
    [expenses, selectedISO, todayISO]
  );

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedISO(toISODate(now));
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px] dark:text-white">
          Calendar
        </h1>
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-1.5 text-right dark:border-amber-500/25 dark:bg-amber-500/10">
          <span className="font-display tabular-nums text-sm font-bold text-slate-900 dark:text-white">
            {formatINR(monthTotal)}
          </span>
        </div>
      </div>

      <section className="card-shadow rounded-2xl border border-slate-200/80 bg-white p-3 sm:rounded-3xl sm:p-5 dark:border-slate-800/90 dark:bg-[#141922]">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg dark:text-white">
            {getMonthLabel(viewYear, viewMonth)}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={jumpToToday}
              className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Today
            </button>
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mb-1.5 grid grid-cols-7 text-center">
          {WEEKDAYS.map((wd, i) => (
            <span
              key={WEEKDAYS_FULL[i]}
              className="py-1 text-[11px] font-semibold uppercase text-slate-400"
            >
              <span className="sm:hidden">{wd}</span>
              <span className="hidden sm:inline">{WEEKDAYS_FULL[i]}</span>
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((cell, idx) => {
            if (!cell.iso || cell.day === null) {
              return <div key={`empty-${idx}`} className="h-11 sm:h-16" />;
            }
            const info = dailyTotals.get(cell.iso);
            const isSelected = cell.iso === selectedISO;
            const isToday = cell.iso === todayISO;
            const ratio = info && maxDailyInMonth > 0 ? info.total / maxDailyInMonth : 0;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedISO(cell.iso!)}
                aria-label={`${formatFullDate(cell.iso)}${
                  info ? `, ${formatINR(info.total)}` : ''
                }`}
                className={`relative flex h-11 min-w-0 flex-col items-center justify-between rounded-xl border p-1 transition sm:h-16 sm:rounded-2xl sm:p-2 ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/90 dark:border-emerald-400 dark:bg-emerald-500/15'
                    : isToday
                    ? 'border-emerald-300/80 bg-white dark:border-emerald-500/40 dark:bg-[#18202c]'
                    : 'border-slate-100 bg-slate-50/50 hover:border-slate-300 dark:border-slate-800/80 dark:bg-[#0f141c]'
                }`}
              >
                <span
                  className={`text-[11px] font-bold sm:text-[13px] ${
                    isSelected
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : isToday
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {cell.day}
                </span>

                {info ? (
                  <>
                    <span className="tabular-nums hidden w-full truncate text-center text-[10px] font-bold text-rose-600 sm:block dark:text-rose-400">
                      {formatINR(info.total, { compact: true })}
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full sm:h-1 sm:w-full ${
                        ratio > 0.65
                          ? 'bg-rose-500'
                          : ratio > 0.3
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                    />
                  </>
                ) : (
                  <span className="h-1.5 w-1.5" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {formatFullDate(selectedISO)}
        </h2>
        <DateTimeline
          groups={selectedDayGroups}
          customCategories={customCategories}
          onEdit={onEdit}
          onDelete={onDelete}
          emptyTitle="No expenses on this date"
          emptyDescription="Select another date or use + to add an entry."
        />
      </div>
    </div>
  );
}

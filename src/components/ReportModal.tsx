import { useEffect, useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, FileText, X } from 'lucide-react';
import type { CustomCategory, Expense } from '../types/expense';
import {
  endOfMonthISO,
  filterExpensesByRange,
  formatINR,
  formatShortDate,
  groupExpensesByDate,
  startOfMonthISO,
  toISODate,
} from '../utils/date';
import { generateExpenseReportExcel } from '../utils/excelReport';
import { generateExpenseReportPDF } from '../utils/pdfReport';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  expenses: Expense[];
  customCategories: CustomCategory[];
  accountName: string;
  onDownloaded: (message: string) => void;
}

export function ReportModal({
  open,
  onClose,
  expenses,
  customCategories,
  accountName,
  onDownloaded,
}: ReportModalProps) {
  const todayISO = toISODate();
  const [startDate, setStartDate] = useState(() => startOfMonthISO());
  const [endDate, setEndDate] = useState(() => endOfMonthISO());

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const { filtered, groups, total, periodLabel } = useMemo(() => {
    const hasStart = Boolean(startDate);
    const hasEnd = Boolean(endDate);
    const [s, e] = hasStart && hasEnd && startDate > endDate ? [endDate, startDate] : [startDate, endDate];

    const list = filterExpensesByRange(
      expenses,
      {
        preset: hasStart || hasEnd ? 'custom' : 'allTime',
        customStart: s,
        customEnd: e,
      },
      todayISO
    );
    const grouped = groupExpensesByDate(list, todayISO);
    const sum = list.reduce((acc, item) => acc + item.amount, 0);
    const label =
      s && e
        ? s === e
          ? formatShortDate(s)
          : `${formatShortDate(s)} – ${formatShortDate(e)}`
        : s
        ? `From ${formatShortDate(s)}`
        : e
        ? `Until ${formatShortDate(e)}`
        : 'All Time';

    return { filtered: list, groups: grouped, total: sum, periodLabel: label };
  }, [expenses, startDate, endDate, todayISO]);

  if (!open) return null;

  const setPresetMonth = (offset: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + offset, 1);
    setStartDate(startOfMonthISO(d));
    setEndDate(endOfMonthISO(d));
  };

  const setAllTime = () => {
    setStartDate('');
    setEndDate('');
  };

  const handlePDF = () => {
    generateExpenseReportPDF({
      dateGroups: groups,
      expenses: filtered,
      customCategories,
      periodLabel,
      accountName,
    });
    onDownloaded(`PDF downloaded (${periodLabel})`);
    onClose();
  };

  const handleExcel = () => {
    generateExpenseReportExcel({
      dateGroups: groups,
      expenses: filtered,
      customCategories,
      periodLabel,
      accountName,
    });
    onDownloaded(`Excel downloaded (${periodLabel})`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <button
        type="button"
        aria-label="Close report dialog"
        onClick={onClose}
        className="animate-fade-in fixed inset-0 bg-slate-950/50 backdrop-blur-[3px]"
      />

      <div className="animate-sheet-up relative z-10 w-full rounded-t-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6 dark:border-slate-800 dark:bg-[#141922]">
        <div className="flex justify-center pb-2 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <FileDown className="h-5 w-5" />
            </div>
            <h2
              id="report-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Download Report
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick presets */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPresetMonth(0)}
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setPresetMonth(-1)}
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            Last Month
          </button>
          <button
            type="button"
            onClick={setAllTime}
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            All Time
          </button>
        </div>

        {/* Start / End Date Inputs */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="report-start"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Start Date
            </label>
            <input
              id="report-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
            />
          </div>
          <div>
            <label
              htmlFor="report-end"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              End Date
            </label>
            <input
              id="report-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
            />
          </div>
        </div>

        {/* Preview Summary */}
        <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#0e131a]">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{periodLabel}</p>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              {filtered.length} {filtered.length === 1 ? 'expense' : 'expenses'} · {groups.length}{' '}
              {groups.length === 1 ? 'day' : 'days'}
            </p>
          </div>
          <span className="font-display tabular-nums text-base font-bold text-rose-600 dark:text-rose-400">
            {formatINR(total)}
          </span>
        </div>

        {/* Actions */}
        <div className="safe-pb mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:pb-0">
          <button
            type="button"
            onClick={handlePDF}
            disabled={filtered.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            <FileText className="h-4 w-4" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={handleExcel}
            disabled={filtered.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Download Excel
          </button>
        </div>

        {filtered.length === 0 && (
          <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
            No expenses found in this date range.
          </p>
        )}
      </div>
    </div>
  );
}

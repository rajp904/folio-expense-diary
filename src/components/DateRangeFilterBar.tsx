import { CalendarRange, RotateCcw } from 'lucide-react';
import type { DateRangeFilter, DateRangePreset } from '../types/expense';
import { formatINR, toISODate } from '../utils/date';

const PRESET_CHIPS: Array<{ id: DateRangePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'last7', label: 'Last 7 Days' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'lastMonth', label: 'Last Month' },
  { id: 'allTime', label: 'All Time' },
  { id: 'custom', label: 'Custom Range' },
];

interface DateRangeFilterBarProps {
  filter: DateRangeFilter;
  onChange: (next: DateRangeFilter) => void;
  periodLabel: string;
  periodTotal: number;
  periodCount: number;
}

export function DateRangeFilterBar({
  filter,
  onChange,
  periodLabel,
  periodTotal,
  periodCount,
}: DateRangeFilterBarProps) {
  const selectPreset = (preset: DateRangePreset) => {
    if (preset === 'custom') {
      const today = toISODate();
      onChange({
        preset: 'custom',
        customStart: filter.customStart || today,
        customEnd: filter.customEnd || today,
      });
    } else {
      onChange({ ...filter, preset });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Date range filter"
          className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-0.5"
        >
          {PRESET_CHIPS.map((chip) => {
            const active = filter.preset === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => selectPreset(chip.id)}
                aria-pressed={active}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25 dark:bg-emerald-500 dark:text-slate-950'
                    : 'border border-slate-200/90 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-700 dark:border-slate-700/80 dark:bg-[#141922] dark:text-slate-300 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300'
                }`}
              >
                {chip.id === 'custom' && <CalendarRange className="h-3.5 w-3.5" />}
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="card-shadow flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-[#141922]">
          <span className="min-w-0 truncate font-semibold text-slate-700 dark:text-slate-200">
            {periodLabel}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-slate-400 dark:text-slate-500">
              {periodCount}
            </span>
            <span className="tabular-nums rounded-full bg-rose-50 px-2.5 py-0.5 font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              {formatINR(periodTotal)}
            </span>
          </div>
        </div>
      </div>

      {filter.preset === 'custom' && (
        <div className="animate-fade-in card-shadow rounded-2xl border border-emerald-200/80 bg-white p-4 dark:border-emerald-500/25 dark:bg-[#141922]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="custom-range-start"
                className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Start Date
              </label>
              <input
                id="custom-range-start"
                type="date"
                value={filter.customStart}
                onChange={(e) => onChange({ ...filter, customStart: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
              />
            </div>

            <div className="min-w-0 flex-1">
              <label
                htmlFor="custom-range-end"
                className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                End Date
              </label>
              <input
                id="custom-range-end"
                type="date"
                value={filter.customEnd}
                onChange={(e) => onChange({ ...filter, customEnd: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
              />
            </div>

            <button
              type="button"
              onClick={() => onChange({ preset: 'thisMonth', customStart: '', customEnd: '' })}
              className="inline-flex h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

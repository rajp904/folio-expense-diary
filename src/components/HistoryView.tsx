import { Search, X } from 'lucide-react';
import { buildAllCategories } from '../constants/categories';
import type {
  CategoryId,
  CustomCategory,
  DateGroup,
  DateRangeFilter,
  Expense,
} from '../types/expense';
import { DateRangeFilterBar } from './DateRangeFilterBar';
import { DateTimeline } from './DateTimeline';

interface HistoryViewProps {
  dateGroups: DateGroup[];
  customCategories: CustomCategory[];
  filter: DateRangeFilter;
  onFilterChange: (next: DateRangeFilter) => void;
  periodLabel: string;
  periodTotal: number;
  periodCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (cat: CategoryId | 'all') => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  hasAnyExpenses: boolean;
}

export function HistoryView({
  dateGroups,
  customCategories,
  filter,
  onFilterChange,
  periodLabel,
  periodTotal,
  periodCount,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  onEdit,
  onDelete,
  hasAnyExpenses,
}: HistoryViewProps) {
  const allCategories = buildAllCategories(customCategories);
  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== 'all' || filter.preset !== 'allTime';

  const handleClearFilters = () => {
    onSearchChange('');
    onSelectCategory('all');
    onFilterChange({ preset: 'allTime', customStart: '', customEnd: '' });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px] dark:text-white">
        Expense History
      </h1>

      <DateRangeFilterBar
        filter={filter}
        onChange={onFilterChange}
        periodLabel={periodLabel}
        periodTotal={periodTotal}
        periodCount={periodCount}
      />

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search expenses, notes, or method..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search expenses"
            className="card-shadow w-full rounded-2xl border border-slate-200/80 bg-white py-3 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-[#141922] dark:text-slate-100"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Filter by category"
          className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5"
        >
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            aria-pressed={selectedCategory === 'all'}
            className={`min-h-[34px] shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'border border-slate-200/80 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#141922] dark:text-slate-400'
            }`}
          >
            All
          </button>
          {allCategories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(active ? 'all' : cat.id)}
                aria-pressed={active}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'border border-slate-200/80 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#141922] dark:text-slate-400'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: cat.hex }}
                  aria-hidden="true"
                />
                {cat.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <DateTimeline
        groups={dateGroups}
        customCategories={customCategories}
        onEdit={onEdit}
        onDelete={onDelete}
        hasActiveFilters={hasAnyExpenses && hasActiveFilters}
        onClearFilters={handleClearFilters}
        emptyTitle="No expense history yet"
        emptyDescription="Your date-wise records will appear here."
      />
    </div>
  );
}

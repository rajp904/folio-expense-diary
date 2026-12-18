import { PieChart } from 'lucide-react';
import { resolveCategoryMeta } from '../constants/categories';
import type { CategoryId, CustomCategory } from '../types/expense';
import type { CategoryBreakdownItem } from '../utils/analytics';
import { formatINR } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';

interface CategoryBreakdownProps {
  items: CategoryBreakdownItem[];
  customCategories: CustomCategory[];
  total: number;
  periodLabel: string;
  activeCategory?: CategoryId | 'all';
  onSelectCategory?: (category: CategoryId | 'all') => void;
}

export function CategoryBreakdown({
  items,
  customCategories,
  total,
  periodLabel,
  activeCategory = 'all',
  onSelectCategory,
}: CategoryBreakdownProps) {
  const size = 148;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;
  const segments = items.map((item) => {
    const fraction = total > 0 ? item.amount / total : 0;
    const dashLength = fraction * circumference;
    const offset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;
    return { ...item, dashLength, offset };
  });

  return (
    <section
      aria-label="Category breakdown"
      className="card-shadow flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-[#141922]"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Category Breakdown
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{periodLabel}</p>
        </div>
        {onSelectCategory && activeCategory !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            Reset
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800/80">
            <PieChart className="h-6 w-6" strokeWidth={1.7} />
          </div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            No spending data for this period
          </p>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="relative mx-auto flex items-center justify-center">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="-rotate-90"
              role="img"
              aria-label={`Spending breakdown across ${items.length} categories`}
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                className="text-slate-100 dark:text-slate-800"
              />
              {segments.map((seg) => {
                const isSelected = activeCategory === seg.category;
                const isDimmed = activeCategory !== 'all' && !isSelected;
                return (
                  <circle
                    key={seg.category}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.hex}
                    strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                    strokeDasharray={`${Math.max(0, seg.dashLength - 2)} ${circumference}`}
                    strokeDashoffset={seg.offset}
                    className={`transition-all duration-300 ${
                      onSelectCategory ? 'cursor-pointer' : ''
                    } ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
                    onClick={() =>
                      onSelectCategory?.(activeCategory === seg.category ? 'all' : seg.category)
                    }
                  />
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total
              </span>
              <span className="font-display tabular-nums mt-0.5 max-w-[100px] truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                {formatINR(total, { compact: total >= 100000 })}
              </span>
            </div>
          </div>

          <ul className="space-y-2.5">
            {items.map((item) => {
              const meta = resolveCategoryMeta(item.category, customCategories);
              const isSelected = activeCategory === item.category;
              return (
                <li key={item.category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory?.(isSelected ? 'all' : item.category)}
                    className={`w-full rounded-xl p-2 text-left transition ${
                      isSelected
                        ? 'bg-emerald-50/80 ring-1 ring-emerald-500/30 dark:bg-emerald-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CategoryIcon
                          category={item.category}
                          customCategories={customCategories}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {item.count} · {item.percentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                      <span className="tabular-nums shrink-0 text-xs font-bold text-slate-900 dark:text-white">
                        {formatINR(item.amount)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(3, item.percentage)}%`,
                          backgroundColor: meta.hex,
                        }}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

import type { DateGroup, DateRangeFilter, Expense } from '../types/expense';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Returns local YYYY-MM-DD string */
export function toISODate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Parses YYYY-MM-DD safely in local timezone (no UTC shift bugs) */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Format like "19 December 2026" */
export function formatFullDate(iso: string): string {
  const d = parseISODate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Format like "19 Dec 2026" */
export function formatShortDate(iso: string): string {
  const d = parseISODate(iso);
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Format like "Saturday" */
export function formatDayName(iso: string): string {
  const d = parseISODate(iso);
  return DAYS[d.getDay()];
}

export function getMonthLabel(year: number, monthIndex: number): string {
  return `${MONTHS[monthIndex]} ${year}`;
}

export function getRelativeDayLabel(iso: string, todayISO = toISODate()): string | null {
  if (iso === todayISO) return 'Today';
  const yesterday = parseISODate(todayISO);
  yesterday.setDate(yesterday.getDate() - 1);
  if (iso === toISODate(yesterday)) return 'Yesterday';
  return null;
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function startOfMonthISO(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-01`;
}

export function endOfMonthISO(date: Date = new Date()): string {
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return toISODate(end);
}

export function getResolvedDateRange(
  filter: DateRangeFilter,
  todayISO = toISODate()
): {
  start: string | null;
  end: string | null;
  label: string;
} {
  const today = parseISODate(todayISO);

  switch (filter.preset) {
    case 'today':
      return {
        start: todayISO,
        end: todayISO,
        label: `Today · ${formatShortDate(todayISO)}`,
      };
    case 'last7': {
      const start = addDaysISO(todayISO, -6);
      return {
        start,
        end: todayISO,
        label: `${formatShortDate(start)} – ${formatShortDate(todayISO)}`,
      };
    }
    case 'thisMonth': {
      const start = startOfMonthISO(today);
      const end = endOfMonthISO(today);
      return {
        start,
        end,
        label: `${MONTHS[today.getMonth()]} ${today.getFullYear()}`,
      };
    }
    case 'lastMonth': {
      const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const start = startOfMonthISO(prev);
      const end = endOfMonthISO(prev);
      return {
        start,
        end,
        label: `${MONTHS[prev.getMonth()]} ${prev.getFullYear()}`,
      };
    }
    case 'custom': {
      const s = filter.customStart || null;
      const e = filter.customEnd || null;
      if (s && e) {
        const [start, end] = s <= e ? [s, e] : [e, s];
        return {
          start,
          end,
          label:
            start === end
              ? formatShortDate(start)
              : `${formatShortDate(start)} – ${formatShortDate(end)}`,
        };
      }
      if (s) {
        return { start: s, end: null, label: `From ${formatShortDate(s)}` };
      }
      if (e) {
        return { start: null, end: e, label: `Until ${formatShortDate(e)}` };
      }
      return { start: null, end: null, label: 'Custom Range' };
    }
    case 'allTime':
    default:
      return { start: null, end: null, label: 'All Time' };
  }
}

export function filterExpensesByRange(
  expenses: Expense[],
  filter: DateRangeFilter,
  todayISO = toISODate()
): Expense[] {
  const { start, end } = getResolvedDateRange(filter, todayISO);
  return expenses.filter((e) => {
    if (start && e.date < start) return false;
    if (end && e.date > end) return false;
    return true;
  });
}

/** Groups expenses by actual transaction date in descending chronological order */
export function groupExpensesByDate(
  expenses: Expense[],
  todayISO = toISODate()
): DateGroup[] {
  const map = new Map<string, Expense[]>();

  for (const exp of expenses) {
    const existing = map.get(exp.date);
    if (existing) {
      existing.push(exp);
    } else {
      map.set(exp.date, [exp]);
    }
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, list]) => {
      const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const total = sorted.reduce((sum, item) => sum + item.amount, 0);
      return {
        date,
        fullDateLabel: formatFullDate(date),
        dayName: formatDayName(date),
        relativeLabel: getRelativeDayLabel(date, todayISO),
        expenses: sorted,
        total: Math.round(total * 100) / 100,
        count: sorted.length,
      };
    });
}

/** Fixed INR currency formatter */
export function formatINR(
  amount: number,
  options?: { compact?: boolean }
): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: options?.compact ? 'compact' : 'standard',
      maximumFractionDigits: options?.compact ? 1 : 2,
      minimumFractionDigits: options?.compact ? 0 : amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `₹${amount.toFixed(2)}`;
  }
}

/** ASCII-safe INR formatter for built-in PDF Helvetica font */
export function formatPdfINR(amount: number): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount);
  return `Rs. ${formatted}`;
}

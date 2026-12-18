import { resolveCategoryMeta } from '../constants/categories';
import type { CategoryId, CustomCategory, Expense } from '../types/expense';
import { toISODate } from './date';

export interface CategoryBreakdownItem {
  category: CategoryId;
  label: string;
  hex: string;
  amount: number;
  count: number;
  percentage: number;
}

export function computeCategoryBreakdown(
  expenses: Expense[],
  customCategories: CustomCategory[] = []
): CategoryBreakdownItem[] {
  const grandTotal = expenses.reduce((sum, e) => sum + e.amount, 0);
  if (grandTotal <= 0) return [];

  const buckets = new Map<CategoryId, { amount: number; count: number }>();
  for (const exp of expenses) {
    const prev = buckets.get(exp.category) ?? { amount: 0, count: 0 };
    buckets.set(exp.category, {
      amount: prev.amount + exp.amount,
      count: prev.count + 1,
    });
  }

  return Array.from(buckets.entries())
    .map(([category, { amount, count }]) => {
      const meta = resolveCategoryMeta(category, customCategories);
      return {
        category,
        label: meta.label,
        hex: meta.hex,
        amount: Math.round(amount * 100) / 100,
        count,
        percentage: (amount / grandTotal) * 100,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

export interface DashboardMetrics {
  totalAll: number;
  totalCount: number;
  todayTotal: number;
  todayCount: number;
  thisMonthTotal: number;
  thisMonthCount: number;
  selectedTotal: number;
  selectedCount: number;
}

export function computeDashboardMetrics(
  allExpenses: Expense[],
  filteredExpenses: Expense[],
  todayISO = toISODate()
): DashboardMetrics {
  const totalAll = allExpenses.reduce((s, e) => s + e.amount, 0);
  const todayList = allExpenses.filter((e) => e.date === todayISO);
  const todayTotal = todayList.reduce((s, e) => s + e.amount, 0);

  const monthPrefix = todayISO.slice(0, 7);
  const monthList = allExpenses.filter((e) => e.date.startsWith(monthPrefix));
  const thisMonthTotal = monthList.reduce((s, e) => s + e.amount, 0);

  const selectedTotal = filteredExpenses.reduce((s, e) => s + e.amount, 0);

  return {
    totalAll: Math.round(totalAll * 100) / 100,
    totalCount: allExpenses.length,
    todayTotal: Math.round(todayTotal * 100) / 100,
    todayCount: todayList.length,
    thisMonthTotal: Math.round(thisMonthTotal * 100) / 100,
    thisMonthCount: monthList.length,
    selectedTotal: Math.round(selectedTotal * 100) / 100,
    selectedCount: filteredExpenses.length,
  };
}

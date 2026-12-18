import * as XLSX from 'xlsx';
import { resolveCategoryMeta } from '../constants/categories';
import { computeCategoryBreakdown } from './analytics';
import { formatFullDate, toISODate } from './date';
import type { GenerateReportOptions } from './pdfReport';

/**
 * Generates a real .xlsx workbook containing:
 *  - Sheet 1: Date-wise Expense Records with daily subtotals & grand total
 *  - Sheet 2: Category Breakdown summary
 */
export function generateExpenseReportExcel({
  dateGroups,
  expenses,
  customCategories,
  periodLabel,
  accountName,
}: GenerateReportOptions): void {
  const grandTotal = Math.round(expenses.reduce((s, e) => s + e.amount, 0) * 100) / 100;

  const rows: Array<Array<string | number>> = [
    ['Folio Expense Diary — Date-wise Report'],
    ['Account', accountName || 'Folio Account'],
    ['Period', periodLabel],
    ['Generated On', formatFullDate(toISODate())],
    ['Currency', 'INR (₹)'],
    [],
    ['Date', 'Day', 'Expense Name', 'Category', 'Payment Method', 'Note', 'Amount (INR)'],
  ];

  for (const group of dateGroups) {
    for (const exp of group.expenses) {
      const cat = resolveCategoryMeta(exp.category, customCategories);
      rows.push([
        group.fullDateLabel,
        group.dayName,
        exp.title,
        cat.label,
        exp.paymentMethod,
        exp.note ?? '',
        Number(exp.amount.toFixed(2)),
      ]);
    }
    rows.push([
      `Daily Subtotal · ${group.fullDateLabel}`,
      `${group.count} ${group.count === 1 ? 'transaction' : 'transactions'}`,
      '',
      '',
      '',
      '',
      Number(group.total.toFixed(2)),
    ]);
    rows.push([]);
  }

  rows.push([
    'GRAND TOTAL',
    `${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'} across ${dateGroups.length} ${dateGroups.length === 1 ? 'day' : 'days'}`,
    '',
    '',
    '',
    '',
    grandTotal,
  ]);

  const wsMain = XLSX.utils.aoa_to_sheet(rows);
  wsMain['!cols'] = [
    { wch: 24 },
    { wch: 16 },
    { wch: 28 },
    { wch: 18 },
    { wch: 16 },
    { wch: 26 },
    { wch: 15 },
  ];

  const breakdown = computeCategoryBreakdown(expenses, customCategories);
  const catRows: Array<Array<string | number>> = [
    ['Category Breakdown', periodLabel],
    [],
    ['Category', 'Transactions', 'Share (%)', 'Total (INR)'],
    ...breakdown.map((b) => [
      b.label,
      b.count,
      Number(b.percentage.toFixed(1)),
      Number(b.amount.toFixed(2)),
    ]),
    [],
    ['GRAND TOTAL', expenses.length, 100, grandTotal],
  ];

  const wsCat = XLSX.utils.aoa_to_sheet(catRows);
  wsCat['!cols'] = [{ wch: 22 }, { wch: 14 }, { wch: 12 }, { wch: 16 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsMain, 'Date-wise Expenses');
  XLSX.utils.book_append_sheet(wb, wsCat, 'Category Summary');

  const slug = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  XLSX.writeFile(wb, `folio-report-${slug || 'expenses'}.xlsx`);
}

import { jsPDF } from 'jspdf';
import { resolveCategoryMeta } from '../constants/categories';
import type { CustomCategory, DateGroup, Expense } from '../types/expense';
import { computeCategoryBreakdown } from './analytics';
import { formatFullDate, formatPdfINR, toISODate } from './date';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [16, 185, 129];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export interface GenerateReportOptions {
  dateGroups: DateGroup[];
  expenses: Expense[];
  customCategories: CustomCategory[];
  periodLabel: string;
  accountName: string;
}

/**
 * Generates an A4 PDF expense report preserving date-wise expense grouping,
 * daily subtotals, category summary, and grand total in INR.
 */
export function generateExpenseReportPDF({
  dateGroups,
  expenses,
  customCategories,
  periodLabel,
  accountName,
}: GenerateReportOptions): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 54;

  const emerald: [number, number, number] = [16, 185, 129];
  const emeraldDark: [number, number, number] = [5, 150, 105];
  const softRed: [number, number, number] = [225, 29, 72];
  const slate900: [number, number, number] = [15, 23, 42];
  const slate600: [number, number, number] = [71, 85, 105];
  const slate400: [number, number, number] = [148, 163, 184];
  const borderGray: [number, number, number] = [226, 232, 240];
  const surfaceGray: [number, number, number] = [248, 250, 252];

  const grandTotal = expenses.reduce((sum, e) => sum + e.amount, 0);
  const generatedLabel = formatFullDate(toISODate());

  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setFillColor(...emerald);
  doc.rect(0, 0, pageWidth, 6, 'F');

  y = 38;
  doc.setFillColor(...emerald);
  doc.roundedRect(margin, y - 14, 28, 28, 6, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('F', margin + 9.5, y + 4.5);

  doc.setTextColor(...slate900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text('Folio Expense Report', margin + 38, y + 1);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...slate600);
  doc.text(accountName || 'Folio Account', margin + 38, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...emeraldDark);
  doc.text('PERIOD', pageWidth - margin, y - 5, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...slate900);
  doc.text(periodLabel, pageWidth - margin, y + 9, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...slate400);
  doc.text(`Generated ${generatedLabel}`, pageWidth - margin, y + 21, { align: 'right' });

  y += 38;
  doc.setDrawColor(...borderGray);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  // Date-wise Expense Records
  dateGroups.forEach((group) => {
    const headerH = 34;
    const subtotalH = 25;
    ensureSpace(headerH + 40);

    doc.setFillColor(...surfaceGray);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.75);
    doc.roundedRect(margin, y, contentWidth, headerH, 6, 6, 'FD');

    doc.setFillColor(...emerald);
    doc.roundedRect(margin, y, 4, headerH, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...slate900);
    doc.text(group.fullDateLabel, margin + 12, y + 15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...slate600);
    doc.text(
      `${group.dayName}  ·  ${group.count} ${group.count === 1 ? 'transaction' : 'transactions'}`,
      margin + 12,
      y + 27
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...softRed);
    doc.text(formatPdfINR(group.total), pageWidth - margin - 12, y + 20, { align: 'right' });

    y += headerH;

    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...slate400);
    doc.text('EXPENSE', margin + 16, y + 12);
    doc.text('CATEGORY', margin + 230, y + 12);
    doc.text('METHOD', margin + 345, y + 12);
    doc.text('AMOUNT', pageWidth - margin - 12, y + 12, { align: 'right' });

    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.5);
    doc.line(margin + 6, y + 16, pageWidth - margin - 6, y + 16);
    y += 16;

    group.expenses.forEach((exp, rowIndex) => {
      const hasNote = Boolean(exp.note && exp.note.trim());
      const currentRowH = hasNote ? 31 : 23;
      ensureSpace(currentRowH + 4);

      if (rowIndex % 2 === 1) {
        doc.setFillColor(252, 253, 254);
        doc.rect(margin + 1, y, contentWidth - 2, currentRowH, 'F');
      }

      const cat = resolveCategoryMeta(exp.category, customCategories);
      const [cr, cg, cb] = hexToRgb(cat.hex);

      doc.setFillColor(cr, cg, cb);
      doc.circle(margin + 11, y + 11.5, 3, 'F');

      const safeTitle = exp.title.length > 36 ? `${exp.title.slice(0, 35)}…` : exp.title;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...slate900);
      doc.text(safeTitle, margin + 20, y + 14);

      if (hasNote && exp.note) {
        const safeNote = exp.note.length > 48 ? `${exp.note.slice(0, 47)}…` : exp.note;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...slate400);
        doc.text(safeNote, margin + 20, y + 25);
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...slate600);
      doc.text(cat.label, margin + 230, y + 14);
      doc.text(exp.paymentMethod, margin + 345, y + 14);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...slate900);
      doc.text(formatPdfINR(exp.amount), pageWidth - margin - 12, y + 14, { align: 'right' });

      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.5);
      doc.line(margin + 6, y + currentRowH, pageWidth - margin - 6, y + currentRowH);
      y += currentRowH;
    });

    ensureSpace(subtotalH + 14);
    doc.setFillColor(255, 241, 242);
    doc.rect(margin + 1, y, contentWidth - 2, subtotalH, 'F');
    doc.setDrawColor(254, 205, 211);
    doc.setLineWidth(0.6);
    doc.line(margin + 1, y + subtotalH, pageWidth - margin - 1, y + subtotalH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...softRed);
    doc.text(`Daily Subtotal · ${group.fullDateLabel}`, margin + 12, y + 16);
    doc.setFontSize(9.5);
    doc.text(formatPdfINR(group.total), pageWidth - margin - 12, y + 16, { align: 'right' });

    y += subtotalH + 14;
  });

  // Grand Total Banner
  ensureSpace(58);
  doc.setFillColor(...slate900);
  doc.roundedRect(margin, y, contentWidth, 48, 8, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(167, 243, 208);
  doc.text('GRAND TOTAL', margin + 16, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${periodLabel}  ·  ${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'}  ·  ${dateGroups.length} ${dateGroups.length === 1 ? 'day' : 'days'}`,
    margin + 16,
    y + 34
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text(formatPdfINR(grandTotal), pageWidth - margin - 16, y + 30, { align: 'right' });

  y += 66;

  // Category Breakdown
  const breakdown = computeCategoryBreakdown(expenses, customCategories);
  if (breakdown.length > 0) {
    ensureSpace(32 + breakdown.length * 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...slate900);
    doc.text('Category Breakdown', margin, y);
    y += 14;

    breakdown.forEach((item) => {
      ensureSpace(22);
      const [cr, cg, cb] = hexToRgb(item.hex);

      doc.setFillColor(cr, cg, cb);
      doc.circle(margin + 6, y + 6, 3.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...slate900);
      doc.text(item.label, margin + 16, y + 9);

      const barX = margin + 150;
      const barW = 190;
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(barX, y + 3, barW, 6, 3, 3, 'F');

      const fillW = Math.max(4, (item.percentage / 100) * barW);
      doc.setFillColor(cr, cg, cb);
      doc.roundedRect(barX, y + 3, fillW, 6, 3, 3, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...slate600);
      doc.text(`${item.percentage.toFixed(1)}%`, barX + barW + 10, y + 9);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...slate900);
      doc.text(formatPdfINR(item.amount), pageWidth - margin, y + 9, { align: 'right' });

      y += 20;
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...borderGray);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...slate400);
    doc.text('Folio Expense Diary', margin, pageHeight - 22);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
  }

  const slug = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`folio-report-${slug || 'expenses'}.pdf`);
}

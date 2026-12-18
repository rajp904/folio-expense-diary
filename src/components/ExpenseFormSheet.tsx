import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Calendar, Check, FileText, Loader2, Wallet, X } from 'lucide-react';
import { buildAllCategories, PAYMENT_METHODS } from '../constants/categories';
import type { CategoryId, CustomCategory, Expense, PaymentMethod } from '../types/expense';
import { toISODate } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseFormSheetProps {
  open: boolean;
  editingExpense: Expense | null;
  defaultDate?: string;
  defaultPaymentMethod: PaymentMethod;
  customCategories: CustomCategory[];
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    amount: number;
    category: CategoryId;
    date: string;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => Promise<void>;
}

export function ExpenseFormSheet({
  open,
  editingExpense,
  defaultDate,
  defaultPaymentMethod,
  customCategories,
  onClose,
  onSave,
}: ExpenseFormSheetProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [date, setDate] = useState(defaultDate || toISODate());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(defaultPaymentMethod);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const amountInputRef = useRef<HTMLInputElement>(null);
  const allCategories = buildAllCategories(customCategories);

  useEffect(() => {
    if (!open) return;
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(String(editingExpense.amount));
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setPaymentMethod(editingExpense.paymentMethod);
      setNote(editingExpense.note ?? '');
    } else {
      setTitle('');
      setAmount('');
      setCategory('food');
      setDate(defaultDate || toISODate());
      setPaymentMethod(defaultPaymentMethod);
      setNote('');
    }
    setError(null);
    setSaving(false);
    const t = window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(t);
  }, [open, editingExpense, defaultDate, defaultPaymentMethod]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose, saving]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      amountInputRef.current?.focus();
      return;
    }
    if (!title.trim()) {
      setError('Enter an expense name.');
      return;
    }
    if (!date) {
      setError('Select a transaction date.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        id: editingExpense?.id,
        title: title.trim(),
        amount: Math.round(numericAmount * 100) / 100,
        category,
        date,
        paymentMethod,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not save expense. Please try again.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-sheet-title"
    >
      <button
        type="button"
        aria-label="Close expense form"
        onClick={() => !saving && onClose()}
        className="animate-fade-in fixed inset-0 bg-slate-950/50 backdrop-blur-[3px]"
      />

      <div className="animate-sheet-up relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl dark:border-slate-800 dark:bg-[#141922]">
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800/80">
          <h2
            id="expense-sheet-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            {editingExpense ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4">
          <div className="space-y-4">
            {/* Fixed INR Amount Input */}
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40 p-4 dark:border-emerald-500/25 dark:from-emerald-950/30 dark:via-[#121922] dark:to-emerald-950/20">
              <label
                htmlFor="expense-amount"
                className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400"
              >
                Amount (INR)
              </label>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  ₹
                </span>
                <input
                  ref={amountInputRef}
                  id="expense-amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (error) setError(null);
                  }}
                  className="font-display tabular-nums w-full bg-transparent text-3xl font-bold text-slate-900 placeholder:text-slate-300 focus:outline-none dark:text-white dark:placeholder:text-slate-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="expense-title"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Expense Name
              </label>
              <input
                id="expense-title"
                type="text"
                maxLength={120}
                placeholder="e.g., Lunch, Metro pass, Electricity bill"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="expense-date"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Date
                </label>
                <input
                  id="expense-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="expense-payment"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Payment Method
                </label>
                <select
                  id="expense-payment"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Category
              </span>
              <div
                role="radiogroup"
                aria-label="Expense category"
                className="grid grid-cols-4 gap-2 sm:grid-cols-5"
              >
                {allCategories.map((cat) => {
                  const selected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setCategory(cat.id)}
                      className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border p-1.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/70 shadow-sm dark:border-emerald-400 dark:bg-emerald-500/12'
                          : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0e131a]'
                      }`}
                    >
                      <CategoryIcon
                        category={cat.id}
                        customCategories={customCategories}
                        size="sm"
                      />
                      <span
                        className={`w-full truncate text-center text-[10px] font-semibold ${
                          selected
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {cat.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="expense-note"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <FileText className="h-3.5 w-3.5 text-slate-400" />
                Note <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="expense-note"
                rows={2}
                maxLength={200}
                placeholder="Add details..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300"
              >
                {error}
              </p>
            )}
          </div>

          <div className="safe-pb mt-5 flex items-center gap-2.5 pt-2 sm:pb-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-[1.5] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" strokeWidth={2.5} />
              )}
              {error ? 'Retry Save' : editingExpense ? 'Save Changes' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

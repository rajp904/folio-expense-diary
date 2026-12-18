import { useState } from 'react';
import {
  Check,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Sun,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import { CUSTOM_CATEGORY_COLORS, PAYMENT_METHODS } from '../constants/categories';
import type {
  CustomCategory,
  PaymentMethod,
  ThemeMode,
  UserPreferences,
  UserProfile,
} from '../types/expense';
import { formatINR } from '../utils/date';

interface ProfileViewProps {
  profile: UserProfile;
  preferences: UserPreferences;
  customCategories: CustomCategory[];
  totalExpensesCount: number;
  totalAllAmount: number;
  onSaveProfile: (fullName: string) => Promise<void>;
  onUpdatePreferences: (
    patch: Partial<{ theme: ThemeMode; defaultPaymentMethod: PaymentMethod }>
  ) => Promise<void>;
  onAddCustomCategory: (name: string, colorHex: string) => Promise<void>;
  onDeleteCustomCategory: (id: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfileView({
  profile,
  preferences,
  customCategories,
  totalExpensesCount,
  totalAllAmount,
  onSaveProfile,
  onUpdatePreferences,
  onAddCustomCategory,
  onDeleteCustomCategory,
  onSignOut,
}: ProfileViewProps) {
  const [nameDraft, setNameDraft] = useState(profile.fullName);
  const [savingName, setSavingName] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState(CUSTOM_CATEGORY_COLORS[0]);
  const [addingCat, setAddingCat] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initials = (profile.fullName || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveName = async () => {
    const clean = nameDraft.trim();
    if (!clean) return;
    setError(null);
    setSavingName(true);
    try {
      await onSaveProfile(clean);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSavingName(false);
    }
  };

  const handleAddCategory = async () => {
    const clean = catName.trim();
    if (!clean) return;
    setError(null);
    setAddingCat(true);
    try {
      await onAddCustomCategory(clean, catColor);
      setCatName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add category.');
    } finally {
      setAddingCat(false);
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    await onSignOut();
    setSigningOut(false);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px] dark:text-white">
        Profile
      </h1>

      {/* Account Hero */}
      <section className="card-shadow flex flex-col gap-4 rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-emerald-500/30">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="font-display flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-lg font-bold ring-1 ring-white/30">
            {initials || <User className="h-6 w-6" />}
          </div>
          <div className="min-w-0">
            <h2 className="font-display truncate text-lg font-bold sm:text-xl">
              {profile.fullName}
            </h2>
            <p className="truncate text-xs text-emerald-100">{profile.email}</p>
          </div>
        </div>
        <div className="flex gap-6 border-t border-white/15 pt-3 sm:border-t-0 sm:pt-0">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-100/80">
              Records
            </p>
            <p className="font-display tabular-nums text-lg font-bold">{totalExpensesCount}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-100/80">
              Total
            </p>
            <p className="font-display tabular-nums text-lg font-bold">
              {formatINR(totalAllAmount)}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
        {/* Account & Preferences */}
        <section className="card-shadow space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/90 dark:bg-[#141922]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Account &amp; Preferences
          </h3>

          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Display Name
            </label>
            <div className="flex gap-2">
              <input
                id="profile-name"
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleSaveName}
                disabled={savingName}
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950"
              >
                {savingName ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : savedFlag ? (
                  <Check className="h-4 w-4" />
                ) : (
                  'Save'
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-payment-default"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Default Payment Method
            </label>
            <select
              id="profile-payment-default"
              value={preferences.defaultPaymentMethod}
              onChange={(e) =>
                void onUpdatePreferences({
                  defaultPaymentMethod: e.target.value as PaymentMethod,
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Theme
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; icon: typeof Sun }>
              ).map((opt) => {
                const Icon = opt.icon;
                const active = preferences.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void onUpdatePreferences({ theme: opt.id })}
                    aria-pressed={active}
                    className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-400"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            Log Out
          </button>
        </section>

        {/* Custom Categories (synced to Supabase) */}
        <section className="card-shadow space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/90 dark:bg-[#141922]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Custom Categories
          </h3>

          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={32}
                placeholder="e.g., Pets, Gifts, Rent"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddCategory();
                  }
                }}
                aria-label="New custom category name"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => void handleAddCategory()}
                disabled={addingCat || !catName.trim()}
                className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-45 dark:bg-emerald-500 dark:text-slate-950"
                aria-label="Add custom category"
              >
                {addingCat ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CUSTOM_CATEGORY_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setCatColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`h-6 w-6 rounded-full transition ${
                    catColor === hex ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-[#141922]' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {customCategories.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400 dark:border-slate-800">
              No custom categories yet
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {customCategories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${cat.colorHex}20`, color: cat.colorHex }}
                    >
                      <Tag className="h-4 w-4" />
                    </span>
                    <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {cat.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteCustomCategory(cat.id)}
                    aria-label={`Delete ${cat.name} category`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

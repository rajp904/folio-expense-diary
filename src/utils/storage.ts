import type { LegacyLocalExpense, PaymentMethod, ThemeMode } from '../types/expense';

const LEGACY_EXPENSES_KEY = 'folio_expenses_v1';
const THEME_CACHE_KEY = 'folio_theme_pref_v2';
const LEGACY_SETTINGS_KEY = 'folio_settings_v1';

const VALID_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Bank Transfer', 'Wallet'];

/**
 * LocalStorage is ONLY used for theme preference caching and read-only
 * detection of legacy pre-Supabase records for explicit user-confirmed migration.
 * It is NEVER used as the primary financial database.
 */

export function loadCachedTheme(): ThemeMode {
  try {
    const direct = localStorage.getItem(THEME_CACHE_KEY);
    if (direct === 'light' || direct === 'dark' || direct === 'system') return direct;

    // Fallback to legacy theme preference if present
    const legacy = localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as { theme?: string };
      if (parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system') {
        return parsed.theme;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

export function saveCachedTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_CACHE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Reads any legacy LocalStorage expenses without modifying or deleting them.
 */
export function readLegacyLocalExpenses(): LegacyLocalExpense[] {
  try {
    const raw = localStorage.getItem(LEGACY_EXPENSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          typeof item.amount === 'number' &&
          Number.isFinite(item.amount) &&
          item.amount > 0 &&
          typeof item.date === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.date)
      )
      .map((item) => ({
        id: String(item.id),
        title: String(item.title).trim(),
        amount: Math.round(Number(item.amount) * 100) / 100,
        category: typeof item.category === 'string' ? item.category : 'other',
        date: String(item.date),
        paymentMethod: VALID_METHODS.includes(item.paymentMethod as PaymentMethod)
          ? (item.paymentMethod as PaymentMethod)
          : 'UPI',
        note: typeof item.note === 'string' ? item.note.trim() : undefined,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
      }));
  } catch {
    return [];
  }
}

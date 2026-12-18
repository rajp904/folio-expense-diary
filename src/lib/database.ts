import type {
  CustomCategory,
  Expense,
  LegacyLocalExpense,
  PaymentMethod,
  ThemeMode,
  UserPreferences,
  UserProfile,
} from '../types/expense';
import { supabase } from './supabase';

const VALID_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Bank Transfer', 'Wallet'];
const PAGE_SIZE = 1000;

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.');
  }
  return supabase;
}

interface ExpenseRow {
  id: string;
  user_id: string;
  title: string;
  amount: number | string;
  category: string;
  expense_date: string;
  payment_method: string;
  note: string | null;
  client_ref: string | null;
  created_at: string;
  updated_at: string;
}

interface CustomCategoryRow {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  color_hex: string;
  created_at: string;
}

function mapExpenseRow(row: ExpenseRow): Expense {
  const method = VALID_METHODS.includes(row.payment_method as PaymentMethod)
    ? (row.payment_method as PaymentMethod)
    : 'UPI';
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    amount: Math.round(Number(row.amount) * 100) / 100,
    category: row.category,
    date: row.expense_date,
    paymentMethod: method,
    note: row.note ?? undefined,
    clientRef: row.client_ref,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCustomCategoryRow(row: CustomCategoryRow): CustomCategory {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    slug: row.slug,
    colorHex: row.color_hex,
    createdAt: row.created_at,
  };
}

export interface UserDataBundle {
  profile: UserProfile;
  preferences: UserPreferences;
  expenses: Expense[];
  customCategories: CustomCategory[];
}

/**
 * Fetches ALL historical expenses for the authenticated user using pagination
 * so records spanning multiple months/years are never silently truncated.
 * Throws on any database error (never returns a fake empty array on failure).
 */
export async function fetchAllExpenses(userId: string): Promise<Expense[]> {
  const client = requireClient();
  const collected: Expense[] = [];
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await client
      .from('expenses')
      .select('*')
      .eq('user_id', userId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(error.message || 'Failed to load expenses from database.');
    }

    const rows = (data ?? []) as ExpenseRow[];
    collected.push(...rows.map(mapExpenseRow));

    if (rows.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  return collected;
}

export async function fetchUserBundle(
  userId: string,
  fallbackEmail: string,
  fallbackName: string
): Promise<UserDataBundle> {
  const client = requireClient();

  const [profileRes, prefsRes, catRes, expenses] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
    client
      .from('custom_categories')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    fetchAllExpenses(userId),
  ]);

  if (profileRes.error) {
    throw new Error(profileRes.error.message || 'Failed to load profile.');
  }
  if (prefsRes.error) {
    throw new Error(prefsRes.error.message || 'Failed to load preferences.');
  }
  if (catRes.error) {
    throw new Error(catRes.error.message || 'Failed to load custom categories.');
  }

  // Ensure profile row exists (idempotent, never overwrites existing data)
  let profile: UserProfile;
  if (profileRes.data) {
    profile = {
      id: profileRes.data.id,
      fullName: profileRes.data.full_name || fallbackName || 'User',
      email: profileRes.data.email || fallbackEmail,
    };
  } else {
    const newProfile = {
      id: userId,
      full_name: fallbackName || fallbackEmail.split('@')[0] || 'User',
      email: fallbackEmail,
    };
    const { error: upsertErr } = await client
      .from('profiles')
      .upsert(newProfile, { onConflict: 'id', ignoreDuplicates: true });
    if (upsertErr) {
      throw new Error(upsertErr.message || 'Failed to initialize profile.');
    }
    profile = {
      id: userId,
      fullName: newProfile.full_name,
      email: newProfile.email,
    };
  }

  // Ensure preferences row exists (idempotent)
  let preferences: UserPreferences;
  if (prefsRes.data) {
    const themeVal: ThemeMode =
      prefsRes.data.theme === 'light' ||
      prefsRes.data.theme === 'dark' ||
      prefsRes.data.theme === 'system'
        ? prefsRes.data.theme
        : 'system';
    const methodVal: PaymentMethod = VALID_METHODS.includes(
      prefsRes.data.default_payment_method as PaymentMethod
    )
      ? (prefsRes.data.default_payment_method as PaymentMethod)
      : 'UPI';
    preferences = {
      theme: themeVal,
      defaultPaymentMethod: methodVal,
      migrationDismissed: Boolean(prefsRes.data.migration_dismissed),
      migrationCompletedAt: prefsRes.data.migration_completed_at ?? null,
    };
  } else {
    const { error: prefErr } = await client
      .from('user_preferences')
      .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true });
    if (prefErr) {
      throw new Error(prefErr.message || 'Failed to initialize preferences.');
    }
    preferences = {
      theme: 'system',
      defaultPaymentMethod: 'UPI',
      migrationDismissed: false,
      migrationCompletedAt: null,
    };
  }

  const customCategories = ((catRes.data ?? []) as CustomCategoryRow[]).map(
    mapCustomCategoryRow
  );

  return { profile, preferences, expenses, customCategories };
}

export interface SaveExpensePayload {
  title: string;
  amount: number;
  category: string;
  date: string;
  paymentMethod: PaymentMethod;
  note?: string;
}

export async function insertExpense(
  userId: string,
  payload: SaveExpensePayload
): Promise<Expense> {
  const client = requireClient();
  const { data, error } = await client
    .from('expenses')
    .insert({
      user_id: userId,
      title: payload.title.trim(),
      amount: Math.round(payload.amount * 100) / 100,
      category: payload.category,
      expense_date: payload.date,
      payment_method: payload.paymentMethod,
      note: payload.note?.trim() || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Could not save expense to the database.');
  }

  return mapExpenseRow(data as ExpenseRow);
}

export async function updateExpenseRecord(
  userId: string,
  expenseId: string,
  payload: SaveExpensePayload
): Promise<Expense> {
  const client = requireClient();
  const { data, error } = await client
    .from('expenses')
    .update({
      title: payload.title.trim(),
      amount: Math.round(payload.amount * 100) / 100,
      category: payload.category,
      expense_date: payload.date,
      payment_method: payload.paymentMethod,
      note: payload.note?.trim() || null,
    })
    .eq('id', expenseId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Could not update expense in the database.');
  }

  return mapExpenseRow(data as ExpenseRow);
}

export async function deleteExpenseRecord(
  userId: string,
  expenseId: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('expenses')
    .delete()
    .eq('id', expenseId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Could not delete expense from the database.');
  }
}

export async function insertCustomCategory(
  userId: string,
  name: string,
  colorHex: string
): Promise<CustomCategory> {
  const client = requireClient();
  const cleanName = name.trim();
  const baseSlug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const slug = `custom:${baseSlug || Date.now()}`;

  const { data, error } = await client
    .from('custom_categories')
    .insert({
      user_id: userId,
      name: cleanName,
      slug,
      color_hex: colorHex,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Could not create custom category.');
  }

  return mapCustomCategoryRow(data as CustomCategoryRow);
}

export async function deleteCustomCategoryRecord(
  userId: string,
  categoryId: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('custom_categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Could not delete custom category.');
  }
}

export async function updateUserProfileRecord(
  userId: string,
  fullName: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('profiles')
    .update({ full_name: fullName.trim() })
    .eq('id', userId);

  if (error) {
    throw new Error(error.message || 'Could not update profile.');
  }
}

export async function updateUserPreferencesRecord(
  userId: string,
  patch: Partial<{
    theme: ThemeMode;
    defaultPaymentMethod: PaymentMethod;
    migrationDismissed: boolean;
    migrationCompletedAt: string | null;
  }>
): Promise<void> {
  const client = requireClient();
  const payload: Record<string, unknown> = {};
  if (patch.theme !== undefined) payload.theme = patch.theme;
  if (patch.defaultPaymentMethod !== undefined) {
    payload.default_payment_method = patch.defaultPaymentMethod;
  }
  if (patch.migrationDismissed !== undefined) {
    payload.migration_dismissed = patch.migrationDismissed;
  }
  if (patch.migrationCompletedAt !== undefined) {
    payload.migration_completed_at = patch.migrationCompletedAt;
  }

  const { error } = await client
    .from('user_preferences')
    .update(payload)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Could not save preferences.');
  }
}

/**
 * Idempotently migrates legacy LocalStorage expenses into PostgreSQL.
 * Uses unique index (user_id, client_ref) with ignoreDuplicates so running this
 * multiple times or on another device can NEVER create duplicates.
 */
export async function migrateLegacyExpenses(
  userId: string,
  items: LegacyLocalExpense[]
): Promise<number> {
  const client = requireClient();
  if (items.length === 0) return 0;

  const rows = items.map((item) => ({
    user_id: userId,
    title: item.title.trim().slice(0, 120),
    amount: Math.round(item.amount * 100) / 100,
    category: item.category || 'other',
    expense_date: item.date,
    payment_method: VALID_METHODS.includes(item.paymentMethod) ? item.paymentMethod : 'UPI',
    note: item.note?.trim() || null,
    client_ref: `legacy:${item.id}`,
  }));

  const { data, error } = await client
    .from('expenses')
    .upsert(rows, { onConflict: 'user_id,client_ref', ignoreDuplicates: true })
    .select('id');

  if (error) {
    throw new Error(error.message || 'Migration failed. Your local records are untouched.');
  }

  await updateUserPreferencesRecord(userId, {
    migrationCompletedAt: new Date().toISOString(),
    migrationDismissed: true,
  });

  return (data ?? []).length;
}

export type BuiltInCategoryId =
  | 'food'
  | 'groceries'
  | 'transport'
  | 'shopping'
  | 'bills'
  | 'health'
  | 'entertainment'
  | 'education'
  | 'travel'
  | 'other';

/** Built-in category ID or a user-created custom category slug (e.g. "custom:pets") */
export type CategoryId = string;

export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Bank Transfer' | 'Wallet';

export interface CustomCategory {
  id: string;
  userId: string;
  name: string;
  slug: string;
  colorHex: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  userId: string;
  title: string;
  amount: number;
  category: CategoryId;
  /** ISO calendar date: YYYY-MM-DD */
  date: string;
  paymentMethod: PaymentMethod;
  note?: string;
  clientRef?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LegacyLocalExpense {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  paymentMethod: PaymentMethod;
  note?: string;
  createdAt?: string;
}

export interface DateGroup {
  date: string;
  fullDateLabel: string;
  dayName: string;
  relativeLabel: string | null;
  expenses: Expense[];
  total: number;
  count: number;
}

export type DateRangePreset =
  | 'today'
  | 'last7'
  | 'thisMonth'
  | 'lastMonth'
  | 'allTime'
  | 'custom';

export interface DateRangeFilter {
  preset: DateRangePreset;
  customStart: string;
  customEnd: string;
}

export type AppTab = 'dashboard' | 'history' | 'calendar' | 'profile';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
}

export interface UserPreferences {
  theme: ThemeMode;
  defaultPaymentMethod: PaymentMethod;
  migrationDismissed: boolean;
  migrationCompletedAt: string | null;
}

export type DataLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'success' | 'danger' | 'info';
  retryLabel?: string;
  onRetry?: () => void;
}

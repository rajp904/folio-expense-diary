import type { BuiltInCategoryId, CustomCategory, PaymentMethod } from '../types/expense';

export interface CategoryMeta {
  id: string;
  label: string;
  shortLabel: string;
  hex: string;
  iconBg: string;
  iconText: string;
  badgeBg: string;
  badgeText: string;
  ring: string;
  barClass: string;
  isCustom?: boolean;
}

export const CATEGORIES: Record<BuiltInCategoryId, CategoryMeta> = {
  food: {
    id: 'food',
    label: 'Food & Dining',
    shortLabel: 'Food',
    hex: '#f97316',
    iconBg: 'bg-orange-100 dark:bg-orange-500/15',
    iconText: 'text-orange-600 dark:text-orange-400',
    badgeBg: 'bg-orange-50 dark:bg-orange-500/10',
    badgeText: 'text-orange-700 dark:text-orange-300',
    ring: 'ring-orange-500/20',
    barClass: 'bg-orange-500',
  },
  groceries: {
    id: 'groceries',
    label: 'Groceries',
    shortLabel: 'Groceries',
    hex: '#10b981',
    iconBg: 'bg-emerald-100 dark:bg-emerald-500/15',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-500/10',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    ring: 'ring-emerald-500/20',
    barClass: 'bg-emerald-500',
  },
  transport: {
    id: 'transport',
    label: 'Transport',
    shortLabel: 'Transport',
    hex: '#3b82f6',
    iconBg: 'bg-blue-100 dark:bg-blue-500/15',
    iconText: 'text-blue-600 dark:text-blue-400',
    badgeBg: 'bg-blue-50 dark:bg-blue-500/10',
    badgeText: 'text-blue-700 dark:text-blue-300',
    ring: 'ring-blue-500/20',
    barClass: 'bg-blue-500',
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping',
    shortLabel: 'Shopping',
    hex: '#8b5cf6',
    iconBg: 'bg-violet-100 dark:bg-violet-500/15',
    iconText: 'text-violet-600 dark:text-violet-400',
    badgeBg: 'bg-violet-50 dark:bg-violet-500/10',
    badgeText: 'text-violet-700 dark:text-violet-300',
    ring: 'ring-violet-500/20',
    barClass: 'bg-violet-500',
  },
  bills: {
    id: 'bills',
    label: 'Bills & Utilities',
    shortLabel: 'Bills',
    hex: '#f59e0b',
    iconBg: 'bg-amber-100 dark:bg-amber-500/15',
    iconText: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-50 dark:bg-amber-500/10',
    badgeText: 'text-amber-700 dark:text-amber-300',
    ring: 'ring-amber-500/20',
    barClass: 'bg-amber-500',
  },
  health: {
    id: 'health',
    label: 'Health & Wellness',
    shortLabel: 'Health',
    hex: '#f43f5e',
    iconBg: 'bg-rose-100 dark:bg-rose-500/15',
    iconText: 'text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-50 dark:bg-rose-500/10',
    badgeText: 'text-rose-700 dark:text-rose-300',
    ring: 'ring-rose-500/20',
    barClass: 'bg-rose-500',
  },
  entertainment: {
    id: 'entertainment',
    label: 'Entertainment',
    shortLabel: 'Fun',
    hex: '#a855f7',
    iconBg: 'bg-purple-100 dark:bg-purple-500/15',
    iconText: 'text-purple-600 dark:text-purple-400',
    badgeBg: 'bg-purple-50 dark:bg-purple-500/10',
    badgeText: 'text-purple-700 dark:text-purple-300',
    ring: 'ring-purple-500/20',
    barClass: 'bg-purple-500',
  },
  education: {
    id: 'education',
    label: 'Education',
    shortLabel: 'Education',
    hex: '#0ea5e9',
    iconBg: 'bg-sky-100 dark:bg-sky-500/15',
    iconText: 'text-sky-600 dark:text-sky-400',
    badgeBg: 'bg-sky-50 dark:bg-sky-500/10',
    badgeText: 'text-sky-700 dark:text-sky-300',
    ring: 'ring-sky-500/20',
    barClass: 'bg-sky-500',
  },
  travel: {
    id: 'travel',
    label: 'Travel',
    shortLabel: 'Travel',
    hex: '#2563eb',
    iconBg: 'bg-indigo-100 dark:bg-indigo-500/15',
    iconText: 'text-indigo-600 dark:text-indigo-400',
    badgeBg: 'bg-indigo-50 dark:bg-indigo-500/10',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    ring: 'ring-indigo-500/20',
    barClass: 'bg-indigo-500',
  },
  other: {
    id: 'other',
    label: 'Other',
    shortLabel: 'Other',
    hex: '#16a34a',
    iconBg: 'bg-green-100 dark:bg-green-500/15',
    iconText: 'text-green-600 dark:text-green-400',
    badgeBg: 'bg-green-50 dark:bg-green-500/10',
    badgeText: 'text-green-700 dark:text-green-300',
    ring: 'ring-green-500/20',
    barClass: 'bg-green-500',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export const CUSTOM_CATEGORY_COLORS = [
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#f97316',
  '#f59e0b',
  '#f43f5e',
  '#06b6d4',
  '#84cc16',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Card',
  'Cash',
  'Bank Transfer',
  'Wallet',
];

export function resolveCategoryMeta(
  categoryId: string,
  customCategories: CustomCategory[] = []
): CategoryMeta {
  if (categoryId in CATEGORIES) {
    return CATEGORIES[categoryId as BuiltInCategoryId];
  }
  const custom = customCategories.find((c) => c.slug === categoryId);
  if (custom) {
    return {
      id: custom.slug,
      label: custom.name,
      shortLabel: custom.name.length > 10 ? `${custom.name.slice(0, 9)}…` : custom.name,
      hex: custom.colorHex,
      iconBg: 'bg-slate-100 dark:bg-slate-800',
      iconText: 'text-slate-700 dark:text-slate-200',
      badgeBg: 'bg-slate-100 dark:bg-slate-800/80',
      badgeText: 'text-slate-700 dark:text-slate-200',
      ring: 'ring-slate-500/15',
      barClass: 'bg-emerald-500',
      isCustom: true,
    };
  }
  return CATEGORIES.other;
}

export function buildAllCategories(customCategories: CustomCategory[] = []): CategoryMeta[] {
  return [
    ...CATEGORY_LIST,
    ...customCategories.map((c) => resolveCategoryMeta(c.slug, customCategories)),
  ];
}

import {
  Car,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  MoreHorizontal,
  Plane,
  ReceiptText,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  Utensils,
  type LucideProps,
} from 'lucide-react';
import { CATEGORIES, resolveCategoryMeta } from '../constants/categories';
import type { BuiltInCategoryId, CustomCategory } from '../types/expense';

const ICON_MAP: Record<BuiltInCategoryId, React.ComponentType<LucideProps>> = {
  food: Utensils,
  groceries: ShoppingBasket,
  transport: Car,
  shopping: ShoppingBag,
  bills: ReceiptText,
  health: HeartPulse,
  entertainment: Clapperboard,
  education: GraduationCap,
  travel: Plane,
  other: MoreHorizontal,
};

interface CategoryIconProps {
  category: string;
  customCategories?: CustomCategory[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
  md: { box: 'h-10 w-10 rounded-xl', icon: 'h-[18px] w-[18px]' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-5 w-5' },
};

export function CategoryIcon({
  category,
  customCategories = [],
  size = 'md',
  className = '',
}: CategoryIconProps) {
  const sz = SIZE_CLASSES[size];
  const isBuiltIn = category in CATEGORIES;

  if (isBuiltIn) {
    const meta = CATEGORIES[category as BuiltInCategoryId];
    const Icon = ICON_MAP[category as BuiltInCategoryId];
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center ring-1 ring-inset ${meta.iconBg} ${meta.iconText} ${meta.ring} ${sz.box} ${className}`}
        aria-hidden="true"
      >
        <Icon className={sz.icon} strokeWidth={2} />
      </span>
    );
  }

  const meta = resolveCategoryMeta(category, customCategories);
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ring-1 ring-inset ring-black/5 dark:ring-white/10 ${sz.box} ${className}`}
      style={{
        backgroundColor: `${meta.hex}20`,
        color: meta.hex,
      }}
      aria-hidden="true"
    >
      <Tag className={sz.icon} strokeWidth={2} />
    </span>
  );
}

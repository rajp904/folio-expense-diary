import {
  CalendarDays,
  FileDown,
  History,
  LayoutDashboard,
  Moon,
  Plus,
  Sun,
  UserCircle2,
} from 'lucide-react';
import type { AppTab } from '../types/expense';

interface NavigationProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onAddExpense: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenReport: () => void;
  displayName: string;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'history', label: 'History', shortLabel: 'History', icon: History },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarDays },
  { id: 'profile', label: 'Profile', shortLabel: 'Profile', icon: UserCircle2 },
];

export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/30">
        <span className="font-display text-lg font-extrabold leading-none">F</span>
      </div>
      <div className="min-w-0 leading-tight">
        <p className="font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
          Folio
        </p>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Expense Diary
        </p>
      </div>
    </div>
  );
}

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  onAddExpense,
  isDark,
  onToggleTheme,
  onOpenReport,
  displayName,
}: NavigationProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white/95 px-4 py-5 backdrop-blur md:flex dark:border-slate-800/90 dark:bg-[#11161e]/95"
    >
      <div className="px-2">
        <BrandLogo />
      </div>

      {/* Single Add Expense CTA on desktop */}
      <button
        type="button"
        onClick={onAddExpense}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/30 transition hover:bg-emerald-700 active:scale-[0.98] dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
      >
        <Plus className="h-4 w-4" strokeWidth={2.5} />
        Add Expense
      </button>

      <nav className="mt-6 flex-1 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:bg-emerald-500/12 dark:text-emerald-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.9} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Single Download Report Button on desktop */}
      <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800/80">
        <button
          type="button"
          onClick={onOpenReport}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700/80 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
        >
          <FileDown className="h-3.5 w-3.5" />
          Download Report
        </button>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/40">
          <p className="min-w-0 truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
            {displayName}
          </p>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-600 transition hover:text-emerald-600 dark:border-slate-700 dark:bg-[#141922] dark:text-amber-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

export function MobileTopHeader({
  isDark,
  onToggleTheme,
  onOpenReport,
}: Pick<NavigationProps, 'isDark' | 'onToggleTheme' | 'onOpenReport'>) {
  return (
    <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-md md:hidden dark:border-slate-800/80 dark:bg-[#0b0f14]/90">
      <BrandLogo />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenReport}
          aria-label="Download report"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 transition hover:text-emerald-600 dark:border-slate-700/80 dark:bg-[#141922] dark:text-slate-300"
        >
          <FileDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 transition hover:text-emerald-600 dark:border-slate-700/80 dark:bg-[#141922] dark:text-amber-300"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onAddExpense,
}: Pick<NavigationProps, 'activeTab' | 'onSelectTab' | 'onAddExpense'>) {
  const leftItems = NAV_ITEMS.slice(0, 2);
  const rightItems = NAV_ITEMS.slice(2, 4);

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print safe-pb fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-1.5 pt-1.5 backdrop-blur-lg md:hidden dark:border-slate-800/90 dark:bg-[#11161e]/95"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        {leftItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 hover:text-slate-700 dark:text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold">{item.shortLabel}</span>
            </button>
          );
        })}

        {/* Single prominent central green Add Expense button on mobile */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onAddExpense}
            aria-label="Add expense"
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-600/35 ring-4 ring-white transition hover:brightness-105 active:scale-95 dark:ring-[#11161e]"
          >
            <Plus className="h-7 w-7" strokeWidth={2.5} />
          </button>
        </div>

        {rightItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 hover:text-slate-700 dark:text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

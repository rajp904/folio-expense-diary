import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CalendarView } from './components/CalendarView';
import { CategoryBreakdown } from './components/CategoryBreakdown';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DateRangeFilterBar } from './components/DateRangeFilterBar';
import { DateTimeline } from './components/DateTimeline';
import { ExpenseFormSheet } from './components/ExpenseFormSheet';
import { HistoryView } from './components/HistoryView';
import { MigrationPromptModal } from './components/MigrationPromptModal';
import {
  DesktopSidebar,
  MobileBottomNav,
  MobileTopHeader,
} from './components/Navigation';
import { ProfileView } from './components/ProfileView';
import { ReportModal } from './components/ReportModal';
import { SummaryCards } from './components/SummaryCards';
import { ToastContainer } from './components/ToastContainer';
import { resolveCategoryMeta } from './constants/categories';
import {
  deleteCustomCategoryRecord,
  deleteExpenseRecord,
  fetchUserBundle,
  insertCustomCategory,
  insertExpense,
  migrateLegacyExpenses,
  updateExpenseRecord,
  updateUserPreferencesRecord,
  updateUserProfileRecord,
} from './lib/database';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type {
  AppTab,
  CategoryId,
  CustomCategory,
  DataLoadStatus,
  DateRangeFilter,
  Expense,
  LegacyLocalExpense,
  PaymentMethod,
  ThemeMode,
  ToastItem,
  UserPreferences,
  UserProfile,
} from './types/expense';
import {
  computeCategoryBreakdown,
  computeDashboardMetrics,
} from './utils/analytics';
import {
  filterExpensesByRange,
  formatFullDate,
  getResolvedDateRange,
  groupExpensesByDate,
  toISODate,
} from './utils/date';
import {
  loadCachedTheme,
  readLegacyLocalExpenses,
  saveCachedTheme,
} from './utils/storage';

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  defaultPaymentMethod: 'UPI',
  migrationDismissed: false,
  migrationCompletedAt: null,
};

export default function App() {
  // Auth session state
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);

  // Database state (NEVER initialized with empty fake persistence — gated by loadStatus)
  const [loadStatus, setLoadStatus] = useState<DataLoadStatus>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(() => ({
    ...DEFAULT_PREFERENCES,
    theme: loadCachedTheme(),
  }));
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);

  // Legacy LocalStorage migration state (confirmed explicitly by user)
  const [pendingMigration, setPendingMigration] = useState<LegacyLocalExpense[]>([]);
  const [migrationOpen, setMigrationOpen] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  // Navigation & filters
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [dashboardFilter, setDashboardFilter] = useState<DateRangeFilter>({
    preset: 'thisMonth',
    customStart: '',
    customEnd: '',
  });
  const [dashboardCategory, setDashboardCategory] = useState<CategoryId | 'all'>('all');

  const [historyFilter, setHistoryFilter] = useState<DateRangeFilter>({
    preset: 'allTime',
    customStart: '',
    customEnd: '',
  });
  const [historyCategory, setHistoryCategory] = useState<CategoryId | 'all'>('all');
  const [historySearch, setHistorySearch] = useState('');

  // Modals & sheets
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [reportOpen, setReportOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Theme resolution
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const isDark =
    preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    saveCachedTheme(preferences.theme);
  }, [isDark, preferences.theme]);

  const todayISO = toISODate();

  const pushToast = useCallback(
    (
      message: string,
      variant: ToastItem['variant'] = 'success',
      options?: { retryLabel?: string; onRetry?: () => void }
    ) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, variant, ...options },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, options?.onRetry ? 7000 : 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initialize Supabase Auth listener
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
      setSession(nextSession);
      if (event === 'SIGNED_OUT') {
        // Clear ONLY in-memory React state on logout — never touch database records
        setProfile(null);
        setExpenses([]);
        setCustomCategories([]);
        setLoadStatus('idle');
        setLoadError(null);
        setPendingMigration([]);
        setMigrationOpen(false);
        setActiveTab('dashboard');
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load user bundle from Supabase PostgreSQL after every login/session restore
  const loadUserData = useCallback(async (activeSession: Session) => {
    const user = activeSession.user;
    const fallbackName =
      typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
        ? user.user_metadata.full_name.trim()
        : (user.email ?? 'User').split('@')[0];

    setLoadStatus('loading');
    setLoadError(null);

    try {
      const bundle = await fetchUserBundle(user.id, user.email ?? '', fallbackName);
      setProfile(bundle.profile);
      setPreferences(bundle.preferences);
      setExpenses(bundle.expenses);
      setCustomCategories(bundle.customCategories);
      setLoadStatus('loaded');

      // Check for legacy LocalStorage records ONLY after a successful DB fetch
      if (!bundle.preferences.migrationDismissed && !bundle.preferences.migrationCompletedAt) {
        const legacy = readLegacyLocalExpenses();
        if (legacy.length > 0) {
          const existingRefs = new Set(
            bundle.expenses.map((e) => e.clientRef).filter(Boolean)
          );
          const unmigrated = legacy.filter((l) => !existingRefs.has(`legacy:${l.id}`));
          if (unmigrated.length > 0) {
            setPendingMigration(unmigrated);
            setMigrationOpen(true);
          }
        }
      }
    } catch (err) {
      // NEVER treat a failed database request as an empty account!
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to load your data from the database.';
      setLoadError(msg);
      setLoadStatus('error');
    }
  }, []);

  useEffect(() => {
    if (session && !recoveryMode) {
      void loadUserData(session);
    }
  }, [session, recoveryMode, loadUserData]);

  // Theme toggle (cached locally + synced to Supabase if signed in)
  const handleToggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = isDark ? 'light' : 'dark';
    setPreferences((prev) => ({ ...prev, theme: nextTheme }));
    saveCachedTheme(nextTheme);
    if (session) {
      void updateUserPreferencesRecord(session.user.id, { theme: nextTheme }).catch(() => {
        pushToast('Theme saved locally; sync failed.', 'info');
      });
    }
  }, [isDark, session, pushToast]);

  // Migration confirmation handlers
  const handleConfirmMigration = useCallback(async () => {
    if (!session || pendingMigration.length === 0) return;
    setMigrating(true);
    setMigrationError(null);
    try {
      const insertedCount = await migrateLegacyExpenses(session.user.id, pendingMigration);
      setMigrationOpen(false);
      setPendingMigration([]);
      await loadUserData(session);
      pushToast(
        insertedCount > 0
          ? `Imported ${insertedCount} ${insertedCount === 1 ? 'record' : 'records'}`
          : 'Records already synced',
        'success'
      );
    } catch (err) {
      setMigrationError(
        err instanceof Error ? err.message : 'Migration failed. Please retry.'
      );
    } finally {
      setMigrating(false);
    }
  }, [session, pendingMigration, loadUserData, pushToast]);

  const handleDismissMigration = useCallback(async () => {
    setMigrationOpen(false);
    setPendingMigration([]);
    if (session) {
      try {
        await updateUserPreferencesRecord(session.user.id, { migrationDismissed: true });
        setPreferences((prev) => ({ ...prev, migrationDismissed: true }));
      } catch {
        // Non-blocking
      }
    }
  }, [session]);

  // Add / Edit Expense (direct PostgreSQL persistence; throws on error so modal shows Retry)
  const openAddSheet = useCallback(() => {
    setEditingExpense(null);
    setPrefillDate(undefined);
    setSheetOpen(true);
  }, []);

  const openEditSheet = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setPrefillDate(expense.date);
    setSheetOpen(true);
  }, []);

  const handleSaveExpense = useCallback(
    async (data: {
      id?: string;
      title: string;
      amount: number;
      category: CategoryId;
      date: string;
      paymentMethod: PaymentMethod;
      note?: string;
    }) => {
      if (!session) throw new Error('You are signed out. Please log in again.');

      if (data.id) {
        const updated = await updateExpenseRecord(session.user.id, data.id, data);
        setExpenses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        pushToast(`Updated "${updated.title}"`, 'success');
      } else {
        const created = await insertExpense(session.user.id, data);
        setExpenses((prev) => [created, ...prev]);
        pushToast(`Saved "${created.title}"`, 'success');
      }
    },
    [session, pushToast]
  );

  // Explicit individual delete only
  const executeDelete = useCallback(
    async (target: Expense) => {
      if (!session) return;
      setDeleting(true);
      try {
        await deleteExpenseRecord(session.user.id, target.id);
        setExpenses((prev) => prev.filter((item) => item.id !== target.id));
        setPendingDelete(null);
        pushToast(`Deleted "${target.title}"`, 'danger');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to delete expense.';
        pushToast(msg, 'danger', {
          retryLabel: 'Retry',
          onRetry: () => void executeDelete(target),
        });
      } finally {
        setDeleting(false);
      }
    },
    [session, pushToast]
  );

  // Profile & Custom Categories
  const handleSaveProfile = useCallback(
    async (fullName: string) => {
      if (!session) throw new Error('Not signed in.');
      await updateUserProfileRecord(session.user.id, fullName);
      setProfile((prev) => (prev ? { ...prev, fullName } : prev));
      pushToast('Profile updated', 'success');
    },
    [session, pushToast]
  );

  const handleUpdatePreferences = useCallback(
    async (patch: Partial<{ theme: ThemeMode; defaultPaymentMethod: PaymentMethod }>) => {
      if (!session) return;
      const previous = preferences;
      setPreferences((prev) => ({ ...prev, ...patch }));
      try {
        await updateUserPreferencesRecord(session.user.id, patch);
        pushToast('Preferences saved', 'success');
      } catch (err) {
        setPreferences(previous);
        pushToast(
          err instanceof Error ? err.message : 'Failed to save preferences.',
          'danger',
          {
            retryLabel: 'Retry',
            onRetry: () => void handleUpdatePreferences(patch),
          }
        );
      }
    },
    [session, preferences, pushToast]
  );

  const handleAddCustomCategory = useCallback(
    async (name: string, colorHex: string) => {
      if (!session) throw new Error('Not signed in.');
      const created = await insertCustomCategory(session.user.id, name, colorHex);
      setCustomCategories((prev) => [...prev, created]);
      pushToast(`Added "${created.name}"`, 'success');
    },
    [session, pushToast]
  );

  const handleDeleteCustomCategory = useCallback(
    async (categoryId: string) => {
      if (!session) return;
      try {
        await deleteCustomCategoryRecord(session.user.id, categoryId);
        setCustomCategories((prev) => prev.filter((c) => c.id !== categoryId));
        pushToast('Category removed', 'info');
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : 'Failed to remove category.',
          'danger',
          {
            retryLabel: 'Retry',
            onRetry: () => void handleDeleteCustomCategory(categoryId),
          }
        );
      }
    },
    [session, pushToast]
  );

  const handleSignOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  // Derived data (dashboard)
  const dashboardRange = useMemo(
    () => getResolvedDateRange(dashboardFilter, todayISO),
    [dashboardFilter, todayISO]
  );

  const dashboardRangeExpenses = useMemo(
    () => filterExpensesByRange(expenses, dashboardFilter, todayISO),
    [expenses, dashboardFilter, todayISO]
  );

  const dashboardFilteredExpenses = useMemo(
    () =>
      dashboardCategory === 'all'
        ? dashboardRangeExpenses
        : dashboardRangeExpenses.filter((e) => e.category === dashboardCategory),
    [dashboardRangeExpenses, dashboardCategory]
  );

  const dashboardGroups = useMemo(
    () => groupExpensesByDate(dashboardFilteredExpenses, todayISO),
    [dashboardFilteredExpenses, todayISO]
  );

  const dashboardMetrics = useMemo(
    () => computeDashboardMetrics(expenses, dashboardRangeExpenses, todayISO),
    [expenses, dashboardRangeExpenses, todayISO]
  );

  const dashboardBreakdown = useMemo(
    () => computeCategoryBreakdown(dashboardRangeExpenses, customCategories),
    [dashboardRangeExpenses, customCategories]
  );

  // Derived data (history)
  const historyRange = useMemo(
    () => getResolvedDateRange(historyFilter, todayISO),
    [historyFilter, todayISO]
  );

  const historyRangeExpenses = useMemo(
    () => filterExpensesByRange(expenses, historyFilter, todayISO),
    [expenses, historyFilter, todayISO]
  );

  const historyFilteredExpenses = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return historyRangeExpenses.filter((e) => {
      if (historyCategory !== 'all' && e.category !== historyCategory) return false;
      if (!q) return true;
      const catLabel = resolveCategoryMeta(e.category, customCategories).label.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        e.paymentMethod.toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        (e.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [historyRangeExpenses, historyCategory, historySearch, customCategories]);

  const historyGroups = useMemo(
    () => groupExpensesByDate(historyFilteredExpenses, todayISO),
    [historyFilteredExpenses, todayISO]
  );

  const historyTotal = useMemo(
    () => historyFilteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [historyFilteredExpenses]
  );

  // 1. Auth Loading Gate
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] dark:bg-[#0b0f14]">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600 dark:text-emerald-400" />
      </div>
    );
  }

  // 2. Protected Route Gate (Unauthenticated OR Password Recovery)
  if (!isSupabaseConfigured || !session || recoveryMode) {
    return (
      <AuthScreen
        modeOverride={recoveryMode ? 'recovery' : null}
        onRecoveryComplete={() => setRecoveryMode(false)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  // 3. Initial Database Loading Screen
  if (loadStatus === 'idle' || (loadStatus === 'loading' && !profile)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f8fafc] px-4 text-center dark:bg-[#0b0f14]">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600 dark:text-emerald-400" />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading your expense diary...
        </p>
      </div>
    );
  }

  // 4. Database Error State (NEVER pretend it's an empty account!)
  if (loadStatus === 'error' && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 dark:bg-[#0b0f14]">
        <div className="card-shadow w-full max-w-md rounded-3xl border border-rose-200/80 bg-white p-6 text-center dark:border-rose-500/25 dark:bg-[#141922]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-lg font-bold text-slate-900 dark:text-white">
            Could not load your records
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {loadError || 'A network or database error occurred. Your saved data is safe.'}
          </p>
          <div className="mt-6 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Log Out
            </button>
            <button
              type="button"
              onClick={() => void loadUserData(session)}
              className="inline-flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeProfile: UserProfile = profile ?? {
    id: session.user.id,
    fullName: session.user.email?.split('@')[0] ?? 'User',
    email: session.user.email ?? '',
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc] text-slate-900 transition-colors duration-200 dark:bg-[#0b0f14] dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <DesktopSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onAddExpense={openAddSheet}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onOpenReport={() => setReportOpen(true)}
          displayName={activeProfile.fullName}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Header */}
          <MobileTopHeader
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            onOpenReport={() => setReportOpen(true)}
          />

          <main className="safe-pb-nav mx-auto w-full max-w-6xl flex-1 px-3.5 pt-4 sm:px-6 md:pb-12 md:pt-7 lg:px-8">
            {loadError && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                <span>{loadError}</span>
                <button
                  type="button"
                  onClick={() => void loadUserData(session)}
                  className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            )}

            {activeTab === 'dashboard' && (
              <div className="space-y-4 sm:space-y-5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px] dark:text-white">
                  Dashboard
                </h1>

                <SummaryCards metrics={dashboardMetrics} />

                <DateRangeFilterBar
                  filter={dashboardFilter}
                  onChange={setDashboardFilter}
                  periodLabel={dashboardRange.label}
                  periodTotal={dashboardMetrics.selectedTotal}
                  periodCount={dashboardMetrics.selectedCount}
                />

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="space-y-3.5 lg:col-span-8">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                        Date-wise Expenses
                      </h2>
                      {dashboardCategory !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setDashboardCategory('all')}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {resolveCategoryMeta(dashboardCategory, customCategories).shortLabel} ×
                        </button>
                      )}
                    </div>

                    <DateTimeline
                      groups={dashboardGroups}
                      customCategories={customCategories}
                      onEdit={openEditSheet}
                      onDelete={setPendingDelete}
                      hasActiveFilters={
                        expenses.length > 0 &&
                        (dashboardCategory !== 'all' || dashboardFilter.preset !== 'allTime')
                      }
                      onClearFilters={() => {
                        setDashboardCategory('all');
                        setDashboardFilter({
                          preset: 'allTime',
                          customStart: '',
                          customEnd: '',
                        });
                      }}
                    />
                  </div>

                  <div className="lg:col-span-4">
                    <CategoryBreakdown
                      items={dashboardBreakdown}
                      customCategories={customCategories}
                      total={dashboardMetrics.selectedTotal}
                      periodLabel={dashboardRange.label}
                      activeCategory={dashboardCategory}
                      onSelectCategory={setDashboardCategory}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <HistoryView
                dateGroups={historyGroups}
                customCategories={customCategories}
                filter={historyFilter}
                onFilterChange={setHistoryFilter}
                periodLabel={historyRange.label}
                periodTotal={historyTotal}
                periodCount={historyFilteredExpenses.length}
                searchQuery={historySearch}
                onSearchChange={setHistorySearch}
                selectedCategory={historyCategory}
                onSelectCategory={setHistoryCategory}
                onEdit={openEditSheet}
                onDelete={setPendingDelete}
                hasAnyExpenses={expenses.length > 0}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                expenses={expenses}
                customCategories={customCategories}
                onEdit={openEditSheet}
                onDelete={setPendingDelete}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                profile={activeProfile}
                preferences={preferences}
                customCategories={customCategories}
                totalExpensesCount={expenses.length}
                totalAllAmount={dashboardMetrics.totalAll}
                onSaveProfile={handleSaveProfile}
                onUpdatePreferences={handleUpdatePreferences}
                onAddCustomCategory={handleAddCustomCategory}
                onDeleteCustomCategory={handleDeleteCustomCategory}
                onSignOut={handleSignOut}
              />
            )}
          </main>
        </div>
      </div>

      {/* Fixed Mobile Bottom Nav */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onAddExpense={openAddSheet}
      />

      {/* Add / Edit Bottom Sheet / Modal */}
      <ExpenseFormSheet
        open={sheetOpen}
        editingExpense={editingExpense}
        defaultDate={prefillDate}
        defaultPaymentMethod={preferences.defaultPaymentMethod}
        customCategories={customCategories}
        onClose={() => {
          setSheetOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      {/* Single Unified PDF & Excel Report Modal */}
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        expenses={expenses}
        customCategories={customCategories}
        accountName={activeProfile.fullName}
        onDownloaded={(msg) => pushToast(msg, 'success')}
      />

      {/* Confirmed Legacy LocalStorage Migration Modal */}
      <MigrationPromptModal
        open={migrationOpen}
        items={pendingMigration}
        migrating={migrating}
        error={migrationError}
        onConfirm={() => void handleConfirmMigration()}
        onDismiss={() => void handleDismissMigration()}
      />

      {/* Individual Expense Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this expense?"
        description={
          pendingDelete
            ? `Delete "${pendingDelete.title}" on ${formatFullDate(pendingDelete.date)}?`
            : ''
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        onCancel={() => !deleting && setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete && !deleting) {
            void executeDelete(pendingDelete);
          }
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

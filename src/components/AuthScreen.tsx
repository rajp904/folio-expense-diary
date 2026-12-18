import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';

type AuthMode = 'login' | 'signup' | 'forgot' | 'recovery';

interface AuthScreenProps {
  modeOverride?: 'recovery' | null;
  onRecoveryComplete?: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function AuthScreen({
  modeOverride = null,
  onRecoveryComplete,
  isDark,
  onToggleTheme,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>(modeOverride ?? 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState<string | null>(null);

  const activeMode: AuthMode = modeOverride === 'recovery' ? 'recovery' : mode;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setNeedsVerificationEmail(null);
    setPassword('');
    setConfirmPassword('');
  };

  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-10 dark:bg-[#0b0f14]">
        <div className="card-shadow w-full max-w-lg rounded-3xl border border-amber-200/80 bg-white p-6 sm:p-8 dark:border-amber-500/25 dark:bg-[#141922]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <span className="font-display text-lg font-extrabold">F</span>
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Connect Supabase to Start
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Folio Expense Diary requires Supabase credentials.
              </p>
            </div>
          </div>

          <ol className="mt-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            <li>
              1. Run <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">supabase/schema.sql</code> in your Supabase SQL Editor.
            </li>
            <li>
              2. Copy <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">.env.example</code> to <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">.env.local</code>.
            </li>
            <li>
              3. Set <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">VITE_SUPABASE_URL</code> and <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">VITE_SUPABASE_ANON_KEY</code>.
            </li>
            <li>4. Restart the dev server or redeploy on Vercel.</li>
          </ol>

          <p className="mt-5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            See <code className="font-semibold">DEPLOYMENT.md</code> for complete GitHub, Supabase, and Vercel instructions.
          </p>
        </div>
      </div>
    );
  }

  const handleResendVerification = async () => {
    if (!needsVerificationEmail || !supabase) return;
    setSubmitting(true);
    setError(null);
    const { error: resendErr } = await supabase.auth.resend({
      type: 'signup',
      email: needsVerificationEmail,
      options: { emailRedirectTo: getAuthRedirectUrl() },
    });
    setSubmitting(false);
    if (resendErr) {
      setError(resendErr.message);
    } else {
      setNotice(`Verification email sent to ${needsVerificationEmail}.`);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setNotice(null);

    const cleanEmail = email.trim().toLowerCase();

    if (activeMode === 'login') {
      if (!cleanEmail || !password) {
        setError('Enter your email and password.');
        return;
      }
      setSubmitting(true);
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      setSubmitting(false);
      if (signInErr) {
        if (signInErr.message.toLowerCase().includes('email not confirmed')) {
          setNeedsVerificationEmail(cleanEmail);
          setError('Please verify your email before logging in.');
        } else {
          setError(signInErr.message);
        }
      }
      return;
    }

    if (activeMode === 'signup') {
      if (!fullName.trim()) {
        setError('Enter your full name.');
        return;
      }
      if (!cleanEmail) {
        setError('Enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      setSubmitting(true);
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: getAuthRedirectUrl(),
        },
      });
      setSubmitting(false);
      if (signUpErr) {
        setError(signUpErr.message);
        return;
      }
      if (!data.session) {
        setNeedsVerificationEmail(cleanEmail);
        setNotice(
          `Account created. Check ${cleanEmail} to verify your email before logging in.`
        );
      }
      return;
    }

    if (activeMode === 'forgot') {
      if (!cleanEmail) {
        setError('Enter your account email.');
        return;
      }
      setSubmitting(true);
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: getAuthRedirectUrl(),
      });
      setSubmitting(false);
      if (resetErr) {
        setError(resetErr.message);
      } else {
        setNotice(`Password reset link sent to ${cleanEmail}.`);
      }
      return;
    }

    if (activeMode === 'recovery') {
      if (password.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      setSubmitting(false);
      if (updateErr) {
        setError(updateErr.message);
      } else {
        setNotice('Password updated.');
        onRecoveryComplete?.();
        switchMode('login');
      }
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-10 dark:bg-[#0b0f14]">
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 card-shadow transition hover:text-emerald-600 dark:border-slate-800 dark:bg-[#141922] dark:text-amber-300"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25">
            <span className="font-display text-2xl font-extrabold leading-none">F</span>
          </div>
          <h1 className="font-display mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Folio
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {activeMode === 'login' && 'Sign in to your expense diary'}
            {activeMode === 'signup' && 'Create your private expense diary'}
            {activeMode === 'forgot' && 'Reset your password'}
            {activeMode === 'recovery' && 'Choose a new password'}
          </p>
        </div>

        {/* Auth Card */}
        <div className="card-shadow rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7 dark:border-slate-800/90 dark:bg-[#141922]">
          {(activeMode === 'login' || activeMode === 'signup') && (
            <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-[#0d1219]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  activeMode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1a222e] dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  activeMode === 'signup'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1a222e] dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          {activeMode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Log In
            </button>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {activeMode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {activeMode !== 'recovery' && (
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {activeMode !== 'forgot' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {activeMode === 'recovery' ? 'New Password' : 'Password'}
                  </label>
                  {activeMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      activeMode === 'login' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={activeMode === 'login' ? 'Enter password' : 'Min. 6 characters'}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {activeMode === 'recovery' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#0e131a] dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {needsVerificationEmail && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={submitting}
                className="w-full rounded-xl border border-emerald-200 bg-emerald-50/60 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100/70 disabled:opacity-50 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                Resend Verification Email
              </button>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {activeMode === 'login' && 'Log In'}
              {activeMode === 'signup' && 'Create Account'}
              {activeMode === 'forgot' && 'Send Reset Link'}
              {activeMode === 'recovery' && 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

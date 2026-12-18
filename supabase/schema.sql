-- =============================================================================
-- Folio Digital Expense Diary — Supabase PostgreSQL Schema & Security Policies
-- =============================================================================
-- Run this entire script inside your Supabase project's SQL Editor:
--   Dashboard -> SQL Editor -> New Query -> Paste -> Run
--
-- Safety guarantees:
--   * Strict Row Level Security (RLS) isolates every user's data.
--   * No automatic deletion, resets, or cascade wipes on logout/new month.
--   * Idempotent client_ref index prevents duplicate LocalStorage migrations.
--   * Supports unlimited historical expenses across months and years.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Helper trigger function to keep updated_at current on modifications
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Profiles Table (linked 1:1 to auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Note: Deliberately no delete policy on profiles to prevent accidental wipes.

-- -----------------------------------------------------------------------------
-- 2. User Preferences Table
-- -----------------------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  default_payment_method text not null default 'UPI',
  migration_dismissed boolean not null default false,
  migration_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

drop policy if exists "preferences_select_own" on public.user_preferences;
create policy "preferences_select_own"
  on public.user_preferences for select
  using (auth.uid() = user_id);

drop policy if exists "preferences_insert_own" on public.user_preferences;
create policy "preferences_insert_own"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

drop policy if exists "preferences_update_own" on public.user_preferences;
create policy "preferences_update_own"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. Custom Categories Table
-- -----------------------------------------------------------------------------
create table if not exists public.custom_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  slug text not null check (char_length(trim(slug)) between 1 and 60),
  color_hex text not null default '#10b981' check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slug)
);

drop trigger if exists trg_custom_categories_updated_at on public.custom_categories;
create trigger trg_custom_categories_updated_at
  before update on public.custom_categories
  for each row execute function public.set_updated_at();

alter table public.custom_categories enable row level security;

drop policy if exists "custom_categories_select_own" on public.custom_categories;
create policy "custom_categories_select_own"
  on public.custom_categories for select
  using (auth.uid() = user_id);

drop policy if exists "custom_categories_insert_own" on public.custom_categories;
create policy "custom_categories_insert_own"
  on public.custom_categories for insert
  with check (auth.uid() = user_id);

drop policy if exists "custom_categories_update_own" on public.custom_categories;
create policy "custom_categories_update_own"
  on public.custom_categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "custom_categories_delete_own" on public.custom_categories;
create policy "custom_categories_delete_own"
  on public.custom_categories for delete
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. Expenses Table (permanent financial ledger)
-- -----------------------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null check (char_length(trim(category)) between 1 and 60),
  expense_date date not null,
  payment_method text not null default 'UPI' check (
    payment_method in ('UPI', 'Card', 'Cash', 'Bank Transfer', 'Wallet')
  ),
  note text,
  client_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Fast date-wise queries across years of expenses
create index if not exists idx_expenses_user_date
  on public.expenses (user_id, expense_date desc, created_at desc);

-- Idempotent LocalStorage migration guard (no duplicate imports per user)
create unique index if not exists idx_expenses_user_client_ref
  on public.expenses (user_id, client_ref)
  where client_ref is not null;

drop trigger if exists trg_expenses_updated_at on public.expenses;
create trigger trg_expenses_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();

alter table public.expenses enable row level security;

drop policy if exists "expenses_select_own" on public.expenses;
create policy "expenses_select_own"
  on public.expenses for select
  using (auth.uid() = user_id);

drop policy if exists "expenses_insert_own" on public.expenses;
create policy "expenses_insert_own"
  on public.expenses for insert
  with check (auth.uid() = user_id);

drop policy if exists "expenses_update_own" on public.expenses;
create policy "expenses_update_own"
  on public.expenses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "expenses_delete_own" on public.expenses;
create policy "expenses_delete_own"
  on public.expenses for delete
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. Automatic Profile & Preferences Initialization on Signup
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'User'), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

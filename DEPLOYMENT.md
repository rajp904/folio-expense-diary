# Folio Expense Diary — Supabase, GitHub & Vercel Deployment Guide

## 1. Create a Free Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free-tier project.
2. Open **SQL Editor** → **New Query**.
3. Copy the entire contents of `supabase/schema.sql` into the editor and click **Run**.
4. Verify in **Table Editor** that these 4 tables exist with **RLS enabled**:
   - `profiles`
   - `user_preferences`
   - `custom_categories`
   - `expenses`

## 2. Configure Supabase Authentication

1. Go to **Authentication** → **Providers** → **Email**:
   - Keep **Email** enabled.
   - Keep **Confirm email** enabled (for email verification).
   - Keep Google / OAuth providers disabled.
2. Go to **Authentication** → **URL Configuration**:
   - **Site URL**: `https://your-app.vercel.app` (or `http://localhost:5173` while testing locally).
   - **Redirect URLs**: Add both:
     - `http://localhost:5173`
     - `http://localhost:5173/**`
     - `https://your-app.vercel.app`
     - `https://your-app.vercel.app/**`

## 3. Configure Local Environment Variables

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. From Supabase **Project Settings** → **API**, fill in:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
   > Never use or expose the `service_role` secret key in the frontend. Only use the `anon` public key.

3. Ensure `.env.local` is ignored by Git (already included in `.gitignore`).

## 4. Push to GitHub

```bash
git init
git add .
git commit -m "Deploy Folio Expense Diary with Supabase auth and PostgreSQL"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/folio-expense-diary.git
git push -u origin main
```

## 5. Deploy Free on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repository.
2. Framework preset: **Vite** (Build command: `npm run build`, Output directory: `dist`).
3. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**.
5. After deployment, update **Site URL** and **Redirect URLs** in Supabase Authentication to match your live Vercel URL so email verification and password reset links land directly on your app.

## 6. Post-Deployment Verification Checklist

- [ ] Sign up Account A (name, email, password) → receive & click verification email → log in.
- [ ] Add several expenses across multiple dates → refresh browser → confirm all expenses remain.
- [ ] Log out and log back in → confirm all expenses remain.
- [ ] Open another browser/device, log into Account A → confirm expenses sync from PostgreSQL.
- [ ] Sign up Account B → confirm Account B sees an empty diary and cannot view, edit, or delete Account A's expenses (RLS isolation).
- [ ] Navigate calendar to previous months/years → verify older entries remain preserved.
- [ ] Disconnect network temporarily and try saving an expense → verify an error + Retry action appears and existing data is never overwritten.
- [ ] Download both **PDF** and **Excel (.xlsx)** reports for a custom date range and verify date-wise grouping, daily subtotals, and grand total.
- [ ] Verify mobile layout at 320px, 375px, 390px, 414px, 768px, and desktop.

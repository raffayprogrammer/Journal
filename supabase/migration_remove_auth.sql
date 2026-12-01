-- Run this in Supabase SQL Editor to switch to single-user open-access mode.
-- URL: https://supabase.com/dashboard/project/brafvvclzchekrobvlrn/sql/new

-- 1. Drop RLS + auth constraints on trades
alter table public.trades drop constraint if exists trades_user_id_fkey;
alter table public.trades alter column user_id drop not null;
alter table public.trades alter column user_id drop default;
alter table public.trades disable row level security;
drop policy if exists "trades_own" on public.trades;

-- 2. Drop RLS + auth constraints on trade_images
alter table public.trade_images drop constraint if exists trade_images_user_id_fkey;
alter table public.trade_images alter column user_id drop not null;
alter table public.trade_images alter column user_id drop default;
alter table public.trade_images disable row level security;
drop policy if exists "trade_images_own" on public.trade_images;

-- 3. Storage: swap per-user policy for open bucket access
drop policy if exists "charts_own" on storage.objects;
create policy "charts_open" on storage.objects for all
  using (bucket_id = 'charts') with check (bucket_id = 'charts');

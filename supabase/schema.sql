-- GXT Journal — Supabase schema
-- Run in: Supabase Dashboard → SQL Editor → New Query

create extension if not exists "pgcrypto";

create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  traded_at timestamptz not null default now(),

  -- GXT context
  session text not null check (session in ('NY_AM','NY_PM','LONDON','ASIA')),
  instrument text not null default 'NAS100',
  sequence_type text not null check (sequence_type in ('CONTINUATION','REVERSAL','ALIGNED')),
  direction text not null check (direction in ('LONG','SHORT')),
  bias_4h text check (bias_4h in ('BULL','BEAR')),
  entry_tf text check (entry_tf in ('15m','5m','1m')),

  -- prices
  entry_price numeric,
  stop_price numeric,
  target_price numeric,
  exit_price numeric,
  exit_reason text check (exit_reason in ('TP','SL','MANUAL','TIME','BE')),

  -- GXT confluences
  smt_divergence boolean default false,
  smt_pair text,
  killzone_hit boolean default false,
  liquidity_swept boolean default false,
  liquidity_type text check (liquidity_type in ('EQH','EQL','PDH','PDL','SESSION_H','SESSION_L')),

  -- outcome
  r_planned numeric,
  r_realized numeric,
  outcome text check (outcome in ('WIN','LOSS','BE','OPEN')),

  -- review
  confidence int check (confidence between 1 and 5),
  notes text default '',

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists trades_user_date_idx on public.trades (user_id, traded_at desc);
create index if not exists trades_outcome_idx on public.trades (user_id, outcome);

create table if not exists public.trade_images (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid not null references public.trades(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slot text not null check (slot in ('4H','1H','30m','15m','ENTRY','RESULT','EXTRA')),
  storage_path text not null,
  created_at timestamptz default now()
);

create index if not exists trade_images_trade_idx on public.trade_images (trade_id);

-- Row Level Security
alter table public.trades enable row level security;
alter table public.trade_images enable row level security;

drop policy if exists "trades_own" on public.trades;
create policy "trades_own" on public.trades
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "trade_images_own" on public.trade_images;
create policy "trade_images_own" on public.trade_images
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage bucket (run once from Dashboard → Storage → New bucket named 'charts' (PRIVATE))
-- Then apply this policy:
--
-- create policy "charts_own" on storage.objects
--   for all using (bucket_id = 'charts' and auth.uid()::text = (storage.foldername(name))[1])
--   with check (bucket_id = 'charts' and auth.uid()::text = (storage.foldername(name))[1]);

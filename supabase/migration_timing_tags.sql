-- Add timing tags (run in Supabase SQL Editor)
alter table public.trades
  add column if not exists new_hour_open boolean default false,
  add column if not exists within_4h_open boolean default false;

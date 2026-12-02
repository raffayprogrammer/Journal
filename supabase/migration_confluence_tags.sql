-- Add GXT confluence tags (run in Supabase SQL Editor)
alter table public.trades
  add column if not exists tf_4h_key_level boolean default false,
  add column if not exists tf_4h_psp boolean default false,
  add column if not exists tf_1h_psp boolean default false,
  add column if not exists tf_30m_psp boolean default false,
  add column if not exists tf_15m_psp boolean default false,
  add column if not exists gap_continuation boolean default false,
  add column if not exists fvg_present boolean default false,
  add column if not exists displacement boolean default false;

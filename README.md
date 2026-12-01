# GXT Journal

A personal web app to log, review and statistically analyze your NASDAQ (NAS100 / NQ) trades using the **GXT model** (4H Power-of-3 / ICT-derived framework).

## What it does

- **Log every trade** with full GXT context: sequence type (Continuation / Reversal / Aligned), session (NY AM / NY PM / London / Asia), 4H bias, entry timeframe, SMT divergence, killzone, liquidity sweep.
- **Upload 6 timeframe screenshots per trade**: 4H, 1H, 30m, 15m, Entry, Result (+ extras). Supports drag-drop and **paste from clipboard** (Ctrl+V).
- **Notes** in markdown per trade.
- **Stats dashboard** — overall win rate, expectancy, average R win/loss, equity curve, max drawdown, longest losing streak, win rate by session, by day of week.
- **Monthly & quarterly insights** — automatically shows *what your winning trades had in common* and ranks every GXT condition by how much it lifts your win rate. Answers *"most of my wins were based on what?"*.
- **What-If filter** — pick any combo of rules (e.g. only trades with SMT + killzone + confidence ≥ 4) and instantly recompute win rate, expectancy and equity as if you'd only taken those.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind CSS
- Supabase (Postgres + Auth + Storage for screenshots)
- Recharts for the equity curve
- Deploys to Vercel

## Setup

### 1. Create a Supabase project
- Go to https://supabase.com → new project.
- In the dashboard: **SQL Editor → New Query** → paste the contents of `supabase/schema.sql` and run.
- **Storage → New bucket** → name it `charts`, keep it **private**.
- Open the bucket's policies and add this policy (SQL editor):
  ```sql
  create policy "charts_own" on storage.objects
    for all using (bucket_id = 'charts' and auth.uid()::text = (storage.foldername(name))[1])
    with check (bucket_id = 'charts' and auth.uid()::text = (storage.foldername(name))[1]);
  ```
- Under **Authentication → Providers** enable **Email**.

### 2. Copy keys
Create `.env.local` in the project root:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 3. Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000, sign up, then log your first trade.

### 4. Deploy to Vercel
- Push this repo to GitHub (already done).
- Import in Vercel.
- Add the two `NEXT_PUBLIC_SUPABASE_*` env vars.
- Deploy.

## GXT fields logged per trade

| Field | Why it matters |
|---|---|
| Session | NY AM killzone is the GXT primary window |
| Sequence | Continuation / Reversal / Aligned — tells you which GXT playbook |
| 4H bias | Parent PO3 candle direction |
| Entry TF | Which lower TF confirmed |
| SMT divergence + pair | Core GXT confirmation (NQ vs ES) |
| Killzone hit | Was it inside the allowed window |
| Liquidity swept | Pre-entry manipulation (EQH/EQL/PDH/PDL) |
| Entry / Stop / Target / Exit | Auto-computes R planned + R realized |
| Confidence (1–5) | Your conviction at entry |
| Notes | Markdown free-form |
| Screenshots | 4H / 1H / 30m / 15m / Entry / Result |

## Pages

- `/` — Home: this month + all-time KPIs, equity curve, recent trades
- `/trades/new` — Log a trade (6 screenshot slots)
- `/trades` — Filterable journal
- `/trades/[id]` — Full detail + chart stack + notes
- `/stats` — Overall stats + win rate by session + by day
- `/insights` — Monthly / quarterly edge ranking + winner breakdown
- `/whatif` — Filter to a rule combo and see what your win rate would look like

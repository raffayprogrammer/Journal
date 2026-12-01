'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseClient } from '@/lib/supabase';
import { Trade } from '@/lib/types';
import { summarize } from '@/lib/stats';
import StatCard from '@/components/StatCard';
import EquityCurve from '@/components/EquityCurve';
import { format } from 'date-fns';

export default function Home() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');

  useEffect(() => {
    const sb = supabaseClient();
    sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''));
    sb.from('trades').select('*').order('traded_at', { ascending: false }).then(({ data }) => {
      setTrades(data ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="text-muted">Loading…</div>;

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const month = trades.filter(t => new Date(t.traded_at) >= monthStart);
  const sAll = summarize(trades);
  const sMonth = summarize(month);
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const recent = trades.slice(0, 5);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold">Welcome back</h1>
          <p className="text-sm text-muted">{email}</p>
        </div>
        <Link href="/trades/new" className="btn btn-primary">+ Log new trade</Link>
      </header>

      <section>
        <h2 className="kpi-lbl mb-2">This month ({format(now, 'MMM yyyy')})</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Trades" value={String(sMonth.total)} />
          <StatCard label="Win rate" value={pct(sMonth.winRate)} tone={sMonth.winRate >= 0.5 ? 'pos' : 'neu'} />
          <StatCard label="Expectancy" value={sMonth.expectancy.toFixed(2)} tone={sMonth.expectancy > 0 ? 'pos' : 'neg'} />
          <StatCard label="Total R" value={sMonth.totalR.toFixed(2)} tone={sMonth.totalR > 0 ? 'pos' : 'neg'} />
        </div>
      </section>

      <section>
        <h2 className="kpi-lbl mb-2">All-time</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Trades" value={String(sAll.total)} />
          <StatCard label="Win rate" value={pct(sAll.winRate)} />
          <StatCard label="Total R" value={sAll.totalR.toFixed(2)} tone={sAll.totalR > 0 ? 'pos' : 'neg'} />
          <StatCard label="Max DD (R)" value={sAll.maxDrawdownR.toFixed(2)} tone="neg" />
        </div>
      </section>

      <EquityCurve data={sAll.equity} />

      <section className="card">
        <div className="flex items-center justify-between mb-2">
          <div className="kpi-lbl">Recent trades</div>
          <Link href="/trades" className="text-xs text-accent">View all</Link>
        </div>
        {recent.length ? (
          <ul className="divide-y divide-border">
            {recent.map(t => (
              <li key={t.id} className="py-2 flex items-center justify-between text-sm">
                <Link href={`/trades/${t.id}`} className="hover:text-accent">
                  {format(new Date(t.traded_at), 'MMM d, HH:mm')} · {t.sequence_type} · {t.direction}
                </Link>
                <span className={`font-mono ${t.outcome === 'WIN' ? 'text-accent' : t.outcome === 'LOSS' ? 'text-danger' : 'text-muted'}`}>
                  {t.outcome ?? '-'} {t.r_realized != null && `(${t.r_realized.toFixed(2)}R)`}
                </span>
              </li>
            ))}
          </ul>
        ) : <div className="text-muted text-sm">No trades yet. <Link href="/trades/new" className="text-accent">Log your first.</Link></div>}
      </section>
    </div>
  );
}

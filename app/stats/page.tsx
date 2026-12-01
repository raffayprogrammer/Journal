'use client';
import { useEffect, useState } from 'react';
import { supabaseClient } from '@/lib/supabase';
import { Trade } from '@/lib/types';
import { summarize, groupBy } from '@/lib/stats';
import StatCard from '@/components/StatCard';
import EquityCurve from '@/components/EquityCurve';

export default function StatsPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabaseClient().from('trades').select('*').then(({ data }) => {
      setTrades(data ?? []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="text-muted">Loading…</div>;
  const s = summarize(trades);
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

  const bySession = groupBy(trades.filter(t => t.outcome === 'WIN' || t.outcome === 'LOSS'), t => t.session);
  const byDay = groupBy(trades.filter(t => t.outcome === 'WIN' || t.outcome === 'LOSS'),
    t => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(t.traded_at).getUTCDay()]);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Overall stats</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Trades closed" value={String(s.total)} />
        <StatCard label="Win rate" value={pct(s.winRate)} tone={s.winRate >= 0.5 ? 'pos' : 'neu'} />
        <StatCard label="Expectancy (R)" value={s.expectancy.toFixed(2)} tone={s.expectancy > 0 ? 'pos' : 'neg'} />
        <StatCard label="Total R" value={s.totalR.toFixed(2)} tone={s.totalR > 0 ? 'pos' : 'neg'} />
        <StatCard label="Avg R win" value={s.avgRwin.toFixed(2)} tone="pos" />
        <StatCard label="Avg R loss" value={s.avgRloss.toFixed(2)} tone="neg" />
        <StatCard label="Max drawdown (R)" value={s.maxDrawdownR.toFixed(2)} tone="neg" />
        <StatCard label="Longest losing streak" value={String(s.longestLoseStreak)} />
      </div>

      <EquityCurve data={s.equity} />

      <section className="grid md:grid-cols-2 gap-4">
        <WinRateTable title="By session" groups={bySession} />
        <WinRateTable title="By day of week" groups={byDay} />
      </section>
    </div>
  );
}

function WinRateTable({ title, groups }: { title: string; groups: Record<string, Trade[]> }) {
  const rows = Object.entries(groups).map(([k, arr]) => {
    const wins = arr.filter(t => t.outcome === 'WIN').length;
    return { k, n: arr.length, wr: arr.length ? wins / arr.length : 0 };
  }).sort((a, b) => b.n - a.n);
  return (
    <div className="card">
      <div className="kpi-lbl mb-2">{title}</div>
      <table className="w-full text-sm">
        <thead className="text-xs text-muted"><tr className="text-left"><th>Key</th><th>N</th><th>Win %</th></tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.k} className="border-t border-border">
              <td className="py-1">{r.k}</td>
              <td>{r.n}</td>
              <td className={r.wr >= 0.5 ? 'text-accent' : 'text-danger'}>{(r.wr * 100).toFixed(1)}%</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={3} className="text-muted py-3 text-center">No data</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabaseClient } from '@/lib/supabase';
import { Trade } from '@/lib/types';
import { edgeRanking, monthKey, quarterKey, summarize, winnerBreakdown } from '@/lib/stats';

type Scope = 'month' | 'quarter' | 'ytd' | 'all';

export default function InsightsPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<Scope>('month');
  const [periodKey, setPeriodKey] = useState<string>(monthKey(new Date().toISOString()));

  useEffect(() => {
    supabaseClient().from('trades').select('*').order('traded_at', { ascending: false }).then(({ data }) => {
      setTrades(data ?? []);
      setLoading(false);
    });
  }, []);

  const periods = useMemo(() => {
    const keys = new Set<string>();
    trades.forEach(t => keys.add(scope === 'quarter' ? quarterKey(t.traded_at) : monthKey(t.traded_at)));
    return Array.from(keys).sort().reverse();
  }, [trades, scope]);

  useEffect(() => {
    if (!periods.length) return;
    if (!periods.includes(periodKey)) setPeriodKey(periods[0]);
  }, [periods, periodKey]);

  const filtered = useMemo(() => {
    if (scope === 'all') return trades;
    if (scope === 'ytd') {
      const year = new Date().getUTCFullYear();
      return trades.filter(t => new Date(t.traded_at).getUTCFullYear() === year);
    }
    return trades.filter(t => (scope === 'quarter' ? quarterKey(t.traded_at) : monthKey(t.traded_at)) === periodKey);
  }, [trades, scope, periodKey]);

  if (loading) return <div className="text-muted">Loading…</div>;

  const s = summarize(filtered);
  const edges = edgeRanking(filtered);
  const breakdowns = winnerBreakdown(filtered);

  const topEdge = edges[0];
  const bottomEdge = edges[edges.length - 1];

  const summarySentence = (() => {
    if (!s.total) return 'No closed trades in this period yet.';
    const pct = `${(s.winRate * 100).toFixed(0)}%`;
    const bits = [`${s.total} trades, ${s.wins} wins (${pct}), ${s.totalR >= 0 ? '+' : ''}${s.totalR.toFixed(1)}R`];
    if (topEdge && topEdge.lift > 0.05) {
      bits.push(`Your edge is in trades with "${topEdge.tag}" — ${(topEdge.withWinRate * 100).toFixed(0)}% win rate vs ${(topEdge.withoutWinRate * 100).toFixed(0)}% without.`);
    }
    if (bottomEdge && bottomEdge.lift < -0.05) {
      bits.push(`Watch out for "${bottomEdge.tag}" — win rate drops to ${(bottomEdge.withWinRate * 100).toFixed(0)}%.`);
    }
    return bits.join(' ');
  })();

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Insights</h1>
        <div className="flex gap-1">
          {(['month','quarter','ytd','all'] as Scope[]).map(x => (
            <button key={x} onClick={() => setScope(x)}
              className={`tag ${scope === x ? 'bg-accent text-black border-accent' : ''}`}>{x}</button>
          ))}
        </div>
        {(scope === 'month' || scope === 'quarter') && (
          <select className="input max-w-[14rem]" value={periodKey} onChange={e => setPeriodKey(e.target.value)}>
            {periods.map(p => <option key={p}>{p}</option>)}
          </select>
        )}
      </header>

      <section className="card">
        <div className="kpi-lbl mb-1">Summary</div>
        <p className="text-sm leading-relaxed">{summarySentence}</p>
      </section>

      <section className="card">
        <div className="kpi-lbl mb-2">Edge ranking — which conditions lift your win rate</div>
        <table className="w-full text-sm">
          <thead className="text-xs text-muted"><tr className="text-left">
            <th>Condition</th><th>With (N)</th><th>WinRate with</th><th>WinRate without</th><th>Lift</th>
          </tr></thead>
          <tbody>
            {edges.map(e => (
              <tr key={e.tag} className="border-t border-border">
                <td className="py-1.5">{e.tag}</td>
                <td className="font-mono">{e.withCount}</td>
                <td className="font-mono">{(e.withWinRate * 100).toFixed(0)}%</td>
                <td className="font-mono text-muted">{(e.withoutWinRate * 100).toFixed(0)}%</td>
                <td className={`font-mono ${e.lift > 0 ? 'text-accent' : 'text-danger'}`}>
                  {e.lift > 0 ? '+' : ''}{(e.lift * 100).toFixed(1)}%
                </td>
              </tr>
            ))}
            {!edges.length && <tr><td colSpan={5} className="text-muted py-3 text-center">Not enough trades yet.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        {breakdowns.map(b => (
          <div key={b.dimension} className="card">
            <div className="kpi-lbl mb-2">Winners broken down by {b.dimension}</div>
            {b.rows.map(r => (
              <div key={r.label} className="flex items-center gap-2 py-1">
                <div className="w-24 text-xs">{r.label}</div>
                <div className="flex-1 h-2 bg-[#1a1a1d] rounded">
                  <div className="h-2 bg-accent rounded" style={{ width: `${r.pct * 100}%` }} />
                </div>
                <div className="w-14 text-right font-mono text-xs">{(r.pct * 100).toFixed(0)}%</div>
                <div className="w-8 text-right font-mono text-xs text-muted">{r.count}</div>
              </div>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabaseClient } from '@/lib/supabase';
import { Trade } from '@/lib/types';
import { format } from 'date-fns';

export default function TradesList() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'WIN' | 'LOSS' | 'OPEN'>('ALL');

  useEffect(() => {
    supabaseClient().from('trades').select('*').order('traded_at', { ascending: false }).then(({ data }) => {
      setTrades(data ?? []);
      setLoading(false);
    });
  }, []);

  const shown = filter === 'ALL' ? trades : trades.filter(t => t.outcome === filter);

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Journal</h1>
        <Link href="/trades/new" className="btn btn-primary">+ New trade</Link>
      </header>

      <div className="flex gap-2">
        {(['ALL', 'WIN', 'LOSS', 'OPEN'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`tag ${filter === f ? 'bg-accent text-black border-accent' : ''}`}>{f}</button>
        ))}
      </div>

      {loading ? <div className="text-muted">Loading…</div> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted text-xs uppercase">
              <tr className="text-left">
                <th className="py-2 pr-3">Date</th>
                <th className="pr-3">Session</th>
                <th className="pr-3">Seq</th>
                <th className="pr-3">Dir</th>
                <th className="pr-3">Outcome</th>
                <th className="pr-3 text-right">R</th>
                <th className="pr-3">Tags</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(t => (
                <tr key={t.id} className="border-t border-border hover:bg-[#1a1a1d]">
                  <td className="py-2 pr-3">
                    <Link href={`/trades/${t.id}`} className="hover:text-accent">
                      {format(new Date(t.traded_at), 'MMM d, HH:mm')}
                    </Link>
                  </td>
                  <td className="pr-3 font-mono text-xs">{t.session}</td>
                  <td className="pr-3">{t.sequence_type}</td>
                  <td className="pr-3">{t.direction}</td>
                  <td className="pr-3">
                    <span className={`tag ${t.outcome === 'WIN' ? 'text-accent border-accent' : t.outcome === 'LOSS' ? 'text-danger border-danger' : ''}`}>
                      {t.outcome ?? '-'}
                    </span>
                  </td>
                  <td className="pr-3 text-right font-mono">{t.r_realized != null ? t.r_realized.toFixed(2) : '-'}</td>
                  <td className="pr-3 text-xs text-muted">
                    {[t.smt_divergence && 'SMT', t.killzone_hit && 'KZ', t.liquidity_swept && 'LQ'].filter(Boolean).join(' · ')}
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={7} className="py-8 text-center text-muted">No trades yet. <Link href="/trades/new" className="text-accent">Log your first.</Link></td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabaseClient } from '@/lib/supabase';
import { Trade } from '@/lib/types';
import { summarize } from '@/lib/stats';
import StatCard from '@/components/StatCard';
import EquityCurve from '@/components/EquityCurve';

type Tri = 'any' | 'yes' | 'no';
interface Filters {
  sequence: string[];
  session: string[];
  direction: string[];
  smt: Tri;
  killzone: Tri;
  liquidity: Tri;
  tf_4h_key_level: Tri;
  tf_4h_psp: Tri;
  tf_1h_psp: Tri;
  tf_30m_psp: Tri;
  tf_15m_psp: Tri;
  gap_continuation: Tri;
  fvg_present: Tri;
  displacement: Tri;
  new_hour_open: Tri;
  within_4h_open: Tri;
  minConf: number;
}

const INIT: Filters = {
  sequence: [], session: [], direction: [],
  smt: 'any', killzone: 'any', liquidity: 'any',
  tf_4h_key_level: 'any', tf_4h_psp: 'any',
  tf_1h_psp: 'any', tf_30m_psp: 'any', tf_15m_psp: 'any',
  gap_continuation: 'any', fvg_present: 'any', displacement: 'any',
  new_hour_open: 'any', within_4h_open: 'any',
  minConf: 1
};

export default function WhatIfPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState<Filters>(INIT);

  useEffect(() => {
    supabaseClient().from('trades').select('*').then(({ data }) => {
      setTrades(data ?? []);
      setLoading(false);
    });
  }, []);

  const triMatch = (tri: Tri, val: boolean) => tri === 'any' || (tri === 'yes' ? val : !val);

  const filtered = useMemo(() => trades.filter(t => {
    if (f.sequence.length && !f.sequence.includes(t.sequence_type)) return false;
    if (f.session.length && !f.session.includes(t.session)) return false;
    if (f.direction.length && !f.direction.includes(t.direction)) return false;
    if (!triMatch(f.smt, t.smt_divergence)) return false;
    if (!triMatch(f.killzone, t.killzone_hit)) return false;
    if (!triMatch(f.liquidity, t.liquidity_swept)) return false;
    if (!triMatch(f.tf_4h_key_level, !!t.tf_4h_key_level)) return false;
    if (!triMatch(f.tf_4h_psp, !!t.tf_4h_psp)) return false;
    if (!triMatch(f.tf_1h_psp, !!t.tf_1h_psp)) return false;
    if (!triMatch(f.tf_30m_psp, !!t.tf_30m_psp)) return false;
    if (!triMatch(f.tf_15m_psp, !!t.tf_15m_psp)) return false;
    if (!triMatch(f.gap_continuation, !!t.gap_continuation)) return false;
    if (!triMatch(f.fvg_present, !!t.fvg_present)) return false;
    if (!triMatch(f.displacement, !!t.displacement)) return false;
    if (!triMatch(f.new_hour_open, !!t.new_hour_open)) return false;
    if (!triMatch(f.within_4h_open, !!t.within_4h_open)) return false;
    if ((t.confidence ?? 0) < f.minConf) return false;
    return true;
  }), [trades, f]);

  const base = summarize(trades);
  const sub = summarize(filtered);
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

  if (loading) return <div className="text-muted">Loading…</div>;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold">What-If filter</h1>
        <p className="text-sm text-muted">Only count trades matching these rules — recomputes win rate and equity as if you&apos;d only taken these.</p>
      </header>

      <section className="card space-y-3">
        <ChipGroup label="Sequence" opts={['CONTINUATION','REVERSAL','ALIGNED']} value={f.sequence} onChange={v => setF({ ...f, sequence: v })} />
        <ChipGroup label="Session" opts={['NY_AM','NY_PM','LONDON','ASIA']} value={f.session} onChange={v => setF({ ...f, session: v })} />
        <ChipGroup label="Direction" opts={['LONG','SHORT']} value={f.direction} onChange={v => setF({ ...f, direction: v })} />
        <TriGroup label="SMT divergence" value={f.smt} onChange={v => setF({ ...f, smt: v })} />
        <TriGroup label="Killzone hit" value={f.killzone} onChange={v => setF({ ...f, killzone: v })} />
        <TriGroup label="Liquidity swept" value={f.liquidity} onChange={v => setF({ ...f, liquidity: v })} />
        <TriGroup label="4H inside key level" value={f.tf_4h_key_level} onChange={v => setF({ ...f, tf_4h_key_level: v })} />
        <TriGroup label="4H PSP" value={f.tf_4h_psp} onChange={v => setF({ ...f, tf_4h_psp: v })} />
        <TriGroup label="1H PSP" value={f.tf_1h_psp} onChange={v => setF({ ...f, tf_1h_psp: v })} />
        <TriGroup label="30m PSP" value={f.tf_30m_psp} onChange={v => setF({ ...f, tf_30m_psp: v })} />
        <TriGroup label="15m PSP" value={f.tf_15m_psp} onChange={v => setF({ ...f, tf_15m_psp: v })} />
        <TriGroup label="Gap continuation" value={f.gap_continuation} onChange={v => setF({ ...f, gap_continuation: v })} />
        <TriGroup label="FVG in play" value={f.fvg_present} onChange={v => setF({ ...f, fvg_present: v })} />
        <TriGroup label="Displacement" value={f.displacement} onChange={v => setF({ ...f, displacement: v })} />
        <TriGroup label="New Hour Open" value={f.new_hour_open} onChange={v => setF({ ...f, new_hour_open: v })} />
        <TriGroup label="Within 4H candle open" value={f.within_4h_open} onChange={v => setF({ ...f, within_4h_open: v })} />
        <div>
          <label className="label">Min confidence: {f.minConf}</label>
          <input type="range" min={1} max={5} value={f.minConf} onChange={e => setF({ ...f, minConf: Number(e.target.value) })} className="w-full" />
        </div>
        <button onClick={() => setF(INIT)} className="btn text-xs">Reset filters</button>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Trades matched" value={`${sub.total}`} hint={`of ${base.total} total`} />
        <StatCard label="Win rate" value={pct(sub.winRate)} hint={`baseline ${pct(base.winRate)}`} tone={sub.winRate > base.winRate ? 'pos' : 'neg'} />
        <StatCard label="Expectancy" value={sub.expectancy.toFixed(2)} hint={`baseline ${base.expectancy.toFixed(2)}R`} tone={sub.expectancy > base.expectancy ? 'pos' : 'neg'} />
        <StatCard label="Total R" value={sub.totalR.toFixed(2)} hint={`baseline ${base.totalR.toFixed(2)}R`} tone={sub.totalR > 0 ? 'pos' : 'neg'} />
      </section>

      <EquityCurve data={sub.equity} />
    </div>
  );
}

function ChipGroup({ label, opts, value, onChange }: { label: string; opts: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter(x => x !== o) : [...value, o]);
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-2">
        {opts.map(o => (
          <button key={o} type="button" onClick={() => toggle(o)}
            className={`tag ${value.includes(o) ? 'bg-accent text-black border-accent' : ''}`}>{o}</button>
        ))}
      </div>
    </div>
  );
}

function TriGroup({ label, value, onChange }: { label: string; value: Tri; onChange: (v: Tri) => void }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex gap-2">
        {(['any','yes','no'] as const).map(v => (
          <button key={v} type="button" onClick={() => onChange(v)}
            className={`tag ${value === v ? 'bg-accent text-black border-accent' : ''}`}>{v}</button>
        ))}
      </div>
    </div>
  );
}

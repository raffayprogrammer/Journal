'use client';
import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabaseClient } from '@/lib/supabase';
import { Trade } from '@/lib/types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function CalendarPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  });
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    supabaseClient().from('trades').select('*').then(({ data }) => {
      setTrades(data ?? []);
      setLoading(false);
    });
  }, []);

  const byDay = useMemo(() => {
    const map = new Map<string, Trade[]>();
    trades.forEach(t => {
      const key = t.traded_at.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    });
    return map;
  }, [trades]);

  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const firstDay = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  const startWeekday = firstDay.getUTCDay();
  const daysInMonth = lastDay.getUTCDate();

  const cells: { date: string | null; day: number | null }[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push({ date: null, day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ date, day: d });
  }
  while (cells.length % 7 !== 0) cells.push({ date: null, day: null });

  const monthLabel = firstDay.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const monthTrades = trades.filter(t => t.traded_at.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`));
  const monthR = monthTrades.reduce((s, t) => s + (Number(t.r_realized) || 0), 0);
  const monthWins = monthTrades.filter(t => t.outcome === 'WIN').length;
  const monthLosses = monthTrades.filter(t => t.outcome === 'LOSS').length;
  const monthWR = (monthWins + monthLosses) ? monthWins / (monthWins + monthLosses) : 0;

  const weeksByRow = (() => {
    const weeks: { r: number; days: number }[] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const slice = cells.slice(i, i + 7);
      let r = 0, days = 0;
      slice.forEach(c => {
        if (!c.date) return;
        const dayTrades = byDay.get(c.date) || [];
        if (!dayTrades.length) return;
        days++;
        dayTrades.forEach(t => { r += Number(t.r_realized) || 0; });
      });
      weeks.push({ r, days });
    }
    return weeks;
  })();

  const selectedTrades = selected ? byDay.get(selected) || [] : [];

  if (loading) return <div className="text-muted">Loading…</div>;

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-semibold">Calendar</h1>
        <div className="flex items-center gap-2">
          <button className="btn" onClick={() => setCursor(new Date(Date.UTC(year, month - 1, 1)))}><ChevronLeft size={14} /></button>
          <div className="font-mono text-sm w-40 text-center">{monthLabel}</div>
          <button className="btn" onClick={() => setCursor(new Date(Date.UTC(year, month + 1, 1)))}><ChevronRight size={14} /></button>
          <button className="btn text-xs" onClick={() => { const d = new Date(); setCursor(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))); }}>Today</button>
        </div>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPI label="Month total R" value={`${monthR >= 0 ? '+' : ''}${monthR.toFixed(2)}R`} tone={monthR > 0 ? 'pos' : monthR < 0 ? 'neg' : 'neu'} />
        <KPI label="Trades" value={String(monthTrades.length)} />
        <KPI label="Wins / Losses" value={`${monthWins} / ${monthLosses}`} />
        <KPI label="Win rate" value={`${(monthWR * 100).toFixed(0)}%`} tone={monthWR >= 0.5 ? 'pos' : 'neu'} />
      </section>

      <div className="flex gap-3">
        <div className="flex-1 card overflow-x-auto">
          <div className="grid grid-cols-8 gap-1 text-xs text-muted mb-1">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat','Week'].map(d => <div key={d} className="text-center py-1 font-mono">{d}</div>)}
          </div>
          <div className="grid grid-cols-8 gap-1">
            {cells.map((c, i) => {
              const col = i % 7;
              const row = Math.floor(i / 7);
              const cell = (() => {
                if (!c.date) return <div className="aspect-square rounded-md bg-transparent" />;
                const dayTrades = byDay.get(c.date) || [];
                const r = dayTrades.reduce((s, t) => s + (Number(t.r_realized) || 0), 0);
                const wins = dayTrades.filter(t => t.outcome === 'WIN').length;
                const losses = dayTrades.filter(t => t.outcome === 'LOSS').length;
                const bg = r > 0 ? 'bg-accent/15 border-accent/40'
                  : r < 0 ? 'bg-danger/15 border-danger/40'
                  : dayTrades.length ? 'bg-[#1a1a1d] border-border'
                  : 'bg-[#0f0f11] border-border';
                const txt = r > 0 ? 'text-accent' : r < 0 ? 'text-danger' : 'text-muted';
                const today = c.date === new Date().toISOString().slice(0, 10);
                return (
                  <button
                    onClick={() => setSelected(c.date)}
                    className={`aspect-square rounded-md border ${bg} p-1.5 text-left flex flex-col justify-between hover:ring-1 hover:ring-accent/60 ${today ? 'ring-1 ring-white/30' : ''}`}
                  >
                    <div className="text-[10px] font-mono text-muted">{c.day}</div>
                    {dayTrades.length > 0 && (
                      <div>
                        <div className={`text-sm font-mono font-semibold ${txt}`}>{r > 0 ? '+' : ''}{r.toFixed(1)}R</div>
                        <div className="text-[9px] text-muted">{wins}W · {losses}L</div>
                      </div>
                    )}
                  </button>
                );
              })();
              const isLastInRow = col === 6;
              return (
                <Fragment key={i}>
                  <div>{cell}</div>
                  {isLastInRow && (
                    <div className={`aspect-square rounded-md border p-1.5 flex flex-col items-center justify-center text-center ${weeksByRow[row].r > 0 ? 'border-accent/40 bg-accent/10' : weeksByRow[row].r < 0 ? 'border-danger/40 bg-danger/10' : 'border-border bg-[#0f0f11]'}`}>
                      <div className="text-[9px] text-muted">WK</div>
                      <div className={`text-xs font-mono font-semibold ${weeksByRow[row].r > 0 ? 'text-accent' : weeksByRow[row].r < 0 ? 'text-danger' : 'text-muted'}`}>
                        {weeksByRow[row].r >= 0 ? '+' : ''}{weeksByRow[row].r.toFixed(1)}R
                      </div>
                      <div className="text-[9px] text-muted">{weeksByRow[row].days}d</div>
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {selected && (
        <section className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="kpi-lbl">Trades on {selected}</div>
            <button onClick={() => setSelected(null)} className="text-xs text-muted hover:text-white">close</button>
          </div>
          {selectedTrades.length ? (
            <ul className="divide-y divide-border">
              {selectedTrades.map(t => (
                <li key={t.id} className="py-2 flex items-center justify-between text-sm">
                  <Link href={`/trades/${t.id}`} className="hover:text-accent">
                    {new Date(t.traded_at).toISOString().slice(11, 16)} · {t.session} · {t.sequence_type} · {t.direction}
                  </Link>
                  <span className={`font-mono ${t.outcome === 'WIN' ? 'text-accent' : t.outcome === 'LOSS' ? 'text-danger' : 'text-muted'}`}>
                    {t.outcome ?? '-'} {t.r_realized != null && `(${Number(t.r_realized) > 0 ? '+' : ''}${Number(t.r_realized).toFixed(2)}R)`}
                  </span>
                </li>
              ))}
            </ul>
          ) : <div className="text-muted text-sm">No trades on this day. <Link href="/trades/new" className="text-accent">Log one.</Link></div>}
        </section>
      )}
    </div>
  );
}

function KPI({ label, value, tone }: { label: string; value: string; tone?: 'pos' | 'neg' | 'neu' }) {
  const color = tone === 'pos' ? 'text-accent' : tone === 'neg' ? 'text-danger' : '';
  return <div className="card"><div className="kpi-lbl">{label}</div><div className={`kpi-val ${color}`}>{value}</div></div>;
}

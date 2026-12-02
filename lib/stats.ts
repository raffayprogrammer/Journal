import { Trade } from './types';

export interface Summary {
  total: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number;
  avgRwin: number;
  avgRloss: number;
  expectancy: number;
  totalR: number;
  maxDrawdownR: number;
  longestLoseStreak: number;
  equity: { i: number; r: number }[];
}

export function summarize(trades: Trade[]): Summary {
  const closed = trades.filter(t => t.outcome && t.outcome !== 'OPEN');
  const wins = closed.filter(t => t.outcome === 'WIN');
  const losses = closed.filter(t => t.outcome === 'LOSS');
  const be = closed.filter(t => t.outcome === 'BE');

  const r = (t: Trade) => Number(t.r_realized ?? 0);
  const avg = (arr: Trade[]) => arr.length ? arr.reduce((s, t) => s + r(t), 0) / arr.length : 0;

  const avgRwin = avg(wins);
  const avgRloss = Math.abs(avg(losses));
  const winRate = closed.length ? wins.length / closed.length : 0;
  const expectancy = winRate * avgRwin - (1 - winRate) * avgRloss;

  const sorted = [...closed].sort((a, b) => a.traded_at.localeCompare(b.traded_at));
  let running = 0;
  let peak = 0;
  let maxDD = 0;
  let streak = 0;
  let longestLose = 0;
  const equity: { i: number; r: number }[] = [{ i: 0, r: 0 }];

  sorted.forEach((t, idx) => {
    running += r(t);
    equity.push({ i: idx + 1, r: Number(running.toFixed(2)) });
    peak = Math.max(peak, running);
    maxDD = Math.max(maxDD, peak - running);
    if (t.outcome === 'LOSS') { streak++; longestLose = Math.max(longestLose, streak); }
    else streak = 0;
  });

  return {
    total: closed.length,
    wins: wins.length,
    losses: losses.length,
    breakeven: be.length,
    winRate,
    avgRwin,
    avgRloss,
    expectancy,
    totalR: Number(running.toFixed(2)),
    maxDrawdownR: Number(maxDD.toFixed(2)),
    longestLoseStreak: longestLose,
    equity
  };
}

export interface TagEdge {
  tag: string;
  withCount: number;
  withWinRate: number;
  withoutCount: number;
  withoutWinRate: number;
  lift: number;
}

export function edgeRanking(trades: Trade[]): TagEdge[] {
  const closed = trades.filter(t => t.outcome === 'WIN' || t.outcome === 'LOSS');
  const tags: { key: string; match: (t: Trade) => boolean }[] = [
    { key: '4H inside key level', match: t => !!t.tf_4h_key_level },
    { key: '4H PSP present', match: t => !!t.tf_4h_psp },
    { key: '1H PSP present', match: t => !!t.tf_1h_psp },
    { key: '30m PSP present', match: t => !!t.tf_30m_psp },
    { key: '15m PSP present', match: t => !!t.tf_15m_psp },
    { key: 'Gap continuation', match: t => !!t.gap_continuation },
    { key: 'FVG in play', match: t => !!t.fvg_present },
    { key: 'Displacement candle', match: t => !!t.displacement },
    { key: 'New Hour Open (NHO)', match: t => !!t.new_hour_open },
    { key: 'Within 4H candle open', match: t => !!t.within_4h_open },
    { key: 'SMT divergence present', match: t => t.smt_divergence },
    { key: 'Killzone hit', match: t => t.killzone_hit },
    { key: 'Liquidity swept before entry', match: t => t.liquidity_swept },
    { key: 'Sequence = Continuation', match: t => t.sequence_type === 'CONTINUATION' },
    { key: 'Sequence = Reversal', match: t => t.sequence_type === 'REVERSAL' },
    { key: 'Sequence = Aligned', match: t => t.sequence_type === 'ALIGNED' },
    { key: 'Session = NY AM', match: t => t.session === 'NY_AM' },
    { key: 'Session = NY PM', match: t => t.session === 'NY_PM' },
    { key: 'Session = London', match: t => t.session === 'LONDON' },
    { key: 'Direction = Long', match: t => t.direction === 'LONG' },
    { key: 'Direction = Short', match: t => t.direction === 'SHORT' },
    { key: 'Confidence >= 4', match: t => (t.confidence ?? 0) >= 4 },
    { key: 'Entry TF = 1m', match: t => t.entry_tf === '1m' },
    { key: 'Entry TF = 5m', match: t => t.entry_tf === '5m' },
    { key: 'Entry TF = 15m', match: t => t.entry_tf === '15m' }
  ];

  const base = closed.length ? closed.filter(t => t.outcome === 'WIN').length / closed.length : 0;

  return tags.map(({ key, match }) => {
    const withIt = closed.filter(match);
    const withoutIt = closed.filter(t => !match(t));
    const wr = (arr: Trade[]) => arr.length ? arr.filter(t => t.outcome === 'WIN').length / arr.length : 0;
    const withWinRate = wr(withIt);
    const withoutWinRate = wr(withoutIt);
    return {
      tag: key,
      withCount: withIt.length,
      withWinRate,
      withoutCount: withoutIt.length,
      withoutWinRate,
      lift: withWinRate - withoutWinRate
    };
  })
    .filter(e => e.withCount >= 2)
    .sort((a, b) => b.lift - a.lift);
}

export function groupBy<T>(items: T[], key: (t: T) => string): Record<string, T[]> {
  return items.reduce((acc, it) => {
    const k = key(it);
    (acc[k] ||= []).push(it);
    return acc;
  }, {} as Record<string, T[]>);
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function quarterKey(iso: string): string {
  const d = new Date(iso);
  const q = Math.floor(d.getUTCMonth() / 3) + 1;
  return `${d.getUTCFullYear()}-Q${q}`;
}

export interface WinnerBreakdown {
  dimension: string;
  rows: { label: string; count: number; pct: number }[];
}

export function winnerBreakdown(trades: Trade[]): WinnerBreakdown[] {
  const wins = trades.filter(t => t.outcome === 'WIN');
  if (!wins.length) return [];

  const dims: { dim: string; get: (t: Trade) => string }[] = [
    { dim: 'Sequence type', get: t => t.sequence_type },
    { dim: 'Session', get: t => t.session },
    { dim: 'Direction', get: t => t.direction },
    { dim: 'SMT divergence', get: t => t.smt_divergence ? 'Present' : 'Absent' },
    { dim: 'Killzone', get: t => t.killzone_hit ? 'Hit' : 'Missed' },
    { dim: 'Liquidity sweep', get: t => t.liquidity_swept ? 'Yes' : 'No' },
    { dim: 'Entry timeframe', get: t => t.entry_tf ?? 'n/a' },
    { dim: 'Confidence', get: t => String(t.confidence ?? 'n/a') },
    { dim: 'Day of week', get: t => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(t.traded_at).getUTCDay()] }
  ];

  return dims.map(({ dim, get }) => {
    const groups = groupBy(wins, get);
    const rows = Object.entries(groups)
      .map(([label, arr]) => ({ label, count: arr.length, pct: arr.length / wins.length }))
      .sort((a, b) => b.count - a.count);
    return { dimension: dim, rows };
  });
}

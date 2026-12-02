'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseClient } from '@/lib/supabase';
import ImageSlot from '@/components/ImageSlot';
import { IMAGE_SLOTS, ImageSlot as Slot } from '@/lib/types';

const SEQUENCES = ['CONTINUATION', 'REVERSAL', 'ALIGNED'];
const SESSIONS = ['NY_AM', 'NY_PM', 'LONDON', 'ASIA'];
const DIRECTIONS = ['LONG', 'SHORT'];
const BIAS = ['BULL', 'BEAR'];
const ENTRY_TF = ['15m', '5m', '1m'];
const EXITS = ['TP', 'SL', 'BE', 'MANUAL', 'TIME'];
const LIQ = ['EQH', 'EQL', 'PDH', 'PDL', 'SESSION_H', 'SESSION_L'];
const OUTCOMES = ['WIN', 'LOSS', 'BE', 'OPEN'];
const R_PLANNED_OPTS = ['1', '1.5', '2', '2.5', '3', '4', '5', '6', '8', '10'];
const R_REALIZED_OPTS = ['-1', '-0.75', '-0.5', '-0.25', '0', '0.25', '0.5', '0.75', '1', '1.5', '2', '2.5', '3', '4', '5', '6', '8', '10'];

export default function NewTrade() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [images, setImages] = useState<Record<Slot, File | null>>({ '4H': null, '1H': null, '30m': null, '15m': null, 'ENTRY': null, 'RESULT': null, 'EXTRA': null });

  const [form, setForm] = useState<any>({
    traded_at: new Date().toISOString().slice(0, 16),
    session: 'NY_AM',
    instrument: 'NAS100',
    sequence_type: 'CONTINUATION',
    direction: 'LONG',
    bias_4h: 'BULL',
    entry_tf: '5m',
    entry_price: '',
    stop_price: '',
    target_price: '',
    exit_price: '',
    exit_reason: 'TP',
    smt_divergence: false,
    smt_pair: 'NQ-ES',
    killzone_hit: true,
    liquidity_swept: false,
    liquidity_type: 'PDH',
    r_planned: '',
    r_realized: '',
    outcome: 'OPEN',
    confidence: 3,
    notes: '',
    tf_4h_key_level: false,
    tf_4h_psp: false,
    tf_1h_psp: false,
    tf_30m_psp: false,
    tf_15m_psp: false,
    gap_continuation: false,
    fvg_present: false,
    displacement: false,
    new_hour_open: false,
    within_4h_open: false
  });

  function set<K extends string>(k: K, v: any) { setForm((f: any) => ({ ...f, [k]: v })); }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setErr('');
    const sb = supabaseClient();

    const payload = {
      ...form,
      traded_at: new Date(form.traded_at).toISOString(),
      entry_price: numOrNull(form.entry_price),
      stop_price: numOrNull(form.stop_price),
      target_price: numOrNull(form.target_price),
      exit_price: numOrNull(form.exit_price),
      r_planned: numOrNull(form.r_planned) ?? autoRplanned(form),
      r_realized: numOrNull(form.r_realized) ?? autoRrealized(form),
      confidence: Number(form.confidence)
    };

    const { data: trade, error } = await sb.from('trades').insert(payload).select().single();
    if (error) { setErr(error.message); setSaving(false); return; }

    for (const slot of [...IMAGE_SLOTS, 'EXTRA'] as Slot[]) {
      const file = images[slot];
      if (!file) continue;
      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const path = `trades/${trade.id}/${slot}.${ext}`;
      const up = await sb.storage.from('charts').upload(path, file, { upsert: true, contentType: file.type });
      if (up.error) { setErr(up.error.message); setSaving(false); return; }
      await sb.from('trade_images').insert({ trade_id: trade.id, slot, storage_path: path });
    }

    router.push(`/trades/${trade.id}`);
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Log a GXT trade</h1>
        <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save trade'}</button>
      </header>

      <section className="card space-y-3">
        <h2 className="font-semibold">Chart screenshots</h2>
        <p className="text-xs text-muted">Click, drag an image, or paste from clipboard (Ctrl+V).</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {IMAGE_SLOTS.map(s => (
            <ImageSlot key={s} label={s} value={images[s]} preview={null} onChange={f => setImages(x => ({ ...x, [s]: f }))} />
          ))}
          <ImageSlot label="EXTRA" value={images['EXTRA']} preview={null} onChange={f => setImages(x => ({ ...x, 'EXTRA': f }))} />
        </div>
      </section>

      <section className="card grid grid-cols-2 md:grid-cols-4 gap-3">
        <Field label="When">
          <input className="input" type="datetime-local" value={form.traded_at} onChange={e => set('traded_at', e.target.value)} />
        </Field>
        <Field label="Instrument">
          <input className="input" value={form.instrument} onChange={e => set('instrument', e.target.value)} />
        </Field>
        <Field label="Session"><Select value={form.session} opts={SESSIONS} onChange={v => set('session', v)} /></Field>
        <Field label="Sequence"><Select value={form.sequence_type} opts={SEQUENCES} onChange={v => set('sequence_type', v)} /></Field>
        <Field label="Direction"><Select value={form.direction} opts={DIRECTIONS} onChange={v => set('direction', v)} /></Field>
        <Field label="4H bias"><Select value={form.bias_4h} opts={BIAS} onChange={v => set('bias_4h', v)} /></Field>
        <Field label="Entry TF"><Select value={form.entry_tf} opts={ENTRY_TF} onChange={v => set('entry_tf', v)} /></Field>
        <Field label="Confidence 1–5">
          <input className="input" type="number" min={1} max={5} value={form.confidence} onChange={e => set('confidence', e.target.value)} />
        </Field>
      </section>

      <section className="card grid grid-cols-2 md:grid-cols-4 gap-3">
        <Field label="Entry"><input className="input" type="number" step="0.01" value={form.entry_price} onChange={e => set('entry_price', e.target.value)} /></Field>
        <Field label="Stop"><input className="input" type="number" step="0.01" value={form.stop_price} onChange={e => set('stop_price', e.target.value)} /></Field>
        <Field label="Target"><input className="input" type="number" step="0.01" value={form.target_price} onChange={e => set('target_price', e.target.value)} /></Field>
        <Field label="Exit"><input className="input" type="number" step="0.01" value={form.exit_price} onChange={e => set('exit_price', e.target.value)} /></Field>
        <Field label="R:R planned">
          <select className="input" value={form.r_planned} onChange={e => set('r_planned', e.target.value)}>
            <option value="">— pick —</option>
            {R_PLANNED_OPTS.map(o => <option key={o} value={o}>{o}R</option>)}
          </select>
        </Field>
        <Field label="R:R realized">
          <select className="input" value={form.r_realized} onChange={e => set('r_realized', e.target.value)}>
            <option value="">— pick —</option>
            {R_REALIZED_OPTS.map(o => <option key={o} value={o}>{Number(o) > 0 ? '+' : ''}{o}R</option>)}
          </select>
        </Field>
        <Field label="Exit reason"><Select value={form.exit_reason} opts={EXITS} onChange={v => set('exit_reason', v)} /></Field>
        <Field label="Outcome"><Select value={form.outcome} opts={OUTCOMES} onChange={v => set('outcome', v)} /></Field>
      </section>

      <section className="card grid grid-cols-2 md:grid-cols-4 gap-3">
        <Field label="SMT divergence">
          <Toggle checked={form.smt_divergence} onChange={v => set('smt_divergence', v)} />
        </Field>
        <Field label="SMT pair">
          <input className="input" value={form.smt_pair} onChange={e => set('smt_pair', e.target.value)} placeholder="NQ-ES" />
        </Field>
        <Field label="Killzone hit">
          <Toggle checked={form.killzone_hit} onChange={v => set('killzone_hit', v)} />
        </Field>
        <Field label="Liquidity swept">
          <Toggle checked={form.liquidity_swept} onChange={v => set('liquidity_swept', v)} />
        </Field>
        <Field label="Liquidity type"><Select value={form.liquidity_type} opts={LIQ} onChange={v => set('liquidity_type', v)} /></Field>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">GXT confluences — what was present?</h2>
        <p className="text-xs text-muted">Tap every condition you saw. These drive the Insights edge ranking.</p>

        <div>
          <div className="label">4H context</div>
          <div className="flex flex-wrap gap-2">
            <Chip label="Inside key level" on={form.tf_4h_key_level} onClick={() => set('tf_4h_key_level', !form.tf_4h_key_level)} />
            <Chip label="4H PSP" on={form.tf_4h_psp} onClick={() => set('tf_4h_psp', !form.tf_4h_psp)} />
          </div>
        </div>

        <div>
          <div className="label">Lower TF PSPs</div>
          <div className="flex flex-wrap gap-2">
            <Chip label="1H PSP" on={form.tf_1h_psp} onClick={() => set('tf_1h_psp', !form.tf_1h_psp)} />
            <Chip label="30m PSP" on={form.tf_30m_psp} onClick={() => set('tf_30m_psp', !form.tf_30m_psp)} />
            <Chip label="15m PSP" on={form.tf_15m_psp} onClick={() => set('tf_15m_psp', !form.tf_15m_psp)} />
          </div>
        </div>

        <div>
          <div className="label">Setup type</div>
          <div className="flex flex-wrap gap-2">
            <Chip label="Gap continuation" on={form.gap_continuation} onClick={() => set('gap_continuation', !form.gap_continuation)} />
            <Chip label="FVG in play" on={form.fvg_present} onClick={() => set('fvg_present', !form.fvg_present)} />
            <Chip label="Displacement" on={form.displacement} onClick={() => set('displacement', !form.displacement)} />
          </div>
        </div>

        <div>
          <div className="label">Timing</div>
          <div className="flex flex-wrap gap-2">
            <Chip label="New Hour Open (NHO)" on={form.new_hour_open} onClick={() => set('new_hour_open', !form.new_hour_open)} />
            <Chip label="Within 4H candle open" on={form.within_4h_open} onClick={() => set('within_4h_open', !form.within_4h_open)} />
          </div>
        </div>
      </section>

      <section className="card space-y-2">
        <label className="label">Notes (markdown)</label>
        <textarea rows={6} className="input font-mono" value={form.notes} onChange={e => set('notes', e.target.value)}
          placeholder="Why I took it, what I saw, mistakes, feelings…" />
      </section>

      {err && <div className="card border-danger text-danger text-sm">{err}</div>}
      <div className="flex justify-end">
        <button disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save trade'}</button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="label">{label}</label>{children}</div>;
}
function Select({ value, opts, onChange }: { value: string; opts: string[]; onChange: (v: string) => void }) {
  return (
    <select className="input" value={value} onChange={e => onChange(e.target.value)}>
      {opts.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!checked)}
      className={`rounded-lg px-3 py-2 text-sm border ${checked ? 'bg-accent text-black border-accent' : 'bg-panel border-border text-muted'}`}>
      {checked ? 'Yes' : 'No'}
    </button>
  );
}
function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={`tag ${on ? 'bg-accent text-black border-accent' : ''}`}>
      {on ? '✓ ' : ''}{label}
    </button>
  );
}

function numOrNull(v: any): number | null {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function autoRplanned(f: any): number | null {
  const e = numOrNull(f.entry_price), s = numOrNull(f.stop_price), t = numOrNull(f.target_price);
  if (e == null || s == null || t == null || e === s) return null;
  return Number((Math.abs(t - e) / Math.abs(e - s)).toFixed(2));
}
function autoRrealized(f: any): number | null {
  const e = numOrNull(f.entry_price), s = numOrNull(f.stop_price), x = numOrNull(f.exit_price);
  if (e == null || s == null || x == null || e === s) return null;
  const risk = Math.abs(e - s);
  const dir = f.direction === 'LONG' ? 1 : -1;
  return Number((((x - e) * dir) / risk).toFixed(2));
}

'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseClient } from '@/lib/supabase';
import { Trade, TradeImage, IMAGE_SLOTS } from '@/lib/types';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { Trash2 } from 'lucide-react';

export default function TradeDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [trade, setTrade] = useState<Trade | null>(null);
  const [images, setImages] = useState<(TradeImage & { url: string })[]>([]);
  const [zoom, setZoom] = useState<string | null>(null);

  useEffect(() => {
    const sb = supabaseClient();
    (async () => {
      const [{ data: t }, { data: imgs }] = await Promise.all([
        sb.from('trades').select('*').eq('id', id).single(),
        sb.from('trade_images').select('*').eq('trade_id', id)
      ]);
      setTrade(t);
      if (imgs) {
        const signed = await Promise.all(imgs.map(async (i: TradeImage) => {
          const { data } = await sb.storage.from('charts').createSignedUrl(i.storage_path, 3600);
          return { ...i, url: data?.signedUrl ?? '' };
        }));
        setImages(signed);
      }
    })();
  }, [id]);

  async function remove() {
    if (!confirm('Delete this trade and its images?')) return;
    const sb = supabaseClient();
    await sb.storage.from('charts').remove(images.map(i => i.storage_path));
    await sb.from('trades').delete().eq('id', id);
    router.push('/trades');
  }

  if (!trade) return <div className="text-muted">Loading…</div>;

  const bySlot = Object.fromEntries(images.map(i => [i.slot, i]));

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{trade.instrument} · {trade.sequence_type} · {trade.direction}</h1>
          <p className="text-sm text-muted">{format(new Date(trade.traded_at), 'EEE, MMM d yyyy · HH:mm')} · {trade.session}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/trades" className="btn">Back</Link>
          <button onClick={remove} className="btn btn-danger"><Trash2 size={14} /> Delete</button>
        </div>
      </header>

      <section className="card grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <KV k="Outcome" v={<span className={trade.outcome === 'WIN' ? 'text-accent' : trade.outcome === 'LOSS' ? 'text-danger' : ''}>{trade.outcome}</span>} />
        <KV k="R realized" v={trade.r_realized?.toFixed(2) ?? '-'} />
        <KV k="R planned" v={trade.r_planned?.toFixed(2) ?? '-'} />
        <KV k="Confidence" v={`${trade.confidence ?? '-'} / 5`} />
        <KV k="Entry" v={trade.entry_price ?? '-'} />
        <KV k="Stop" v={trade.stop_price ?? '-'} />
        <KV k="Target" v={trade.target_price ?? '-'} />
        <KV k="Exit" v={`${trade.exit_price ?? '-'} (${trade.exit_reason ?? '-'})`} />
        <KV k="4H bias" v={trade.bias_4h ?? '-'} />
        <KV k="Entry TF" v={trade.entry_tf ?? '-'} />
        <KV k="SMT" v={trade.smt_divergence ? `Yes (${trade.smt_pair})` : 'No'} />
        <KV k="Killzone" v={trade.killzone_hit ? 'Yes' : 'No'} />
        <KV k="Liquidity swept" v={trade.liquidity_swept ? `Yes (${trade.liquidity_type})` : 'No'} />
      </section>

      <section className="card">
        <div className="kpi-lbl mb-2">GXT confluences</div>
        <div className="flex flex-wrap gap-2">
          {[
            ['4H key level', trade.tf_4h_key_level],
            ['4H PSP', trade.tf_4h_psp],
            ['1H PSP', trade.tf_1h_psp],
            ['30m PSP', trade.tf_30m_psp],
            ['15m PSP', trade.tf_15m_psp],
            ['Gap continuation', trade.gap_continuation],
            ['FVG', trade.fvg_present],
            ['Displacement', trade.displacement],
            ['New Hour Open', trade.new_hour_open],
            ['Within 4H open', trade.within_4h_open]
          ].map(([label, on]) => (
            <span key={label as string} className={`tag ${on ? 'bg-accent text-black border-accent' : 'text-muted'}`}>
              {on ? '✓ ' : '—  '}{label as string}
            </span>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Chart stack</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {IMAGE_SLOTS.map(s => {
            const img = bySlot[s];
            return (
              <div key={s} className="relative aspect-video rounded-xl border border-border bg-[#0f0f11] overflow-hidden">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img.url} alt={s} className="w-full h-full object-cover cursor-zoom-in" onClick={() => setZoom(img.url)} />
                ) : (
                  <div className="w-full h-full grid place-items-center text-muted text-xs">no {s}</div>
                )}
                <div className="absolute top-2 left-2 text-[10px] font-mono bg-black/60 px-2 py-0.5 rounded">{s}</div>
              </div>
            );
          })}
        </div>
      </section>

      {trade.notes && (
        <section className="card prose prose-invert max-w-none">
          <h2 className="font-semibold text-base">Notes</h2>
          <ReactMarkdown>{trade.notes}</ReactMarkdown>
        </section>
      )}

      {zoom && (
        <div onClick={() => setZoom(null)} className="fixed inset-0 bg-black/90 z-50 grid place-items-center p-4 cursor-zoom-out">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="zoom" className="max-w-full max-h-full" />
        </div>
      )}
    </div>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return <div><div className="text-xs uppercase text-muted">{k}</div><div className="font-mono">{v}</div></div>;
}

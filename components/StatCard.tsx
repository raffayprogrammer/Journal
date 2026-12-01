export default function StatCard({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'pos' | 'neg' | 'neu' }) {
  const color = tone === 'pos' ? 'text-accent' : tone === 'neg' ? 'text-danger' : '';
  return (
    <div className="card">
      <div className="kpi-lbl">{label}</div>
      <div className={`kpi-val ${color}`}>{value}</div>
      {hint && <div className="text-xs text-muted mt-1">{hint}</div>}
    </div>
  );
}

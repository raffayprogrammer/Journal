'use client';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';

export default function EquityCurve({ data }: { data: { i: number; r: number }[] }) {
  return (
    <div className="card">
      <div className="kpi-lbl mb-2">Equity curve (R)</div>
      <div className="h-64">
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid stroke="#242428" strokeDasharray="3 3" />
            <XAxis dataKey="i" stroke="#8a8a94" fontSize={11} />
            <YAxis stroke="#8a8a94" fontSize={11} />
            <ReferenceLine y={0} stroke="#444" />
            <Tooltip contentStyle={{ background: '#121214', border: '1px solid #242428', borderRadius: 8 }} />
            <Line type="monotone" dataKey="r" stroke="#22c55e" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

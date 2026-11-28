import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

export default function VideoTimelineChart({ trajectory = [] }) {
  if (!trajectory || !trajectory.length) return null

  const data = trajectory.map((d) => ({
    label: d.label || `${d.time_sec}s`,
    time_sec: d.time_sec,
    score: Math.round((d.score || 0) * 100),
  }))

  return (
    <div className="w-full h-52">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="deepfakeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.6} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
          <ReferenceLine y={65} stroke="rgba(244,63,94,0.4)" strokeDasharray="3 3" label={{ value: 'Deepfake Threshold', fill: '#f43f5e', fontSize: 10, position: 'insideTopRight' }} />
          <ReferenceLine y={35} stroke="rgba(16,185,129,0.4)" strokeDasharray="3 3" />
          <Tooltip
            contentStyle={{
              background: 'rgba(15,23,42,0.95)',
              border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: '12px',
              fontSize: '12px',
            }}
            formatter={(val) => [`${val}% Deepfake Probability`, 'Confidence']}
            labelFormatter={(l) => `Timestamp ${l}`}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#f43f5e"
            strokeWidth={2.5}
            fill="url(#deepfakeGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

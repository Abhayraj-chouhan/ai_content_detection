import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

export default function ScoreChart({ trajectory = [] }) {
  if (!trajectory.length) return null

  const data = trajectory.map((d, i) => ({
    idx: i + 1,
    score: Math.round((d.score || 0) * 100),
  }))

  return (
    <div className="w-full h-48">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="idx" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
          <ReferenceLine y={65} stroke="rgba(244,63,94,0.3)" strokeDasharray="4 4" />
          <ReferenceLine y={35} stroke="rgba(16,185,129,0.3)" strokeDasharray="4 4" />
          <Tooltip
            contentStyle={{
              background: 'rgba(15,23,42,0.9)',
              border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: '12px',
              fontSize: '12px',
            }}
            formatter={(val) => [`${val}%`, 'AI Score']}
            labelFormatter={(l) => `Sentence ${l}`}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#8b5cf6"
            strokeWidth={2}
            fill="url(#scoreGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}


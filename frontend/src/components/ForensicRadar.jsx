import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts'

const LABELS = {
  pattern_uniformity: 'Pattern Uniformity',
  high_freq_noise: 'HF Noise',
  geometric_consistency: 'Geometric',
  chromatic_consistency: 'Chromatic',
  metadata_authenticity: 'Metadata',
  texture_smoothness: 'Smoothness',
}

export default function ForensicRadar({ radar = {} }) {
  const data = Object.entries(radar).map(([key, val]) => ({
    metric: LABELS[key] || key,
    value: Math.round((val || 0) * 100),
    fullMark: 100,
  }))

  if (!data.length) return null

  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="rgba(99,102,241,0.15)" />
          <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 10 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="Forensics"
            dataKey="value"
            stroke="#8b5cf6"
            fill="rgba(139,92,246,0.25)"
            strokeWidth={2}
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(15,23,42,0.9)',
              border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}


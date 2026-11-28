import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

export default function RadialGauge({ value = 0, size = 160, label = 'AI Probability' }) {
  const [animVal, setAnimVal] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setAnimVal(value), 100)
    return () => clearTimeout(t)
  }, [value])

  const pct = Math.round(animVal * 100)
  const r = (size - 20) / 2
  const circumference = 2 * Math.PI * r
  const offset = circumference - animVal * circumference

  // Color gradient based on value
  const color = pct >= 65 ? '#f43f5e' : pct >= 35 ? '#f59e0b' : '#10b981'
  const colorGlow =
    pct >= 65 ? 'rgba(244,63,94,0.3)' : pct >= 35 ? 'rgba(245,158,11,0.3)' : 'rgba(16,185,129,0.3)'
  const verdict = pct >= 65 ? 'AI Detected' : pct >= 35 ? 'Uncertain' : 'Human'

  return (
    <div className="flex flex-col items-center gap-2.5 shrink-0">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {/* Background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(99,102,241,0.12)"
            strokeWidth="8"
          />
          {/* Animated arc */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 8px ${colorGlow})` }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-3xl sm:text-4xl font-bold tabular-nums font-mono"
            style={{ color }}
            key={pct}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            {pct}%
          </motion.span>
          <span className="text-[10px] sm:text-xs text-gray-400 mt-0.5">{label}</span>
        </div>
      </div>
      <span
        className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
        style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}
      >
        {verdict}
      </span>
    </div>
  )
}

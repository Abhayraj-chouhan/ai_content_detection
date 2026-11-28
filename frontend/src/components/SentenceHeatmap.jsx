import { motion } from 'framer-motion'
import { useState } from 'react'

export default function SentenceHeatmap({ segments = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  if (!segments.length) return null

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Sentence Heatmap</h3>
      <div className="relative leading-7 text-sm">
        {segments.map((seg, i) => {
          const p = seg.ai_probability
          const bg = p >= 0.65
            ? 'rgba(244,63,94,0.18)'
            : p >= 0.35
              ? 'rgba(245,158,11,0.15)'
              : 'rgba(16,185,129,0.12)'
          const border = p >= 0.65
            ? 'border-rose-500/40'
            : p >= 0.35
              ? 'border-amber-500/30'
              : 'border-emerald-500/30'

          return (
            <span
              key={i}
              className="relative cursor-pointer transition-all duration-200 rounded px-0.5 mx-0.5"
              style={{ background: bg }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {seg.text}{' '}

              {/* Tooltip */}
              {hoveredIdx === i && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-72 glass rounded-xl p-3 border ${border} text-xs space-y-1.5`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">AI Likelihood</span>
                    <span className="font-bold tabular-nums" style={{
                      color: p >= 0.65 ? '#f43f5e' : p >= 0.35 ? '#f59e0b' : '#10b981'
                    }}>
                      {(p * 100).toFixed(0)}%
                    </span>
                  </div>
                  {seg.detected_phrases?.length > 0 && (
                    <div>
                      <span className="text-gray-500">AI Phrases: </span>
                      <span className="text-rose-300">{seg.detected_phrases.join(', ')}</span>
                    </div>
                  )}
                  <p className="text-gray-400">{seg.explanation}</p>
                  <div className="w-full h-1.5 rounded-full bg-gray-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${p * 100}%`,
                        background: p >= 0.65 ? '#f43f5e' : p >= 0.35 ? '#f59e0b' : '#10b981'
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </span>
          )
        })}
      </div>
    </div>
  )
}


export default function ProbabilityBar({ value, label = 'AI Probability' }) {
  const pct = Math.round((value ?? 0) * 100)
  const color =
    pct >= 65 ? 'bg-red-500' : pct >= 35 ? 'bg-amber-500' : 'bg-emerald-500'

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">{label}</span>
        <span className="font-mono font-semibold">{pct}%</span>
      </div>
      <div className="h-3 w-full rounded-full bg-gray-800 overflow-hidden">
        <div
          className={`prob-bar-fill h-full rounded-full ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

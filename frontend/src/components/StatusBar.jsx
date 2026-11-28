import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react'

const badge = (ok, label) =>
  ok ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-700">
      <CheckCircle size={12} /> {label}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-red-900/60 text-red-300 border border-red-700">
      <XCircle size={12} /> {label}
    </span>
  )

export default function StatusBar({ health, error }) {
  if (error)
    return (
      <div className="flex items-center gap-2 text-xs text-amber-400">
        <AlertTriangle size={14} /> Backend unreachable
      </div>
    )
  if (!health) return <div className="text-xs text-gray-500">Connecting…</div>

  return (
    <div className="flex flex-wrap items-center gap-3">
      {badge(health.image_model_loaded, 'Image Model')}
      {badge(health.text_model_loaded, 'Text Model')}
      {health.image_input_shape && (
        <span className="text-[10px] text-gray-500">img&nbsp;shape {health.image_input_shape.join('×')}</span>
      )}
    </div>
  )
}

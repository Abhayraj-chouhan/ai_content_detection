import { ShieldCheck, ShieldAlert, ShieldQuestion } from 'lucide-react'

const cfg = {
  'Likely AI-Generated':   { Icon: ShieldAlert,    bg: 'bg-red-900/40',    border: 'border-red-700',    text: 'text-red-300' },
  'Mixed / Uncertain':     { Icon: ShieldQuestion,  bg: 'bg-amber-900/40',  border: 'border-amber-700',  text: 'text-amber-300' },
  'Likely Authentic / Camera': { Icon: ShieldCheck, bg: 'bg-emerald-900/40', border: 'border-emerald-700', text: 'text-emerald-300' },
  'Likely Human-Written':  { Icon: ShieldCheck,     bg: 'bg-emerald-900/40', border: 'border-emerald-700', text: 'text-emerald-300' },
}

export default function VerdictBadge({ verdict, confidence }) {
  const c = cfg[verdict] || cfg['Mixed / Uncertain']
  const { Icon } = c
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border ${c.bg} ${c.border}`}>
      <Icon size={18} className={c.text} />
      <span className={`font-semibold text-sm ${c.text}`}>{verdict}</span>
      {confidence && <span className="text-xs text-gray-400">({confidence})</span>}
    </div>
  )
}

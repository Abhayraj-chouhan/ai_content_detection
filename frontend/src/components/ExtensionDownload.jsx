import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Download,
  Shield,
  Puzzle,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  MousePointerClick,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sliders,
  HelpCircle
} from 'lucide-react'

const FEATURES = [
  { icon: MousePointerClick, title: 'Text, Image & Video Scan', desc: 'Right-click any text, image, or video stream on any website' },
  { icon: Sparkles, title: 'Instant Deepfake AI', desc: 'Runs real-time temporal frame & artifact inspection' },
  { icon: Shield, title: 'Local & Private', desc: 'Directly connects to your backend API' },
]

export default function ExtensionDownload() {
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [completedSteps, setCompletedSteps] = useState([false, false, false])
  const [showDemo, setShowDemo] = useState(false)
  const [downloadCount, setDownloadCount] = useState(142)
  const [hasDownloaded, setHasDownloaded] = useState(false)

  const steps = [
    {
      num: 1,
      title: 'Extract the Archive',
      detail: 'Unzip the downloaded `sentinel-ai-extension.zip` into a local folder.',
    },
    {
      num: 2,
      title: 'Open Extension Manager',
      detail: 'Visit chrome://extensions/ in Chrome/Brave/Edge and enable "Developer mode" in the top-right corner.',
      actionable: true,
    },
    {
      num: 3,
      title: 'Load Unpacked',
      detail: 'Click "Load unpacked" and select the unzipped extension directory.',
    },
  ]

  const toggleStep = (idx) => {
    const updated = [...completedSteps]
    updated[idx] = !updated[idx]
    setCompletedSteps(updated)
  }

  const copyChromeUrl = () => {
    navigator.clipboard.writeText('chrome://extensions')
    setCopiedUrl(true)
    setTimeout(() => setCopiedUrl(false), 2500)
  }

  const handleDownload = () => {
    setDownloadCount((prev) => prev + 1)
    setHasDownloaded(true)
    setTimeout(() => {
      setCompletedSteps((prev) => [true, prev[1], prev[2]])
    }, 1500)
  }

  const allDone = completedSteps.every(Boolean)

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="glass rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 mt-6 sm:mt-8 border border-indigo-500/20 relative overflow-hidden shadow-2xl"
    >
      {/* Background ambient glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
            <Puzzle size={24} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                Sentinel AI Browser Extension
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                Manifest V3 • v2.0
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Ready
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1 max-w-xl">
              Inspect suspicious articles, social media claims, AI portraits, and video deepfakes directly in your browser with a simple right-click or 1-click video hover badge.
            </p>
          </div>
        </div>

        {/* CTA Download Button */}
        <div className="flex flex-col items-start md:items-end gap-1.5">
          <a
            href="/sentinel-ai-extension.zip"
            download="sentinel-ai-extension.zip"
            onClick={handleDownload}
            className="group relative inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl text-sm font-semibold
                       bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 bg-[length:200%_auto] hover:bg-right
                       text-white shadow-xl shadow-indigo-600/25 transition-all duration-300
                       hover:shadow-indigo-600/40 hover:scale-[1.03] active:scale-95"
          >
            <Download size={17} className="transition-transform group-hover:-translate-y-0.5 group-hover:animate-bounce" />
            <span>Download Chrome Extension</span>
            <span className="text-[11px] opacity-75 font-normal ml-0.5 px-1.5 py-0.5 rounded-md bg-black/20">
              ZIP • 85 KB
            </span>
          </a>
          <span className="text-[11px] text-gray-500">
            {downloadCount} downloads • Works on Chrome, Brave, Edge & Opera
          </span>
        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        {FEATURES.map((feat, i) => {
          const Icon = feat.icon
          return (
            <div
              key={i}
              className="glass-subtle rounded-xl p-3.5 flex items-start gap-3 border border-indigo-500/10 hover:border-indigo-500/30 transition-all hover:bg-indigo-950/20"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0 text-indigo-400">
                <Icon size={16} />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-gray-200">{feat.title}</h4>
                <p className="text-[11px] text-gray-400 mt-0.5">{feat.desc}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Interactive Step-by-Step Installation Checklist */}
      <div className="bg-slate-900/60 rounded-2xl p-5 border border-gray-800/80">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-indigo-400" />
              Interactive Setup Checklist
            </h3>
            <span className="text-[11px] text-gray-500">
              ({completedSteps.filter(Boolean).length} / 3 completed)
            </span>
          </div>

          <button
            onClick={() => setShowDemo(!showDemo)}
            className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
          >
            {showDemo ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showDemo ? 'Hide Context Menu Preview' : 'Preview How It Works'}
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden mb-4">
          <motion.div
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400"
            initial={{ width: 0 }}
            animate={{ width: `${(completedSteps.filter(Boolean).length / 3) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {steps.map((st, i) => {
            const isDone = completedSteps[i]
            return (
              <div
                key={st.num}
                onClick={() => toggleStep(i)}
                className={`cursor-pointer rounded-xl p-3.5 transition-all border ${
                  isDone
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200 shadow-sm'
                    : 'glass-subtle border-gray-800 hover:border-indigo-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isDone
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                    }`}
                  >
                    {isDone ? <Check size={13} strokeWidth={3} /> : st.num}
                  </span>
                  <span className="text-[10px] text-gray-500">
                    {isDone ? 'Mark as incomplete' : 'Click to check'}
                  </span>
                </div>

                <h4 className="text-xs font-semibold text-gray-200 mb-1">{st.title}</h4>
                <p className="text-[11px] text-gray-400 leading-relaxed">{st.detail}</p>

                {st.actionable && (
                  <div className="mt-3 pt-2 border-t border-gray-800/60 flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        copyChromeUrl()
                      }}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-medium bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 border border-indigo-500/30 flex items-center gap-1.5 transition-all"
                    >
                      {copiedUrl ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                      {copiedUrl ? 'Copied chrome://extensions!' : 'Copy Extension URL'}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* All done celebratory banner */}
        <AnimatePresence>
          {allDone && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-400" />
                <span>
                  <strong>Setup Complete!</strong> Sentinel AI is active. Right-click any text or image on any website to scan.
                </span>
              </div>
              <span className="text-lg">🎉</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Interactive Mock Preview of Extension */}
      <AnimatePresence>
        {showDemo && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-4 border-t border-gray-800/80"
          >
            <h4 className="text-xs font-semibold text-gray-400 mb-3 flex items-center gap-1.5">
              <Sliders size={13} className="text-indigo-400" />
              Live Context Menu Simulation
            </h4>
            <div className="p-4 rounded-xl bg-slate-950 border border-gray-800 flex flex-col md:flex-row items-center justify-around gap-4">
              <div className="text-xs text-gray-300 max-w-xs space-y-1">
                <p className="font-semibold text-gray-200">How you use it in everyday browsing:</p>
                <p className="text-gray-400 text-[11px]">
                  1. Highlight any paragraph or right-click any image.
                </p>
                <p className="text-gray-400 text-[11px]">
                  2. Choose <strong>🛡️ Check with Sentinel AI</strong>.
                </p>
                <p className="text-gray-400 text-[11px]">
                  3. An instant floating inspection card slides out with forensic confidence scores!
                </p>
              </div>

              {/* Mock browser context menu */}
              <div className="w-56 rounded-lg bg-zinc-900 border border-zinc-700/80 shadow-2xl p-1.5 text-xs text-gray-300 space-y-0.5 select-none font-sans">
                <div className="px-2.5 py-1 text-gray-500 text-[10px]">Chrome Menu</div>
                <div className="px-2.5 py-1 hover:bg-zinc-800 rounded">Copy</div>
                <div className="px-2.5 py-1 hover:bg-zinc-800 rounded">Search Google for...</div>
                <div className="h-px bg-zinc-800 my-1" />
                <div className="px-2.5 py-1.5 bg-indigo-600/20 text-indigo-300 rounded font-medium flex items-center gap-1.5 border border-indigo-500/30">
                  <span>🛡️</span> Check Selected Text for AI
                </div>
                <div className="px-2.5 py-1 hover:bg-zinc-800 rounded flex items-center gap-1.5 text-gray-400">
                  <span>🛡️</span> Check Image for AI
                </div>
                <div className="px-2.5 py-1.5 bg-rose-600/20 text-rose-300 rounded font-medium flex items-center gap-1.5 border border-rose-500/30">
                  <span>🛡️</span> Verify Video for Deepfakes
                </div>
                <div className="h-px bg-zinc-800 my-1" />
                <div className="px-2.5 py-1 hover:bg-zinc-800 rounded">Inspect</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

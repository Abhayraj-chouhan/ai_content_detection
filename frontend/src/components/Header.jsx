import { CheckCircle, XCircle, Shield, Zap, Sun, Moon, Puzzle, Download } from 'lucide-react'
import { motion } from 'framer-motion'

function StatusPill({ ok, label, fullLabel }) {
  return (
    <div
      className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium border transition-all ${ok
        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
        : 'bg-red-950/60 text-red-300 border-red-800/60'
        }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-emerald-400 pulse-dot' : 'bg-red-400'}`} />
      {ok ? <CheckCircle size={11} className="hidden sm:inline" /> : <XCircle size={11} className="hidden sm:inline" />}
      <span className="sm:hidden">{label}</span>
      <span className="hidden sm:inline">{fullLabel || label}</span>
    </div>
  )
}

export default function Header({ health, error, theme, onToggleTheme }) {
  const isLight = theme === 'light'

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="glass sticky top-0 z-50 border-b border-indigo-500/10"
    >
      <div className="max-w-[1440px] mx-auto flex items-center justify-between px-3.5 sm:px-5 py-2.5 sm:py-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <Shield size={17} className="text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-400 bg-clip-text text-transparent">
              Sentinel AI
            </h1>
            <p className="text-[9px] sm:text-[10px] text-gray-400 -mt-0.5 tracking-wide font-medium">
              CONTENT INTELLIGENCE
            </p>
          </div>
        </div>

        {/* Right side: Status + Theme Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {error ? (
              <span className="text-[11px] sm:text-xs text-amber-400 flex items-center gap-1">
                <Zap size={11} /> Offline
              </span>
            ) : !health ? (
              <span className="text-[11px] sm:text-xs text-gray-400">Connecting…</span>
            ) : (
              <>
                <StatusPill ok={health.text_model_loaded} label="Text" fullLabel="Text Model" />
                <StatusPill ok={health.image_model_loaded} label="Image" fullLabel="Image Model" />
              </>
            )}
          </div>

          {/* Quick Extension Download Button */}
          <a
            href="/sentinel-ai-extension.zip"
            download="sentinel-ai-extension.zip"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-violet-500/20 hover:from-indigo-500/30 hover:to-violet-500/30 text-indigo-200 border border-indigo-500/40 hover:border-indigo-400 transition-all shadow-sm hover:scale-[1.03]"
            title="Download Sentinel AI Chrome / Brave Extension (ZIP)"
          >
            <Puzzle size={13} className="text-indigo-400" />
            <span className="hidden sm:inline">Get Extension</span>
            <span className="sm:hidden">Extension</span>
            <Download size={11} className="text-indigo-300" />
          </a>

          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            className="p-1.5 sm:p-2 rounded-xl glass-subtle hover:border-indigo-500/40 text-gray-300 hover:text-white transition-all shadow-sm flex items-center justify-center"
            title={isLight ? 'Switch to Night / Dark Mode' : 'Switch to Light Mode'}
            aria-label="Toggle theme"
          >
            <motion.div
              key={theme}
              initial={{ rotate: -90, scale: 0.7, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              {isLight ? (
                <Sun size={16} className="text-amber-500" />
              ) : (
                <Moon size={16} className="text-indigo-300" />
              )}
            </motion.div>
          </button>
        </div>
      </div>
    </motion.header>
  )
}

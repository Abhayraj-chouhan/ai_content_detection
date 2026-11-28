import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Type, Image as ImageIcon, Columns2, Info, X, Video } from 'lucide-react'
import { checkHealth } from './api'
import { getHistory, clearHistory } from './history'
import Header from './components/Header'
import TextTab from './components/TextTab'
import ImageTab from './components/ImageTab'
import DeepfakeTab from './components/DeepfakeTab'
import CombinedTab from './components/CombinedTab'
import HistoryPanel from './components/HistoryPanel'
import ExtensionDownload from './components/ExtensionDownload'
import AboutHero from './components/AboutHero'

const TABS = [
  { id: 'text', label: 'Text Analysis', shortLabel: 'Text', Icon: Type },
  { id: 'image', label: 'Image Forensics', shortLabel: 'Image', Icon: ImageIcon },
  { id: 'deepfake', label: 'Video Deepfake', shortLabel: 'Deepfake', Icon: Video },
  { id: 'combined', label: 'Dual Scanner', shortLabel: 'Dual', Icon: Columns2 },
]

export default function App() {
  const [tab, setTab] = useState('text')
  const [health, setHealth] = useState(null)
  const [healthErr, setHealthErr] = useState(null)
  const [history, setHistory] = useState(getHistory)
  const [historyCollapsed, setHistoryCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : true
  )
  const [selectedHistory, setSelectedHistory] = useState(null)
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sentinel_theme') || 'dark'
    }
    return 'dark'
  })

  // Synchronize theme to document element class and localStorage
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light') {
      root.classList.add('light')
      root.classList.remove('dark')
    } else {
      root.classList.add('dark')
      root.classList.remove('light')
    }
    localStorage.setItem('sentinel_theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  useEffect(() => {
    const poll = () =>
      checkHealth()
        .then((h) => {
          setHealth(h)
          setHealthErr(null)
        })
        .catch((e) => setHealthErr(e.message))
    poll()
    const id = setInterval(poll, 15000)
    return () => clearInterval(id)
  }, [])

  // Auto-collapse sidebar on mobile resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024 && !historyCollapsed) {
        setHistoryCollapsed(true)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [historyCollapsed])

  const onHistoryChange = (h) => setHistory(h)
  const onClear = () => setHistory(clearHistory())

  return (
    <div className={`min-h-screen bg-mesh flex flex-col overflow-x-hidden ${theme === 'light' ? 'light' : 'dark'}`}>
      <Header
        health={health}
        error={healthErr}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main
        className={`flex-1 max-w-[1100px] w-full mx-auto px-3.5 sm:px-5 py-4 sm:py-6 transition-all duration-300 ${
          historyCollapsed ? '' : 'lg:mr-72'
        }`}
      >
        {/* Intro & Capabilities Showcase */}
        <AboutHero onSelectTab={setTab} activeTab={tab} />

        {/* Navigation Tabs */}
        <nav id="scanner-workspace" className="flex gap-1 p-1 glass rounded-2xl mb-5 sm:mb-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                tab === t.id
                  ? theme === 'light'
                    ? 'text-indigo-900 font-semibold'
                    : 'text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab === t.id && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-gradient-to-r from-indigo-600/25 to-violet-600/25 rounded-xl border border-indigo-500/30 shadow-sm"
                  transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <t.Icon size={14} className="shrink-0" />
                <span className="sm:hidden">{t.shortLabel}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </span>
            </button>
          ))}
        </nav>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          {tab === 'text' && <TextTab key="text" onHistoryChange={onHistoryChange} />}
          {tab === 'image' && <ImageTab key="image" onHistoryChange={onHistoryChange} />}
          {tab === 'deepfake' && <DeepfakeTab key="deepfake" onHistoryChange={onHistoryChange} />}
          {tab === 'combined' && <CombinedTab key="combined" onHistoryChange={onHistoryChange} />}
        </AnimatePresence>
      </main>

      {/* History sidebar / mobile drawer */}
      <HistoryPanel
        history={history}
        onSelect={setSelectedHistory}
        onClear={onClear}
        collapsed={historyCollapsed}
        onToggle={() => setHistoryCollapsed(!historyCollapsed)}
      />

      {/* Selected history detail modal */}
      <AnimatePresence>
        {selectedHistory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3.5 sm:p-4"
            onClick={() => setSelectedHistory(null)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="glass rounded-2xl p-4 sm:p-5 max-w-lg w-full max-h-[85vh] overflow-auto shadow-2xl border border-indigo-500/20"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-1.5">
                  <Info size={14} className="text-indigo-400" /> Scan Detail
                </h3>
                <button
                  onClick={() => setSelectedHistory(null)}
                  className="text-gray-400 hover:text-gray-200 p-1"
                >
                  <X size={16} />
                </button>
              </div>
              <pre className="whitespace-pre-wrap text-[11px] font-mono text-gray-300 leading-relaxed bg-black/40 p-3 rounded-xl overflow-auto border border-gray-800/80">
                {JSON.stringify(selectedHistory, null, 2)}
              </pre>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Extension download */}
      <div
        id="extension-section"
        className={`max-w-[1100px] w-full mx-auto px-3.5 sm:px-5 pb-6 transition-all duration-300 ${
          historyCollapsed ? '' : 'lg:mr-72'
        }`}
      >
        <ExtensionDownload />
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-800/60 py-4 px-4 text-center text-xs text-gray-300 font-medium tracking-wide">
        Sentinel AI · Content Intelligence Platform · <span className="opacity-90">Predictions are probabilistic estimates</span>
      </footer>
    </div>
  )
}

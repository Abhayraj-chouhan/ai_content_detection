import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Trash2, Image as ImageIcon, Type, Columns2, ChevronLeft, ChevronRight, X, Video } from 'lucide-react'

const iconMap = { image: ImageIcon, text: Type, combined: Columns2, deepfake: Video, video: Video }

export default function HistoryPanel({ history, onSelect, onClear, collapsed, onToggle }) {
  return (
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
            onClick={onToggle}
          />
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="fixed top-1/2 -translate-y-1/2 z-40 glass rounded-l-xl p-2 sm:p-2.5 text-gray-300 hover:text-indigo-300 transition-all shadow-xl border-indigo-500/20"
        style={{ right: collapsed ? 0 : 'min(288px, 85vw)' }}
        aria-label="Toggle scan history panel"
      >
        {collapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>

      {/* Panel */}
      <AnimatePresence>
        {!collapsed && (
          <motion.aside
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 250 }}
            className="fixed right-0 top-0 bottom-0 w-72 sm:w-72 max-w-[85vw] glass border-l border-indigo-500/10 z-40 flex flex-col shadow-2xl"
          >
            <div className="p-4 border-b border-gray-800/50 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                <Clock size={12} className="text-indigo-400" /> Scan History
              </h3>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button
                    onClick={onClear}
                    className="text-xs text-gray-500 hover:text-red-400 flex items-center gap-1 transition-colors px-1.5 py-0.5 rounded"
                  >
                    <Trash2 size={11} /> Clear
                  </button>
                )}
                <button
                  onClick={onToggle}
                  className="lg:hidden text-gray-400 hover:text-gray-200 p-1"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {!history.length ? (
                <div className="text-center py-12 px-4">
                  <Clock size={24} className="mx-auto text-gray-700 mb-2" />
                  <p className="text-xs text-gray-500 font-medium">No scans recorded yet</p>
                  <p className="text-[11px] text-gray-600 mt-1">
                    Your recent text and image scans will appear here automatically.
                  </p>
                </div>
              ) : (
                history.map((h) => {
                  const Icon = iconMap[h.type] || Type
                  const pct = h.ai_probability != null ? Math.round(h.ai_probability * 100) : null
                  const color =
                    pct >= 65 ? 'text-rose-400' : pct >= 35 ? 'text-amber-400' : 'text-emerald-400'
                  return (
                    <motion.button
                      key={h.id}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => onSelect(h)}
                      className="w-full text-left p-2.5 rounded-xl glass-subtle hover:border-indigo-500/20 transition-all flex items-start gap-2.5 active:bg-indigo-950/20"
                    >
                      <div className="w-7 h-7 rounded-lg bg-indigo-950/60 flex items-center justify-center shrink-0 mt-0.5 border border-indigo-500/10">
                        <Icon size={13} className="text-indigo-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-gray-300 truncate font-medium">
                          {h.fileName || h.snippet || 'Dual Scan'}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {pct != null && (
                            <span className={`text-[10px] font-bold tabular-nums font-mono ${color}`}>
                              {pct}% AI
                            </span>
                          )}
                          <span className="text-[10px] text-gray-600">
                            {new Date(h.ts).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    </motion.button>
                  )
                })
              )}
            </div>

            <div className="p-3 border-t border-gray-800/50">
              <p className="text-xs text-gray-300 text-center font-medium opacity-90">
                ⚠ Predictions are probabilistic estimates
              </p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  )
}

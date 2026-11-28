import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Columns2, Upload, Loader2, Sparkles } from 'lucide-react'
import { detectCombined } from '../api'
import { addHistory } from '../history'
import GlassCard from './GlassCard'
import RadialGauge from './RadialGauge'

export default function CombinedTab({ onHistoryChange }) {
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const inputRef = useRef()

  const handleFile = useCallback((f) => {
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
  }, [])

  const analyze = async () => {
    if (!text && !file) return
    setLoading(true)
    setError(null)
    try {
      const r = await detectCombined(text || null, file || null)
      setResult(r)
      onHistoryChange?.(addHistory({ type: 'combined', snippet: text?.slice(0, 60), fileName: file?.name, ...r }))
    } catch (e) {
      setError(e.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }

  const textResult = result?.text
  const imageResult = result?.image

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      {/* Input panels */}
      <div className="grid md:grid-cols-2 gap-4">
        <GlassCard>
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2 block">Text Input</label>
          <textarea
            className="w-full h-36 bg-transparent outline-none resize-y text-sm text-gray-200 placeholder:text-gray-600"
            placeholder="Paste text here (≥ 20 chars)…"
            value={text}
            onChange={(e) => { setText(e.target.value); setResult(null) }}
          />
        </GlassCard>

        <GlassCard>
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2 block">Image Input</label>
          <div
            className="h-36 drop-zone rounded-xl flex items-center justify-center cursor-pointer overflow-hidden"
            onClick={() => inputRef.current?.click()}
          >
            <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
              onChange={(e) => handleFile(e.target.files[0])} />
            {preview ? (
              <img src={preview} alt="preview" className="max-h-full rounded-lg" />
            ) : (
              <div className="text-center text-gray-500 text-xs space-y-1">
                <Upload size={20} className="mx-auto text-indigo-400" />
                <span>Upload image</span>
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      <button
        onClick={analyze}
        disabled={loading || (!text && !file)}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm
          bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500
          disabled:opacity-40 transition-all shadow-lg shadow-violet-500/20"
      >
        {loading ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
        {loading ? 'Cross-analyzing…' : 'Analyze Both'}
      </button>

      {loading && (
        <div className="relative h-20 glass rounded-2xl overflow-hidden">
          <div className="scanline" />
          <div className="flex items-center justify-center h-full text-sm text-violet-300">
            <Sparkles className="animate-pulse mr-2" size={16} /> Running dual analysis…
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-400 glass rounded-xl px-4 py-3">{error}</p>}

      <AnimatePresence>
        {result && !loading && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            {/* Composite score */}
            {result.composite_ai_probability != null && (
              <GlassCard glow="glow-violet" className="text-center">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
                  Composite Content Credibility
                </h3>
                <RadialGauge value={result.composite_ai_probability} size={160} label="Composite AI Score" />
                <p className={`mt-3 text-sm font-semibold ${
                  result.composite_verdict?.includes('AI') ? 'text-rose-400' :
                  result.composite_verdict?.includes('Uncertain') ? 'text-amber-400' :
                  'text-emerald-400'
                }`}>
                  {result.composite_verdict}
                </p>
              </GlassCard>
            )}

            {/* Individual breakdowns */}
            <div className="grid md:grid-cols-2 gap-4">
              {textResult && !textResult.error && (
                <GlassCard>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Text Analysis</h3>
                  <div className="flex items-center gap-4">
                    <RadialGauge value={textResult.ai_probability} size={100} label="Text" />
                    <div className="flex-1 space-y-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        textResult.verdict?.includes('AI') ? 'bg-rose-950/60 text-rose-300' :
                        textResult.verdict?.includes('Uncertain') ? 'bg-amber-950/60 text-amber-300' :
                        'bg-emerald-950/60 text-emerald-300'
                      }`}>
                        {textResult.verdict}
                      </span>
                      <p className="text-xs text-gray-400 leading-relaxed">{textResult.explanation}</p>
                    </div>
                  </div>
                </GlassCard>
              )}

              {imageResult && !imageResult.error && (
                <GlassCard>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Image Analysis</h3>
                  <div className="flex items-center gap-4">
                    <RadialGauge value={imageResult.ai_probability} size={100} label="Image" />
                    <div className="flex-1 space-y-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        imageResult.verdict?.includes('AI') ? 'bg-rose-950/60 text-rose-300' :
                        imageResult.verdict?.includes('Uncertain') ? 'bg-amber-950/60 text-amber-300' :
                        'bg-emerald-950/60 text-emerald-300'
                      }`}>
                        {imageResult.verdict}
                      </span>
                      <p className="text-xs text-gray-400 leading-relaxed">{imageResult.explanation}</p>
                    </div>
                  </div>
                </GlassCard>
              )}

              {textResult?.error && (
                <GlassCard><p className="text-sm text-red-400">{textResult.error}</p></GlassCard>
              )}
              {imageResult?.error && (
                <GlassCard><p className="text-sm text-red-400">{imageResult.error}</p></GlassCard>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}


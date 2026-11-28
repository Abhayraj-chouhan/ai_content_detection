import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Type,
  Loader2,
  Sparkles,
  ClipboardPaste,
  Trash2,
  Copy,
  Check,
  Download,
  HelpCircle,
  Share2,
  FileText
} from 'lucide-react'
import { detectText } from '../api'
import { addHistory } from '../history'
import GlassCard from './GlassCard'
import RadialGauge from './RadialGauge'
import SentenceHeatmap from './SentenceHeatmap'
import ScoreChart from './ScoreChart'

const SAMPLES = [
  {
    label: '🤖 Formal AI',
    text: 'Artificial intelligence has the potential to revolutionize numerous sectors of the economy. By leveraging machine learning algorithms, businesses can optimize their operations and achieve unprecedented levels of efficiency. The integration of AI into everyday workflows is not merely a trend but represents a fundamental paradigm shift in how we approach problem-solving and decision-making in the modern era. Furthermore, the rapid advancement of natural language processing capabilities has opened new frontiers in human-computer interaction, enabling more intuitive and seamless communication between users and intelligent systems.',
  },
  {
    label: '🤖 Short AI',
    text: 'In the rapidly evolving landscape of technology, artificial intelligence stands as a testament to human ingenuity. It plays a crucial role in shaping our digital future. Moreover, the multifaceted nature of AI encompasses a wide range of applications that continue to transform industries worldwide.',
  },
  {
    label: '✍️ Human Personal',
    text: "So I was walking to the store yesterday and tripped over my dog's leash – again. You'd think I'd learn after the third time but nope. Anyway, the weather was kinda weird, super humid for November, and I ended up buying way too many snacks because I skipped lunch. The cashier gave me this look like 'seriously?' when I put 4 bags of chips on the counter. Classic me. Oh and I ran into Sarah from high school which was awkward because I forgot her name at first.",
  },
  {
    label: '✍️ Human Academic',
    text: "The results of our study suggest a complex relationship between social media usage and adolescent mental health outcomes. While some participants reported increased anxiety symptoms correlating with daily screen time exceeding 3 hours, others – particularly those using platforms primarily for creative expression – showed no significant negative effects. This contradicts earlier findings by Morrison et al. (2019) but aligns with the more nuanced framework proposed by Chen's team at Stanford.",
  },
]

const METRIC_INFOS = {
  'Perplexity': 'Measures word unpredictability. Higher values (>60) indicate human-like creative vocabulary; lower values indicate repetitive language model patterns.',
  'Burstiness': 'Measures variance in sentence length and structure. Humans write with bursts of short and long sentences; AI tends to produce uniform sentence lengths.',
  'Lexical Diversity': 'Type-Token Ratio. High diversity shows a wide vocabulary typical of nuanced human thought; low diversity reflects synthetic phrasing.',
  'Avg Sent. Length': 'Average words per sentence. Machine-generated text often clusters around 18-24 words per sentence with rigid syntax.',
  'Structural Uniformity': 'Structural cadence uniformity. AI prose tends to exhibit high structural parallelism and balanced coordinate clauses.',
  'Word Entropy': 'Information density per word. Low entropy signals boilerplate phrasing and common filler transitions.',
  'Hapax Ratio': 'Proportion of words appearing exactly once. Human writers frequently use quirky, single-occurrence words.',
  'AI Phrases Found': 'Frequency of hallmark LLM transitions (e.g., "In summary", "It is crucial to consider", "Furthermore").',
}

export default function TextTab({ onHistoryChange }) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [activeMetricTooltip, setActiveMetricTooltip] = useState(null)

  const words = text.trim().split(/\s+/).filter(Boolean).length
  const chars = text.length
  const paras = text.split(/\n\n+/).filter((s) => s.trim()).length

  const analyze = async () => {
    if (chars < 20) return
    setLoading(true)
    setError(null)
    try {
      const r = await detectText(text)
      setResult(r)
      onHistoryChange?.(addHistory({ type: 'text', snippet: text.slice(0, 80), ...r }))
    } catch (e) {
      setError(e.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }

  const handlePaste = async () => {
    try {
      const clipText = await navigator.clipboard.readText()
      if (clipText) {
        setText(clipText)
        setResult(null)
        setError(null)
      }
    } catch (err) {
      // Clipboard permission denied or unsupported
    }
  }

  const handleClear = () => {
    setText('')
    setResult(null)
    setError(null)
  }

  const handleCopyReport = () => {
    if (!result) return
    const summary = [
      `🛡️ SENTINEL AI FORENSIC TEXT REPORT`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `• Verdict: ${result.verdict} (${(result.ai_probability * 100).toFixed(1)}% AI Probability)`,
      `• Confidence: ${result.confidence} (${result.confidence_pct}%)`,
      `• Explanation: ${result.explanation}`,
      `• Perplexity: ${result.metrics?.perplexity ?? 'N/A'} | Burstiness: ${result.metrics?.burstiness ?? 'N/A'}`,
      `• AI Phrases Detected: ${result.metrics?.total_ai_phrase_count ?? 0}`,
      `• Words Scanned: ${words}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Generated by Sentinel AI Platform`,
    ].join('\n')

    navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleExportJson = () => {
    if (!result) return
    const blob = new Blob([JSON.stringify({ text, result }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sentinel_text_report_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const metrics = result?.metrics || {}
  const repPhrases = metrics.repetitive_phrases || {}

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      {/* Sample presets bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-gray-400 font-medium mr-1 flex items-center gap-1">
            <Sparkles size={12} className="text-indigo-400" /> Presets:
          </span>
          {SAMPLES.map((s, i) => (
            <button
              key={i}
              onClick={() => {
                setText(s.text)
                setResult(null)
                setError(null)
              }}
              className="text-xs px-3 py-1.5 rounded-full glass-subtle hover:border-indigo-500/40 text-gray-300 hover:text-white transition-all hover:scale-105 active:scale-95"
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Quick actions: Paste & Clear */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handlePaste}
            className="text-xs px-2.5 py-1.5 rounded-lg glass-subtle hover:bg-indigo-600/20 text-gray-300 hover:text-indigo-300 border border-gray-800 hover:border-indigo-500/30 flex items-center gap-1.5 transition-all"
            title="Paste text from clipboard"
          >
            <ClipboardPaste size={13} /> Paste
          </button>
          {text && (
            <button
              onClick={handleClear}
              className="text-xs px-3 py-1.5 rounded-lg glass-subtle hover:bg-rose-950/40 text-rose-300 hover:text-rose-200 border border-gray-800 hover:border-rose-800/50 flex items-center gap-1.5 transition-all shadow-sm"
              title="Clear input text"
            >
              <Trash2 size={13} /> Clear / Delete Text
            </button>
          )}
        </div>
      </div>

      {/* Input area */}
      <GlassCard>
        <textarea
          className="w-full h-44 bg-transparent outline-none resize-y text-sm text-gray-200 placeholder:text-gray-600 leading-relaxed font-sans"
          placeholder="Paste or type text to analyze (minimum 20 characters)…"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setResult(null)
            setError(null)
          }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3 pt-3 border-t border-gray-800/50">
          <div className="flex items-center gap-4 text-xs text-gray-400">
            <span>
              <strong className="text-gray-200 font-mono">{words}</strong> words
            </span>
            <span>
              <strong className="text-gray-200 font-mono">{chars}</strong> chars
            </span>
            <span>
              <strong className="text-gray-200 font-mono">{paras}</strong> paragraphs
            </span>
            {chars > 0 && chars < 20 && (
              <span className="text-amber-400 font-medium">Need ≥ 20 characters</span>
            )}
          </div>

          <button
            onClick={analyze}
            disabled={loading || chars < 20}
            className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm
              bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500
              disabled:opacity-40 transition-all shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-95"
          >
            {loading ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
            {loading ? 'Analyzing syntax & perplexity…' : 'Analyze Text'}
          </button>
        </div>
      </GlassCard>

      {/* Loading animation */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative h-28 glass rounded-2xl overflow-hidden"
          >
            <div className="scanline" />
            <div className="flex flex-col items-center justify-center h-full text-sm text-indigo-300 gap-1.5">
              <div className="flex items-center gap-2">
                <Sparkles className="animate-spin text-indigo-400" size={18} />
                <span className="font-semibold">Calculating Neural & Statistical Perplexity...</span>
              </div>
              <span className="text-xs text-indigo-400/70">Scanning sentence variance & repetitive n-grams</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && <p className="text-sm text-red-400 glass rounded-xl px-4 py-3">{error}</p>}

      {/* Results */}
      <AnimatePresence>
        {result && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Verdict + Gauge Card */}
            <GlassCard
              glow={
                result.ai_probability >= 0.65
                  ? 'glow-rose'
                  : result.ai_probability >= 0.35
                  ? ''
                  : 'glow-emerald'
              }
            >
              <div className="flex flex-col md:flex-row items-center gap-6">
                <RadialGauge value={result.ai_probability} />
                <div className="flex-1 space-y-3 w-full">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          result.verdict.includes('AI')
                            ? 'bg-rose-950/60 text-rose-300 border-rose-700/50'
                            : result.verdict.includes('Uncertain')
                            ? 'bg-amber-950/60 text-amber-300 border-amber-700/50'
                            : 'bg-emerald-950/60 text-emerald-300 border-emerald-700/50'
                        }`}
                      >
                        {result.verdict}
                      </span>
                      <span className="text-xs text-gray-400">
                        {result.confidence} Confidence • {result.confidence_pct}%
                      </span>
                    </div>

                    {/* Interactive Share / Export buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyReport}
                        className="px-2.5 py-1 rounded-lg text-xs bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 border border-indigo-500/30 flex items-center gap-1.5 transition-all"
                        title="Copy formatted summary"
                      >
                        {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        {copied ? 'Copied Report!' : 'Copy Summary'}
                      </button>
                      <button
                        onClick={handleExportJson}
                        className="px-2.5 py-1 rounded-lg text-xs bg-gray-800/80 text-gray-300 hover:bg-gray-700 border border-gray-700 flex items-center gap-1.5 transition-all"
                        title="Download JSON file"
                      >
                        <Download size={12} /> JSON
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-gray-300 leading-relaxed">{result.explanation}</p>
                </div>
              </div>
            </GlassCard>

            {/* Sentence Heatmap */}
            <GlassCard>
              <SentenceHeatmap segments={result.highlighted_segments} />
            </GlassCard>

            {/* Interactive Metrics Grid with explanations */}
            <div>
              <div className="flex items-center justify-between mb-2 px-1">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={13} className="text-indigo-400" />
                  Forensic Linguistic Metrics
                </h3>
                <span className="text-[11px] text-gray-500">Click or hover any card for explanation</span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Perplexity', value: metrics.perplexity, icon: '🧠', desc: 'Word unpredictability' },
                  { label: 'Burstiness', value: metrics.burstiness, icon: '📊', desc: 'Length variance' },
                  { label: 'Lexical Diversity', value: metrics.lexical_diversity, icon: '📚', desc: 'Type-token ratio' },
                  { label: 'Avg Sent. Length', value: metrics.avg_sentence_length, icon: '📏', desc: 'Words per sentence' },
                  { label: 'Structural Uniformity', value: metrics.structural_uniformity, icon: '🔲', desc: 'Pattern regularity' },
                  { label: 'Word Entropy', value: metrics.word_entropy, icon: '🎲', desc: 'Information density' },
                  { label: 'Hapax Ratio', value: metrics.hapax_ratio, icon: '✨', desc: 'Unique words ratio' },
                  { label: 'AI Phrases Found', value: metrics.total_ai_phrase_count, icon: '🚩', desc: 'Common LLM tells' },
                ].map((m, i) => {
                  const isSelected = activeMetricTooltip === m.label
                  return (
                    <div
                      key={i}
                      onClick={() => setActiveMetricTooltip(isSelected ? null : m.label)}
                      className={`glass rounded-xl p-3 text-center cursor-pointer transition-all hover:scale-[1.02] border ${
                        isSelected
                          ? 'border-indigo-400/80 bg-indigo-950/40 shadow-lg shadow-indigo-500/20'
                          : 'border-indigo-500/10 hover:border-indigo-500/30'
                      }`}
                    >
                      <div className="text-base mb-0.5">{m.icon}</div>
                      <div className="text-xl font-bold tabular-nums text-gray-100 font-mono">
                        {typeof m.value === 'number'
                          ? m.value % 1 === 0
                            ? m.value
                            : m.value.toFixed(3)
                          : '—'}
                      </div>
                      <div className="text-xs text-gray-300 font-medium mt-0.5 flex items-center justify-center gap-1">
                        {m.label}
                        <HelpCircle size={10} className="text-indigo-400 opacity-60" />
                      </div>
                      <div className="text-[10px] text-gray-500 mt-0.5">{m.desc}</div>
                    </div>
                  )
                })}
              </div>

              {/* Explanatory metric drawer */}
              <AnimatePresence>
                {activeMetricTooltip && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 p-3.5 rounded-xl bg-indigo-950/50 border border-indigo-500/30 text-xs text-indigo-200 flex items-start gap-2.5 shadow-lg"
                  >
                    <HelpCircle size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white">{activeMetricTooltip}: </strong>
                      {METRIC_INFOS[activeMetricTooltip]}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Repetitive phrases */}
            {Object.keys(repPhrases).length > 0 && (
              <GlassCard>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                  🚩 Detected AI Phrases
                </h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(repPhrases).map(([phrase, count]) => (
                    <span
                      key={phrase}
                      className="px-2.5 py-1 rounded-full text-xs bg-rose-950/40 text-rose-300 border border-rose-800/40"
                    >
                      "{phrase}" <span className="text-rose-400 font-bold">×{count}</span>
                    </span>
                  ))}
                </div>
              </GlassCard>
            )}

            {/* Score trajectory chart */}
            {result.score_trajectory?.length > 1 && (
              <GlassCard>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                  Score Trajectory (by sentence)
                </h3>
                <ScoreChart trajectory={result.score_trajectory} />
              </GlassCard>
            )}

            {/* Raw output details */}
            <details className="text-xs text-gray-500">
              <summary className="cursor-pointer hover:text-gray-300 px-1">Raw model output</summary>
              <pre className="mt-2 p-3 glass rounded-xl overflow-auto max-h-40 text-[11px] font-mono">
                {JSON.stringify(result.raw_model_output, null, 2)}
              </pre>
            </details>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

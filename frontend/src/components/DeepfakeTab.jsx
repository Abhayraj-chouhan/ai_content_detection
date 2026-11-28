import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Video,
  Upload,
  Loader2,
  Sparkles,
  Film,
  Activity,
  Clock,
  Check,
  Copy,
  Download,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Play,
  Trash2
} from 'lucide-react'
import { detectVideo } from '../api'
import { addHistory } from '../history'
import GlassCard from './GlassCard'
import RadialGauge from './RadialGauge'
import VideoTimelineChart from './VideoTimelineChart'

export default function DeepfakeTab({ onHistoryChange }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef()

  const handleClear = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
    setError(null)
  }

  const handleFile = useCallback((f) => {
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
    setError(null)
  }, [])

  const onDrop = useCallback(
    (e) => {
      e.preventDefault()
      setDragOver(false)
      const dropped = e.dataTransfer.files[0]
      if (dropped) handleFile(dropped)
    },
    [handleFile]
  )

  const analyze = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const r = await detectVideo(file)
      setResult(r)
      onHistoryChange?.(addHistory({ type: 'deepfake', fileName: file.name, ...r }))
    } catch (e) {
      setError(e.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCopyReport = () => {
    if (!result) return
    const meta = result.video_metadata || {}
    const summary = [
      `🛡️ SENTINEL AI VIDEO DEEPFAKE REPORT`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `• Video: ${file?.name ?? 'video'} (${meta.resolution || 'N/A'}, ${meta.duration_sec || 0}s, ${meta.fps || 0} FPS)`,
      `• Verdict: ${result.verdict} (${(result.ai_probability * 100).toFixed(1)}% Deepfake Probability)`,
      `• Confidence: ${result.confidence} (${result.confidence_pct}%)`,
      `• Frames Sampled: ${meta.sampled_frames_count || 0} | Manipulated Flags: ${result.suspicious_frames_count || 0}`,
      `• Explanation: ${result.explanation}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Powered by FaceForensics++ (c23) MobileNetV2 Deepfake Classifier`,
    ].join('\n')

    navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleExportJson = () => {
    if (!result) return
    const blob = new Blob(
      [JSON.stringify({ fileName: file?.name, result, timestamp: new Date().toISOString() }, null, 2)],
      { type: 'application/json' }
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sentinel_deepfake_report_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const meta = result?.video_metadata || {}

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      {/* Top Banner */}
      <div className="flex items-center justify-between px-4 py-3 rounded-2xl glass-subtle border border-indigo-500/20 text-xs flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-gray-100 flex items-center gap-1.5">
            <ShieldAlert size={15} className="text-indigo-400" />
            FaceForensics++ Video Deepfake Engine
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
            Trained on c23 Dataset
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-gray-400 hidden sm:inline">
            Detects Face2Face, FaceSwap, NeuralTextures & AI synthetic manipulation
          </span>
          {file && (
            <button
              onClick={handleClear}
              className="px-3 py-1.5 rounded-xl glass-subtle hover:bg-rose-950/40 text-rose-300 hover:text-rose-200 border border-gray-800 hover:border-rose-800/50 flex items-center gap-1.5 transition-all text-xs shadow-sm"
              title="Clear current video"
            >
              <Trash2 size={13} /> Clear / Delete Video
            </button>
          )}
        </div>
      </div>

      {/* Video Upload Dropzone */}
      <div
        className={`drop-zone rounded-3xl p-8 text-center cursor-pointer transition-all relative overflow-hidden ${
          dragOver ? 'active' : ''
        }`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/x-msvideo,.mp4,.webm,.mov,.avi,.mkv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />

        {loading && <div className="scanline" />}

        {preview ? (
          <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
            <video
              src={preview}
              controls
              className="mx-auto max-h-72 rounded-2xl shadow-2xl shadow-indigo-500/20 border border-indigo-500/30"
            />
            <div className="flex items-center justify-center gap-2 text-xs text-gray-400 font-mono flex-wrap">
              <span className="text-gray-200 font-medium flex items-center gap-1">
                <Film size={14} className="text-indigo-400" />
                {file?.name}
              </span>
              <span>•</span>
              <span>{(file?.size / (1024 * 1024)).toFixed(2)} MB</span>
              <span>•</span>
              <button
                onClick={() => inputRef.current?.click()}
                className="text-indigo-400 hover:underline"
              >
                Change Video
              </button>
              <span>•</span>
              <button
                onClick={handleClear}
                className="text-rose-400 hover:text-rose-300 hover:underline flex items-center gap-1 font-sans"
              >
                <Trash2 size={12} /> Clear / Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-gray-400 py-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center border border-indigo-500/20 shadow-inner">
              <Video size={30} className="text-indigo-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-200 text-sm">Drag & drop or click to upload video</p>
              <p className="text-xs text-gray-400 mt-1 max-w-md">
                Upload any MP4, WEBM, or MOV video to inspect face consistency and detect deepfake alterations
              </p>
              <p className="text-[10px] text-gray-500 mt-1">MP4, WEBM, MOV, AVI — up to 100 MB</p>
            </div>
          </div>
        )}
      </div>

      {/* Action Button */}
      {file && (
        <button
          onClick={analyze}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-semibold text-sm
            bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:from-indigo-500 hover:to-violet-500
            disabled:opacity-40 transition-all shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-95"
        >
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {loading ? 'Sampling Video Frames & Scanning for Deepfakes…' : 'Scan Video for Deepfakes (FaceForensics++ AI)'}
        </button>
      )}

      {error && <p className="text-sm text-red-400 glass rounded-xl px-4 py-3">{error}</p>}

      {/* Results Section */}
      <AnimatePresence>
        {result && !loading && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            {/* Verdict Card */}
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
                <RadialGauge value={result.ai_probability} label="Deepfake Probability" />
                <div className="flex-1 space-y-3 w-full">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          result.verdict.includes('Deepfake') || result.verdict.includes('AI')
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

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyReport}
                        className="px-2.5 py-1 rounded-lg text-xs bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 border border-indigo-500/30 flex items-center gap-1.5 transition-all"
                        title="Copy formatted summary"
                      >
                        {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        {copied ? 'Copied!' : 'Copy Summary'}
                      </button>
                      <button
                        onClick={handleExportJson}
                        className="px-2.5 py-1 rounded-lg text-xs bg-gray-800/80 text-gray-300 hover:bg-gray-700 border border-gray-700 flex items-center gap-1.5 transition-all"
                        title="Download JSON report"
                      >
                        <Download size={12} /> JSON Report
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-gray-300 leading-relaxed">{result.explanation}</p>
                </div>
              </div>
            </GlassCard>

            {/* Video Telemetry Metrics */}
            <GlassCard>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Film size={14} className="text-indigo-400" />
                  Video Telemetry & Analysis Specs
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                  {meta.sampled_frames_count || 0} Frames Analyzed
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/40 border border-gray-800">
                  <span className="text-gray-500 text-[11px] block">Duration</span>
                  <span className="font-mono text-gray-200 font-semibold text-sm">
                    {meta.duration_sec || 0}s
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/40 border border-gray-800">
                  <span className="text-gray-500 text-[11px] block">Frame Rate</span>
                  <span className="font-mono text-gray-200 font-semibold text-sm">
                    {meta.fps || 0} FPS
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/40 border border-gray-800">
                  <span className="text-gray-500 text-[11px] block">Resolution</span>
                  <span className="font-mono text-gray-200 font-semibold text-sm">
                    {meta.resolution || 'N/A'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/40 border border-gray-800">
                  <span className="text-gray-500 text-[11px] block">Manipulated Flags</span>
                  <span className={`font-mono font-semibold text-sm ${result.suspicious_frames_count > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {result.suspicious_frames_count || 0} frames flagged
                  </span>
                </div>
              </div>
            </GlassCard>

            {/* Temporal Deepfake Trajectory Chart */}
            {result.frame_trajectory?.length > 0 && (
              <GlassCard>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Activity size={14} className="text-rose-400" />
                      Temporal Deepfake Trajectory
                    </h3>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Probability of synthetic face swap / deepfake manipulation plotted over video playback time
                    </p>
                  </div>
                </div>
                <VideoTimelineChart trajectory={result.frame_trajectory} />
              </GlassCard>
            )}

            {/* Sampled Timestamps Breakdown */}
            {result.frame_trajectory?.length > 0 && (
              <GlassCard>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Clock size={12} className="text-indigo-400" />
                  Analyzed Timestamps
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.frame_trajectory.map((fr, idx) => {
                    const isHigh = fr.score >= 0.65
                    const isMid = fr.score >= 0.35
                    return (
                      <div
                        key={idx}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono border flex items-center gap-2 ${
                          isHigh
                            ? 'bg-rose-950/40 text-rose-300 border-rose-500/40'
                            : isMid
                            ? 'bg-amber-950/40 text-amber-300 border-amber-500/40'
                            : 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        <span className="font-semibold">{fr.label}</span>
                        <span className="opacity-75">({(fr.score * 100).toFixed(0)}%)</span>
                        {isHigh && <span className="text-[10px] text-rose-400 font-bold">🚩 Alert</span>}
                      </div>
                    )
                  })}
                </div>
              </GlassCard>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

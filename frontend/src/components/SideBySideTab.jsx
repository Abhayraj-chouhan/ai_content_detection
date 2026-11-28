import { useState, useRef, useCallback } from 'react'
import { Upload, Loader2, Columns2 } from 'lucide-react'
import { analyzeCombined } from '../api'
import { addHistory } from '../history'
import ProbabilityBar from './ProbabilityBar'
import VerdictBadge from './VerdictBadge'

export default function SideBySideTab({ onHistoryChange }) {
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
      const r = await analyzeCombined(text || null, file || null)
      setResult(r)
      const h = addHistory({ type: 'combined', snippet: text?.slice(0, 60), fileName: file?.name, ...r })
      onHistoryChange?.(h)
    } catch (e) {
      setError(e.response?.data?.detail || e.message)
    } finally {
      setLoading(false)
    }
  }

  const ResultPanel = ({ title, data }) => {
    if (!data) return null
    if (data.error) return <p className="text-sm text-red-400">{data.error}</p>
    return (
      <div className="space-y-3 bg-gray-900/60 rounded-xl p-4 border border-gray-800">
        <h3 className="text-sm font-semibold text-gray-300">{title}</h3>
        <VerdictBadge verdict={data.verdict} confidence={data.confidence} />
        <ProbabilityBar value={data.ai_probability} />
        <p className="text-xs text-gray-400">{data.explanation}</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid md:grid-cols-2 gap-4">
        {/* Text input */}
        <div>
          <label className="block text-xs text-gray-400 mb-1">Text</label>
          <textarea
            className="w-full h-40 p-3 rounded-xl bg-gray-900 border border-gray-700 focus:border-purple-500 outline-none resize-y text-sm placeholder:text-gray-500"
            placeholder="Paste text here…"
            value={text}
            onChange={(e) => { setText(e.target.value); setResult(null) }}
          />
        </div>

        {/* Image input */}
        <div>
          <label className="block text-xs text-gray-400 mb-1">Image</label>
          <div
            className="h-40 border-2 border-dashed rounded-xl flex items-center justify-center cursor-pointer
              border-gray-700 hover:border-gray-500 transition-colors overflow-hidden"
            onClick={() => inputRef.current?.click()}
          >
            <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
              onChange={(e) => handleFile(e.target.files[0])} />
            {preview ? (
              <img src={preview} alt="preview" className="max-h-full rounded-lg" />
            ) : (
              <div className="flex flex-col items-center gap-1 text-gray-500 text-xs">
                <Upload size={24} />
                <span>Upload image</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <button
        onClick={analyze}
        disabled={loading || (!text && !file)}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold
          bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-colors"
      >
        {loading ? <Loader2 className="animate-spin" size={18} /> : <Columns2 size={18} />}
        {loading ? 'Analyzing…' : 'Analyze Both'}
      </button>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {result && (
        <div className="grid md:grid-cols-2 gap-4">
          <ResultPanel title="Text Result" data={result.text} />
          <ResultPanel title="Image Result" data={result.image} />
        </div>
      )}
    </div>
  )
}

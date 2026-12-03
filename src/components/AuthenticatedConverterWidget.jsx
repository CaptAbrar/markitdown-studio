import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { convertFile } from '../lib/converter'
import { saveConversion, trackSeoFunnelEvent } from '../lib/api'
import { downloadMarkdown, formatFileSize, MAX_FILE_SIZE } from '../lib/utils'
import { markConversionCompleted } from '../lib/extensionReviewPrompt'
import { isDesktopEngine } from '../lib/supportedFormats'
import { EXTENSION_LINKS, openMicrosoftStore } from '../lib/seoConfig'
import LLMSendButtons from './LLMSendButtons'

export default function AuthenticatedConverterWidget({
  accept,
  formatName,
  pathname = '/',
  compactTitle,
}) {
  const { user, loading: authLoading } = useAuth()
  const [dragActive, setDragActive] = useState(false)
  const [gatedFile, setGatedFile] = useState(null)
  const [converting, setConverting] = useState(false)
  const [error, setError] = useState(null)
  const [fileSizeLimitExceeded, setFileSizeLimitExceeded] = useState(false)
  const [scannedPdfRequiresOcr, setScannedPdfRequiresOcr] = useState(false)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)

  const loginUrl = `/login?redirect=${encodeURIComponent(pathname || '/')}`
  const signupUrl = `/login?mode=signup&redirect=${encodeURIComponent(pathname || '/')}`

  const handleFile = async (file) => {
    if (!file) return
    setError(null)
    setFileSizeLimitExceeded(false)
    setScannedPdfRequiresOcr(false)
    setCopied(false)

    // Enforce authentication barrier before any real document parsing
    if (!user) {
      setGatedFile({ name: file.name, size: file.size })
      return
    }

    if (!isDesktopEngine() && file.size > MAX_FILE_SIZE) {
      setError(`File too large (${formatFileSize(file.size)}). Maximum: ${formatFileSize(MAX_FILE_SIZE)}`)
      setFileSizeLimitExceeded(true)
      return
    }

    setConverting(true)
    try {
      const converted = await convertFile(file)
      const cleanTokens = Math.max(1, Math.round((converted.markdown || '').length / 4))
      const rawEstimate = Math.max(cleanTokens, Math.round(file.size / 4))
      const savingsPct =
        rawEstimate > cleanTokens
          ? Math.min(97, Math.max(10, Math.round(((rawEstimate - cleanTokens) / rawEstimate) * 100)))
          : 0

      // Sync conversion record to user's private R2 history
      saveConversion(converted).catch(() => {})

      setResult({
        ...converted,
        cleanTokens,
        rawEstimate,
        savingsPct,
      })
      markConversionCompleted()
      trackSeoFunnelEvent('converter_complete', pathname)
    } catch (err) {
      if (err?.code === 'SCANNED_PDF_REQUIRES_OCR') {
        setScannedPdfRequiresOcr(true)
      }
      setError(err?.message || 'Could not convert this file in the browser.')
    } finally {
      setConverting(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files?.[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleCopy = async () => {
    if (!result?.markdown) return
    try {
      await navigator.clipboard.writeText(result.markdown)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Clipboard permission blocked. Use the Download button instead.')
    }
  }

  return (
    <div className="border-2 border-black bg-white p-6 shadow-[6px_6px_0px_0px_#000]">
      <div className="border-b border-black pb-3 mb-5 flex items-center justify-between gap-2">
        <span className="text-code-md font-bold uppercase tracking-wider">
          {compactTitle || `[ LOCAL ${formatName || 'FILE'} CONVERTER ]`}
        </span>
        <span
          className={`text-[10px] font-mono px-2 py-0.5 ${
            user ? 'bg-green-700 text-white' : 'bg-black text-white'
          }`}
        >
          {authLoading ? 'CHECKING...' : user ? 'SIGNED IN · LOCAL' : 'ACCOUNT REQUIRED'}
        </span>
      </div>

      {error && (
        <div className="mb-4 border border-black bg-black text-white p-3 text-xs font-mono flex items-start justify-between gap-2">
          <div>
            <p>{error}</p>
            {fileSizeLimitExceeded && (
              <p className="mt-1.5 text-neutral-200">
                For unlimited file size, use the{' '}
                <a
                  href={EXTENSION_LINKS.microsoftStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    trackSeoFunnelEvent('windows_cta_click', pathname)
                    openMicrosoftStore(e)
                  }}
                  className="underline underline-offset-2 font-bold text-white hover:opacity-80 transition-opacity"
                >
                  MarkItDown desktop app on Microsoft Store
                </a>
                .
              </p>
            )}
            {scannedPdfRequiresOcr && (
              <div className="mt-2 flex flex-wrap gap-2">
                <Link
                  to="/download/windows"
                  onClick={() => trackSeoFunnelEvent('windows_cta_click', pathname)}
                  className="inline-block bg-[#FF6B00] text-black font-bold px-2.5 py-1 border border-white hover:bg-white"
                >
                  DOWNLOAD WINDOWS DESKTOP (FREE OCR) →
                </Link>
                <Link
                  to="/convert/scanned-pdf-ocr-to-markdown"
                  className="inline-block underline text-neutral-200 hover:text-white py-1"
                >
                  Read Scanned PDF OCR Guide
                </Link>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null)
              setFileSizeLimitExceeded(false)
              setScannedPdfRequiresOcr(false)
            }}
            className="text-neutral-300 hover:text-white shrink-0"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {!user && !authLoading && gatedFile ? (
        <div className="border-2 border-black bg-[#F4F4F0] p-6 space-y-4">
          <div className="text-label-caps inline-block border border-black bg-[#FF6B00] text-black px-2.5 py-0.5">
            [ SIGN IN REQUIRED TO CONVERT ]
          </div>
          <div className="border border-black bg-white p-3 font-mono text-xs">
            Selected: <strong>{gatedFile.name}</strong> ({formatFileSize(gatedFile.size)}) — ready for local
            conversion
          </div>
          <p className="text-sm text-neutral-800 leading-relaxed">
            Sign in or create a free MarkItDown account to unlock browser-local Markdown conversion, LLM
            export, and 4-day synced history.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              to={loginUrl}
              className="w-full text-center bg-black text-white border border-black py-2.5 text-label-caps hover:bg-[#FF6B00] hover:text-black transition-colors"
            >
              SIGN IN TO CONVERT →
            </Link>
            <Link
              to={signupUrl}
              className="w-full text-center bg-white text-black border border-black py-2.5 text-label-caps hover:bg-black hover:text-white transition-colors"
            >
              CREATE FREE ACCOUNT
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setGatedFile(null)}
            className="underline text-xs font-mono text-neutral-600 hover:text-black cursor-pointer"
          >
            Choose a different file
          </button>
        </div>
      ) : !user && !authLoading ? (
        <div className="space-y-4">
          <div
            onDragEnter={(e) => {
              e.preventDefault()
              setDragActive(true)
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={(e) => {
              e.preventDefault()
              setDragActive(false)
            }}
            onDrop={handleDrop}
            className={`border-2 border-dashed p-7 text-center flex flex-col items-center justify-center gap-3.5 transition-colors ${
              dragActive ? 'border-[#FF6B00] bg-orange-50/40' : 'border-neutral-400 bg-[#F4F4F0]'
            }`}
          >
            <span className="material-symbols-outlined text-4xl text-black">lock</span>
            <div>
              <p className="text-code-md font-bold text-black">
                SIGN IN REQUIRED TO CONVERT {formatName || 'FILES'}
              </p>
              <p className="text-xs font-mono text-neutral-600 mt-1">
                Accepts {(accept || '.pdf,.docx,.pptx,.xlsx,.csv,.html,.epub').replace(/,/g, ', ')} · Free account
                required
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              <Link
                to={loginUrl}
                className="inline-block bg-black text-white px-5 py-2.5 text-label-caps border border-black hover:bg-[#FF6B00] hover:text-black transition-colors"
              >
                SIGN IN / SIGN UP
              </Link>
              <label className="inline-block bg-white text-black px-4 py-2.5 text-label-caps border border-black hover:bg-black hover:text-white transition-colors cursor-pointer">
                SELECT FILE
                <input
                  type="file"
                  accept={accept || '.pdf,.docx,.pptx,.xlsx,.xls,.csv,.epub,.html,.htm,.json,.xml,.txt,.md'}
                  onChange={(e) => handleFile(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <p className="text-[11px] font-mono text-neutral-600 text-center">
            Conversion still runs 100% locally in your browser once signed in, with optional 4-day history sync.
          </p>
        </div>
      ) : !result ? (
        <div
          onDragEnter={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setDragActive(false)
          }}
          onDrop={handleDrop}
          className={`border-2 border-dashed p-8 text-center flex flex-col items-center justify-center gap-4 transition-colors ${
            dragActive ? 'border-[#FF6B00] bg-orange-50/40' : 'border-neutral-400 bg-[#F4F4F0]'
          }`}
        >
          <span className="material-symbols-outlined text-4xl text-black">
            {converting ? 'autorenew' : 'upload_file'}
          </span>
          <div>
            <p className="text-code-md font-bold text-black">
              {converting ? 'CONVERTING LOCALLY...' : `DROP YOUR ${formatName || 'DOCUMENT'} HERE`}
            </p>
            <p className="text-xs font-mono text-neutral-600 mt-1">
              Accepts {(accept || '.pdf,.docx,.pptx,.xlsx,.csv,.html,.epub').replace(/,/g, ', ')} (up to 16 MB) ·
              Never uploaded
            </p>
          </div>
          <label className="inline-block bg-black text-white px-5 py-2.5 text-label-caps border border-black hover:bg-white hover:text-black transition-colors cursor-pointer">
            SELECT {formatName || 'FILE'}
            <input
              type="file"
              accept={accept || '.pdf,.docx,.pptx,.xlsx,.xls,.csv,.epub,.html,.htm,.json,.xml,.txt,.md'}
              disabled={converting || authLoading}
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 border border-black bg-[#F4F4F0] p-3">
            <div className="min-w-0">
              <div className="text-code-md font-bold truncate">{result.fileName}</div>
              <div className="text-[11px] font-mono text-neutral-600">
                {formatFileSize(result.fileSize)} · {result.processingTimeMs}ms · ~
                {result.cleanTokens.toLocaleString()} tokens
                {result.savingsPct > 0 ? ` (-${result.savingsPct}% bloat)` : ''}
              </div>
            </div>
            <span className="bg-green-100 text-green-800 border border-green-800 text-[10px] font-mono font-bold px-2 py-0.5 shrink-0">
              READY
            </span>
          </div>

          <pre className="border border-black bg-[#F4F4F0] p-3 max-h-[220px] overflow-auto custom-scrollbar font-mono text-xs whitespace-pre-wrap select-text">
            {result.markdown}
          </pre>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="bg-black text-white border border-black py-2.5 text-label-caps hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              {copied ? 'COPIED!' : 'COPY MARKDOWN'}
            </button>
            <button
              type="button"
              onClick={() => downloadMarkdown(result.markdown, result.fileName)}
              className="bg-[#FF6B00] text-white border border-black py-2.5 text-label-caps hover:bg-black transition-colors cursor-pointer"
            >
              DOWNLOAD .MD
            </button>
          </div>

          <LLMSendButtons results={[result]} />

          <div className="flex items-center justify-between pt-2 border-t border-neutral-300 text-xs font-mono">
            <button
              type="button"
              onClick={() => {
                setResult(null)
                setError(null)
                setFileSizeLimitExceeded(false)
              }}
              className="underline text-neutral-600 hover:text-black cursor-pointer"
            >
              Convert another file
            </button>
            <Link to="/history" className="underline text-[#FF6B00] font-bold hover:text-black">
              View 4-day history →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

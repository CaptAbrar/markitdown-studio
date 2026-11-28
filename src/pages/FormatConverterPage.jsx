import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { convertFile } from '../lib/converter'
import { downloadMarkdown, formatFileSize, MAX_FILE_SIZE } from '../lib/utils'
import { markConversionCompleted } from '../lib/extensionReviewPrompt'
import { isDesktopEngine } from '../lib/supportedFormats'
import { useSEO } from '../hooks/useSEO'
import { EXTENSION_LINKS, FORMAT_PAGES, FORMAT_PAGE_LIST } from '../lib/seoConfig'
import LLMSendButtons from '../components/LLMSendButtons'
import MicrosoftStoreBadge from '../components/MicrosoftStoreBadge'

export default function FormatConverterPage() {
  const { pathname } = useLocation()
  const page = FORMAT_PAGES[pathname] || FORMAT_PAGES['/pdf-to-markdown']

  useSEO({
    title: page.title,
    description: page.description,
    keywords: page.keywords,
  })

  const [dragActive, setDragActive] = useState(false)
  const [converting, setConverting] = useState(false)
  const [error, setError] = useState(null)
  const [fileSizeLimitExceeded, setFileSizeLimitExceeded] = useState(false)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)

  const handleFile = async (file) => {
    if (!file) return
    setError(null)
    setFileSizeLimitExceeded(false)
    setCopied(false)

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
      setResult({
        ...converted,
        cleanTokens,
        rawEstimate,
        savingsPct,
      })
      markConversionCompleted()
    } catch (err) {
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

  const siblingPages = FORMAT_PAGE_LIST.filter((item) => item.slug !== page.slug)

  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary">
      {/* Breadcrumb & Hero */}
      <section className="border-b border-black bg-white px-6 py-12 md:py-16">
        <div className="max-w-6xl mx-auto">
          <nav aria-label="Breadcrumb" className="text-label-caps text-secondary mb-6 flex items-center gap-2">
            <Link to="/" className="hover:text-primary transition-colors">
              HOME
            </Link>
            <span>/</span>
            <span className="text-primary">{page.shortLabel.toUpperCase()}</span>
          </nav>

          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0] text-black">
                [ {page.badge} · 100% LOCAL IN BROWSER ]
              </div>
              <h1 className="text-display-lg-mobile md:text-5xl font-bold leading-tight text-black">
                {page.h1}
              </h1>
              <p className="text-body-lg text-neutral-700 leading-relaxed max-w-2xl">
                {page.subtitle}
              </p>

              <div className="grid sm:grid-cols-3 border border-black bg-[#F4F4F0]">
                <div className="p-4 border-b sm:border-b-0 sm:border-r border-black">
                  <div className="text-[10px] font-mono font-bold text-neutral-600 uppercase">PRIVACY</div>
                  <div className="text-headline-md font-mono font-bold text-green-700">No Uploads</div>
                </div>
                <div className="p-4 border-b sm:border-b-0 sm:border-r border-black">
                  <div className="text-[10px] font-mono font-bold text-neutral-600 uppercase">COST</div>
                  <div className="text-headline-md font-mono font-bold text-black">100% Free</div>
                </div>
                <div className="p-4">
                  <div className="text-[10px] font-mono font-bold text-neutral-600 uppercase">SIGNUP</div>
                  <div className="text-headline-md font-mono font-bold text-[#FF6B00]">Not Needed</div>
                </div>
              </div>
            </div>

            {/* Working Zero-Login Client-Side Converter Widget */}
            <div className="lg:col-span-5">
              <div className="border-2 border-black bg-white p-6 shadow-[6px_6px_0px_0px_#000]">
                <div className="border-b border-black pb-3 mb-5 flex items-center justify-between">
                  <span className="text-code-md font-bold uppercase tracking-wider">
                    [ LOCAL {page.formatName} CONVERTER ]
                  </span>
                  <span className="text-[10px] font-mono bg-black text-white px-2 py-0.5">
                    CLIENT-SIDE
                  </span>
                </div>

                {error && (
                  <div className="mb-4 border border-black bg-black text-white p-3 text-xs font-mono flex items-start justify-between gap-2">
                    <div>
                      <p>{error}</p>
                      {fileSizeLimitExceeded && (
                        <p className="mt-1.5 text-neutral-200">
                          For unlimited file upload, use the{' '}
                          <a
                            href={EXTENSION_LINKS.microsoftStore}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 font-bold text-white hover:opacity-80 transition-opacity"
                          >
                            MarkItDown desktop app on Microsoft Store
                          </a>
                          .
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null)
                        setFileSizeLimitExceeded(false)
                      }}
                      className="text-neutral-300 hover:text-white shrink-0"
                      aria-label="Dismiss error"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {!result ? (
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
                        {converting ? 'CONVERTING LOCALLY...' : `DROP YOUR ${page.formatName} FILE HERE`}
                      </p>
                      <p className="text-xs font-mono text-neutral-600 mt-1">
                        Accepts {page.accept.replace(/,/g, ', ')} (up to 16 MB) · Never uploaded
                      </p>
                    </div>
                    <label className="inline-block bg-black text-white px-5 py-2.5 text-label-caps border border-black hover:bg-white hover:text-black transition-colors cursor-pointer">
                      SELECT {page.formatName} FILE
                      <input
                        type="file"
                        accept={page.accept}
                        disabled={converting}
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
                      <Link to="/login" className="underline text-[#FF6B00] font-bold hover:text-black">
                        Sign in to sync 7-day history →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Engine Mechanics & Sample Output */}
      <section className="border-b border-black bg-[#F4F4F0] px-6 py-16">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 items-start">
          <div className="space-y-6">
            <div className="text-label-caps inline-block border border-black bg-white px-3 py-1">
              HOW IT WORKS UNDER THE HOOD
            </div>
            <h2 className="text-headline-lg text-black">
              Built for Clean LLM &amp; RAG Output
            </h2>
            <p className="text-body-md text-neutral-800 leading-relaxed">{page.engineDetail}</p>
            <p className="text-body-md text-neutral-700 leading-relaxed">{page.tokenWhy}</p>

            <div className="border border-black bg-white p-5 space-y-3">
              <h3 className="text-label-caps text-black">3-STEP CONVERSION WORKFLOW</h3>
              <ol className="space-y-3">
                {page.steps.map((step, idx) => (
                  <li key={step.name} className="flex items-start gap-3">
                    <span className="w-6 h-6 bg-black text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-sm text-black">{step.name}</div>
                      <p className="text-sm text-neutral-700">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="space-y-6">
            <div className="border-2 border-black bg-white p-6 shadow-[6px_6px_0px_0px_#000]">
              <div className="flex items-center justify-between border-b border-black pb-3 mb-4">
                <span className="text-label-caps text-black">EXAMPLE OUTPUT</span>
                <span className="text-xs font-mono text-neutral-600">{page.sampleInputName}</span>
              </div>
              <pre className="bg-[#F4F4F0] border border-black p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
                <code>{page.sampleMarkdown}</code>
              </pre>
            </div>

            <div className="border border-black bg-[#E7F0FF] p-6 space-y-4">
              <div className="text-label-caps text-[#0A66FF]">WINDOWS DESKTOP COMPANION</div>
              <p className="text-body-md text-neutral-800">{page.desktopNote}</p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/download/windows"
                  className="inline-flex items-center gap-2 bg-black text-white border border-black px-4 py-2.5 text-label-caps hover:bg-white hover:text-black transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  WINDOWS APP
                </Link>
                <MicrosoftStoreBadge />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="border-b border-black bg-white px-6 py-16">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-headline-lg text-black mb-8">
            Why Use MarkItDown for {page.formatName} to Markdown
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {page.highlights.map((item) => (
              <div key={item.title} className="border border-black bg-[#F4F4F0] p-6 shadow-[4px_4px_0px_0px_#000]">
                <h3 className="text-headline-md text-black mb-2">{item.title}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="border-b border-black bg-[#F4F4F0] px-6 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-headline-lg text-black mb-8">
            {page.formatName} to Markdown FAQ
          </h2>
          <div className="space-y-4">
            {page.faqs.map((faq) => (
              <div key={faq.q} className="border border-black bg-white p-6">
                <h3 className="text-headline-md text-black mb-2">{faq.q}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Related Converters */}
      <section className="bg-white px-6 py-14">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-headline-md text-black">More Free Local Markdown Converters</h2>
            <Link to="/docs/supported-formats" className="text-label-caps underline hover:text-[#FF6B00]">
              VIEW FULL FORMAT MATRIX →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {siblingPages.map((item) => (
              <Link
                key={item.slug}
                to={item.slug}
                className="border border-black bg-[#F4F4F0] p-4 hover:bg-black hover:text-white transition-colors group"
              >
                <div className="text-label-caps text-[#FF6B00] mb-1">{item.formatName}</div>
                <div className="font-bold text-base mb-1">{item.shortLabel}</div>
                <p className="text-xs text-neutral-600 group-hover:text-neutral-300 line-clamp-2">
                  {item.description}
                </p>
              </Link>
            ))}
            <Link
              to="/ai-chat-export"
              className="border border-black bg-[#FDF4EB] p-4 hover:bg-black hover:text-white transition-colors group"
            >
              <div className="text-label-caps text-[#FF6B00] mb-1">EXTENSION</div>
              <div className="font-bold text-base mb-1">AI Chat Export</div>
              <p className="text-xs text-neutral-600 group-hover:text-neutral-300">
                Export ChatGPT, Claude, Gemini, DeepSeek &amp; Grok chats to Markdown or PDF.
              </p>
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}

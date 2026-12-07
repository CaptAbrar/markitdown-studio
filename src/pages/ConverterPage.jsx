import { useState } from 'react'
import { Link } from 'react-router-dom'
import DropZone from '../components/DropZone'
import ProcessingLoader from '../components/ProcessingLoader'
import CodeViewer from '../components/CodeViewer'
import FileMetaCard from '../components/FileMetaCard'
import LLMSendButtons from '../components/LLMSendButtons'
import ReviewSection from '../components/ReviewSection'
import { useFileConverter } from '../hooks/useFileConverter'
import { downloadMarkdown, formatFileSize, downloadAllAsZip } from '../lib/utils'
import { useSEO } from '../hooks/useSEO'
import { isDesktopEngine } from '../lib/supportedFormats'
import { EXTENSION_LINKS, openMicrosoftStore } from '../lib/seoConfig'
import { trackSeoFunnelEvent } from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

const OCR_LANG_OPTIONS = [
  { value: 'eng', label: 'English (eng, bundled)' },
  { value: 'ara', label: 'Arabic (ara)' },
  { value: 'spa', label: 'Spanish (spa)' },
  { value: 'kor', label: 'Korean (kor)' },
  { value: 'por', label: 'Portuguese (por)' },
  { value: 'ind', label: 'Indonesian (ind)' },
  { value: 'vie', label: 'Vietnamese (vie)' },
  { value: 'ita', label: 'Italian (ita)' },
  { value: 'eng+ara', label: 'English + Arabic (eng+ara)' },
  { value: 'eng+spa', label: 'English + Spanish (eng+spa)' },
  { value: 'eng+kor', label: 'English + Korean (eng+kor)' },
  { value: 'eng+por', label: 'English + Portuguese (eng+por)' },
  { value: 'eng+ind', label: 'English + Indonesian (eng+ind)' },
  { value: 'eng+vie', label: 'English + Vietnamese (eng+vie)' },
  { value: 'eng+ita', label: 'English + Italian (eng+ita)' },
]

export default function ConverterPage() {
  useSEO({
    title: 'Converter Dashboard',
    description: 'Convert document files to clean Markdown format locally in your browser. Drag and drop PDF, DOCX, XLSX, and more.',
    keywords: 'convert files, local markdown converter, private document converter'
  })
  const {
    state,
    files,
    results,
    error,
    fileSizeLimitExceeded,
    scannedPdfRequiresOcr,
    uploadSuccess,
    processingStatus,
    processedCount,
    totalCount,
    selectFiles,
    removeFile,
    convert,
    reset,
    dismissError,
    dismissUploadSuccess,
  } = useFileConverter()

  const [selectedResultIndex, setSelectedResultIndex] = useState(0)
  const { locale, setLocale, t, languages } = useLanguage()
  const [desktopOcrLang, setDesktopOcrLang] = useState(() => {
    try {
      return localStorage.getItem('markitdown.desktop.ocrLang') || 'eng'
    } catch {
      return 'eng'
    }
  })
  const isDesktop = isDesktopEngine()

  const handleOcrLangChange = (lang) => {
    setDesktopOcrLang(lang)
    try {
      localStorage.setItem('markitdown.desktop.ocrLang', lang)
    } catch {
      // Ignore storage errors
    }
  }
  const pageClassName = isDesktop
    ? 'flex-grow w-full'
    : 'flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl'

  // Processing State
  if (state === 'processing') {
    return (
      <main className="flex-grow flex flex-col items-center justify-center p-md">
        <ProcessingLoader status={processingStatus} />
        <div className="mt-md text-label-caps text-secondary">
          {t('converter.processing')} {processedCount} {t('converter.of')} {totalCount} {t('converter.files')}
        </div>
      </main>
    )
  }

  // Result State
  if (state === 'result' && results && results.length > 0) {
    const activeResult = results[selectedResultIndex]

    return (
      <main className={pageClassName}>
        {/* Title */}
        <div className={`${isDesktop ? 'p-md border-b border-primary' : 'mb-xl border-t border-primary pt-sm'}`}>
          <h1 className="text-headline-lg text-primary">{t('converter.resultsTitle')}</h1>
        </div>

        {/* Error Toast for partial failures */}
        {error && (
          <div className="mb-lg border-2 border-primary bg-primary text-on-primary p-md flex justify-between items-start" id="error-toast">
            <div>
              <span className="text-label-caps flex items-center gap-xs mb-xs">
                <span className="material-symbols-outlined text-[16px]">warning</span>
                PARTIAL SUCCESS
              </span>
              <p className="text-body-md">{error}</p>
            </div>
            <button
              onClick={dismissError}
              className="text-on-primary hover:opacity-70 transition-opacity ml-md shrink-0"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        )}

        {/* 2-Column Layout */}
        <div className={`grid grid-cols-1 md:grid-cols-12 items-start ${isDesktop ? 'gap-0 p-md' : 'gap-gutter'}`}>
          {/* Left Column: File List & Details */}
          <div className="md:col-span-4 flex flex-col gap-md">
            <h2 className="text-label-caps text-secondary mb-xs">PROCESSED FILES ({results.length})</h2>
            
            <div className="flex flex-col gap-sm">
              {results.map((res, idx) => (
                <div 
                  key={idx} 
                  className={`border p-md cursor-pointer transition-colors ${selectedResultIndex === idx ? 'border-primary bg-surface-container-low' : 'border-outline-variant hover:border-primary'}`}
                  onClick={() => setSelectedResultIndex(idx)}
                >
                  <div className="flex items-center gap-sm mb-sm">
                    <span className={`material-symbols-outlined ${res.error ? 'text-[#D32F2F]' : 'text-primary'}`}>
                      {res.error ? 'error' : 'description'}
                    </span>
                    <p className="text-body-md font-bold truncate flex-grow" title={res.fileName}>
                      {res.fileName}
                    </p>
                  </div>
                  
                  {res.error ? (
                    <p className="text-sm text-[#D32F2F] truncate">{res.error}</p>
                  ) : (
                    <div className="flex items-center justify-between mt-sm">
                      <span className="text-code-sm text-secondary">
                        {formatFileSize(res.fileSize)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          downloadMarkdown(res.markdown, res.fileName)
                        }}
                        className="text-primary hover:bg-primary hover:text-on-primary p-xs border border-primary transition-colors flex items-center"
                        title="Download Markdown"
                      >
                        <span className="material-symbols-outlined text-[16px]">download</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {activeResult && !activeResult.error && (
              <div className="mt-md">
                <FileMetaCard result={activeResult} />
              </div>
            )}
          </div>

          {/* Right Column: Code Viewer */}
          <div className="md:col-span-8">
            {activeResult && activeResult.error ? (
              <div className="border border-[#D32F2F] bg-[#FFEBEE] p-xl flex flex-col items-center justify-center text-center h-[500px]">
                <span className="material-symbols-outlined text-[48px] text-[#D32F2F] mb-md">error_outline</span>
                <h3 className="text-headline-md text-[#D32F2F] mb-sm">Conversion Failed</h3>
                <p className="text-body-md text-[#B71C1C] max-w-md">{activeResult.error}</p>
              </div>
            ) : (
              <div className="space-y-md">
                {isDesktop &&
                  activeResult &&
                  /\.(pdf|jpe?g|png|gif|bmp|tiff?|webp)$/i.test(activeResult.fileName || '') &&
                  (activeResult?.markdown || '').trim().length < 20 && (
                    <div
                      id="empty-md-diagnostic"
                      role="status"
                      className="border-2 border-primary bg-[#FFFBEB] text-primary p-md"
                    >
                      <div className="text-label-caps text-[#FF6B00] mb-xs flex items-center gap-xs">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">info</span>
                        LOW OR EMPTY MARKDOWN OUTPUT
                      </div>
                      <p className="text-body-md text-primary mb-xs">
                        This file produced very little or no selectable text. If this is a scanned or image-only PDF or photo, verify your{' '}
                        <code className="font-mono font-bold">TESSERACT_LANG</code> setting (currently{' '}
                        <code className="font-mono font-bold">{desktopOcrLang}</code>).
                      </p>
                      <p className="text-sm font-mono text-secondary mb-sm">
                        Bundled Desktop OCR includes English (<code className="font-bold">eng</code>). For Arabic or other languages, place{' '}
                        <code className="font-bold">&lt;lang&gt;.traineddata</code> (such as <code className="font-bold">ara.traineddata</code>) in{' '}
                        <code className="font-bold">resources/tesseract/tessdata</code>, select that language on the converter screen, and convert again.
                      </p>
                      <a
                        href="https://markitdown.neosparkx.com/convert/scanned-pdf-ocr-to-markdown"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-mono font-bold underline underline-offset-4 text-primary hover:text-[#FF6B00] transition-colors"
                      >
                        Read the Scanned PDF &amp; Tesseract OCR setup guide →
                      </a>
                    </div>
                  )}
                <CodeViewer code={activeResult?.markdown || ''} />
              </div>
            )}
          </div>
        </div>

        {!isDesktop && <LLMSendButtons results={results} />}

        {/* Bottom Action Area */}
        <div className={`${isDesktop ? 'border-t border-primary p-md' : 'mt-xl border-t border-primary pt-xl'} flex flex-col sm:flex-row justify-end gap-md`}>
          {results.filter(r => !r.error && r.markdown).length > 1 && (
            <button
              onClick={() => downloadAllAsZip(results)}
              className="text-label-caps flex items-center justify-center gap-xs text-primary bg-surface-container-lowest border-2 border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200"
              id="download-zip-btn"
            >
              <span className="material-symbols-outlined text-[18px]">folder_zip</span>
              {t('converter.downloadZip')}
            </button>
          )}
          <button
            onClick={reset}
            className="text-label-caps flex items-center justify-center gap-xs text-primary bg-transparent border-2 border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200"
            id="new-conversion-btn"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            {t('converter.startNew')}
          </button>
        </div>

        <ReviewSection compact={isDesktop} forceShow />
      </main>
    )
  }

  // Default: Upload State (idle | file-selected | error)
  return (
    <main className={pageClassName}>
      {/* Header */}
      <header className={`${isDesktop ? 'p-md border-b border-primary' : 'mb-xl'}`}>
        <h1 className="text-headline-lg text-primary mb-md">{t('converter.title')}</h1>
        <div className="w-full h-[1px] bg-primary" />
      </header>

      {isDesktop && (
        <DesktopSetupGuide
          t={t}
          languages={languages}
          uiLang={locale}
          ocrLang={desktopOcrLang}
          onUiLangChange={setLocale}
          onOcrLangChange={handleOcrLangChange}
        />
      )}

      {/* Upload Success Snackbar */}
      {uploadSuccess && state !== 'result' && (
        <div
          id="upload-success-snackbar"
          role="status"
          aria-live="polite"
          className={`${isDesktop ? 'mx-md mt-md' : 'mb-lg'} border-2 border-green-800 bg-[#ECFDF5] text-green-950 p-md flex justify-between items-start shadow-[4px_4px_0px_0px_#166534]`}
        >
          <div>
            <span className="text-label-caps text-green-800 flex items-center gap-xs mb-xs">
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }} aria-hidden="true">
                check_circle
              </span>
              UPLOAD SUCCESSFUL
            </span>
            <p className="text-body-md font-medium">{uploadSuccess}</p>
          </div>
          <button
            type="button"
            onClick={dismissUploadSuccess}
            className="text-green-900 hover:opacity-70 transition-opacity ml-md shrink-0"
            aria-label="Dismiss upload success message"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>close</span>
          </button>
        </div>
      )}

      {/* Error Toast */}
      {error && state !== 'result' && (
        <div className="mb-lg border-2 border-primary bg-primary text-on-primary p-md flex justify-between items-start" id="error-toast">
          <div>
            <span className="text-label-caps flex items-center gap-xs mb-xs">
              <span className="material-symbols-outlined text-[16px]">close</span>
              ERROR
            </span>
            <p className="text-body-md">{error}</p>
            {fileSizeLimitExceeded && !isDesktop && (
              <p className="text-body-md mt-xs text-on-primary/90">
                For unlimited file upload, use the{' '}
                <a
                  href={EXTENSION_LINKS.microsoftStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={openMicrosoftStore}
                  className="underline underline-offset-4 font-bold text-on-primary hover:opacity-80 transition-opacity"
                >
                  MarkItDown desktop app on Microsoft Store
                </a>
                .
              </p>
            )}
            {scannedPdfRequiresOcr && !isDesktop && (
              <div className="mt-sm flex flex-wrap items-center gap-sm">
                <Link
                  to="/download/windows"
                  onClick={() => trackSeoFunnelEvent('windows_cta_click', '/')}
                  className="inline-block bg-[#FF6B00] text-black border border-white px-sm py-xs text-label-caps font-bold hover:bg-white transition-colors"
                >
                  GET WINDOWS DESKTOP (OFFLINE TESSERACT OCR) →
                </Link>
                <Link
                  to="/convert/scanned-pdf-ocr-to-markdown"
                  className="underline underline-offset-4 text-xs font-mono text-on-primary hover:opacity-80"
                >
                  How scanned PDF OCR works
                </Link>
              </div>
            )}
          </div>
          <button
            onClick={dismissError}
            className="text-on-primary hover:opacity-70 transition-opacity ml-md shrink-0"
            aria-label="Dismiss error"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      )}

      {/* Drop Zone */}
      <section className={isDesktop ? 'p-md' : 'mb-xl'}>
        <DropZone onFileSelect={selectFiles} disabled={false} />
      </section>

      {/* Selected Files Info */}
      {files && files.length > 0 && state === 'file-selected' && (
        <section className={`${isDesktop ? 'px-md pb-md' : 'mb-lg'} space-y-sm`}>
          <h2 className="text-label-caps text-secondary">{t('converter.selectedFiles')} ({files.length})</h2>
          <div className="flex flex-col gap-sm">
            {files.map((f, idx) => (
              <div key={idx} className="border border-primary p-sm flex justify-between items-center bg-[#F4F4F0]">
                <div className="flex items-center gap-md truncate pr-md">
                  <span className="material-symbols-outlined text-primary shrink-0">description</span>
                  <div className="truncate">
                    <p className="text-body-md text-primary font-bold truncate">{f.name}</p>
                    <p className="text-code-md text-secondary">{formatFileSize(f.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(idx)}
                  className="text-secondary hover:text-[#D32F2F] transition-colors shrink-0 p-xs"
                  aria-label="Remove file"
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Action Area */}
      <section className={`${isDesktop ? 'border-t border-primary p-md' : 'mt-lg'} flex flex-col sm:flex-row sm:items-center justify-between gap-md`}>
        <div className="flex flex-wrap items-center gap-xs text-xs font-mono">
          <span
            className={`px-2 py-1 border border-primary font-bold ${
              state === 'file-selected' && files.length > 0
                ? 'bg-green-100 text-green-900'
                : 'bg-[#FF6B00] text-black'
            }`}
          >
            {t('converter.step1')}
          </span>
          <span className="text-secondary font-bold">→</span>
          <span
            className={`px-2 py-1 border border-primary font-bold ${
              state === 'file-selected' && files.length > 0
                ? 'bg-[#FF6B00] text-black'
                : 'bg-[#F4F4F0] text-secondary'
            }`}
          >
            {t('converter.step2')}
          </span>
        </div>
        <button
          onClick={convert}
          disabled={state !== 'file-selected' || files.length === 0}
          className={`
            text-label-caps px-xl py-md border-2 border-primary transition-all duration-200
            ${(state === 'file-selected' && files.length > 0)
              ? 'bg-primary text-white opacity-100 cursor-pointer shadow-[4px_4px_0px_0px_#FF6B00] hover:bg-[#FF6B00] hover:text-black'
              : 'bg-primary text-white opacity-30 cursor-not-allowed'
            }
          `}
          id="convert-btn"
        >
          {files.length > 0
            ? `${t('converter.convertFilesPrefix')} (${files.length}) ${t('converter.convertFilesSuffix')}`
            : t('converter.convertBtn')}
        </button>
      </section>
    </main>
  )
}

function DesktopSetupGuide({ t, languages, uiLang, ocrLang, onUiLangChange, onOcrLangChange }) {
  const setupItems = [
    {
      icon: 'deployed_code',
      title: 'Bundled Engine',
      status: 'Included',
      body: 'The Windows app ships with the MarkItDown worker bundled as an executable. Users do not need to install Python or run pip commands.',
    },
    {
      icon: 'document_scanner',
      title: 'Image OCR',
      status: 'Included',
      body: 'Tesseract OCR is bundled for local image text extraction. No LLM API key, cloud OCR service, or separate OCR installer is required.',
    },
    {
      icon: 'graphic_eq',
      title: 'Audio & Media',
      status: 'Included',
      body: 'FFmpeg and FFprobe are bundled for audio/media-assisted conversion support. Users do not need to install FFmpeg system-wide.',
    },
  ]

  return (
    <section className="border-b border-primary bg-[#F4F4F0]">
      <div className="border-b border-primary p-md flex flex-col md:flex-row md:items-center md:justify-between gap-sm">
        <div>
          <div className="text-label-caps text-secondary mb-xs">{t('converter.readyTag')}</div>
          <h2 className="text-headline-md text-primary">{t('converter.readyTitle')}</h2>
        </div>
        <div className="text-code-sm text-secondary">{t('converter.readyNote')}</div>
      </div>

      <div className="grid md:grid-cols-3 border-b border-primary">
        {setupItems.map((item, index) => (
          <div key={item.title} className={`p-md ${index < setupItems.length - 1 ? 'md:border-r border-primary' : ''}`}>
            <div className="flex items-start justify-between gap-md mb-md">
              <span className="material-symbols-outlined text-[24px] text-primary">{item.icon}</span>
              <span className="text-label-caps text-secondary border border-primary px-xs py-[2px] bg-white">{item.status}</span>
            </div>
            <h3 className="text-label-caps text-primary mb-xs">{item.title}</h3>
            <p className="text-body-md text-secondary mb-md">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="p-md grid md:grid-cols-2 gap-md border-b border-primary bg-white">
        <div>
          <label htmlFor="desktop-ui-lang" className="text-label-caps text-secondary block mb-xs">
            {t('converter.uiLangLabel')}
          </label>
          <select
            id="desktop-ui-lang"
            value={uiLang}
            onChange={(e) => onUiLangChange(e.target.value)}
            className="w-full border border-primary bg-[#F4F4F0] px-sm py-xs text-xs font-mono text-primary focus:outline-none focus:bg-white"
          >
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeName} ({lang.short})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="desktop-ocr-lang" className="text-label-caps text-secondary block mb-xs">
            {t('converter.ocrLangLabel')}
          </label>
          <select
            id="desktop-ocr-lang"
            value={ocrLang}
            onChange={(e) => onOcrLangChange(e.target.value)}
            className="w-full border border-primary bg-[#F4F4F0] px-sm py-xs text-xs font-mono text-primary focus:outline-none focus:bg-white"
          >
            {OCR_LANG_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] font-mono text-secondary mt-xs">{t('converter.ocrHelp')}</p>
        </div>
      </div>

      <div className="p-md grid md:grid-cols-2 gap-md">
        <div className="border border-primary bg-white p-sm">
          <div className="text-label-caps text-primary mb-xs">What users need to install</div>
          <p className="text-body-md text-secondary mb-sm">
            Nothing extra for normal use. Install MarkItDown, sign in, and start converting. The desktop bundle already carries the local conversion worker, OCR engine, and media helper binaries.
          </p>
        </div>
        <div className="border border-primary bg-white p-sm">
          <div className="text-label-caps text-primary mb-xs">Supported desktop extras</div>
          <p className="text-body-md text-secondary">
            ZIP, Outlook MSG, images with OCR, audio, Office files, PDF, EPUB, HTML, JSON, XML, CSV, TXT, and Markdown.
          </p>
        </div>
      </div>
    </section>
  )
}

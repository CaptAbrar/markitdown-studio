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
import { computeExtractionSummary } from '../lib/extractionSummary'

const OCR_LANG_OPTIONS = [
  { value: 'eng', codes: ['eng'], bundled: true },
  { value: 'ara', codes: ['ara'] },
  { value: 'spa', codes: ['spa'] },
  { value: 'kor', codes: ['kor'] },
  { value: 'por', codes: ['por'] },
  { value: 'ind', codes: ['ind'] },
  { value: 'vie', codes: ['vie'] },
  { value: 'ita', codes: ['ita'] },
  { value: 'eng+ara', codes: ['eng', 'ara'] },
  { value: 'eng+spa', codes: ['eng', 'spa'] },
  { value: 'eng+kor', codes: ['eng', 'kor'] },
  { value: 'eng+por', codes: ['eng', 'por'] },
  { value: 'eng+ind', codes: ['eng', 'ind'] },
  { value: 'eng+vie', codes: ['eng', 'vie'] },
  { value: 'eng+ita', codes: ['eng', 'ita'] },
]

function formatOcrLangLabel(option, t) {
  const names = option.codes.map((code) => t(`converter.ocrLanguages.${code}`)).join(' + ')
  if (option.bundled) {
    return `${names} (${option.value}, ${t('converter.ocrBundledTag')})`
  }
  return `${names} (${option.value})`
}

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
    unsupportedDesktopFormat,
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
  const [hasExportedResult, setHasExportedResult] = useState(false)
  const [resultOverrides, setResultOverrides] = useState({})
  const [retryingOcrIndex, setRetryingOcrIndex] = useState(null)
  const [retryOcrError, setRetryOcrError] = useState(null)
  const { locale, setLocale, t, languages } = useLanguage()
  const [desktopOcrLang, setDesktopOcrLang] = useState(() => {
    try {
      return localStorage.getItem('markitdown.desktop.ocrLang') || 'eng'
    } catch {
      return 'eng'
    }
  })
  const isDesktop = isDesktopEngine()
  const [tessdataImportNotice, setTessdataImportNotice] = useState(null)
  const canOpenTessdataFolder =
    isDesktop && typeof window !== 'undefined' && typeof window.markitdown?.openTessdataFolder === 'function'
  const canImportTessdata =
    isDesktop && typeof window !== 'undefined' && typeof window.markitdown?.importTessdataFiles === 'function'

  const handleOcrLangChange = (lang) => {
    setDesktopOcrLang(lang)
    try {
      localStorage.setItem('markitdown.desktop.ocrLang', lang)
    } catch {
      // Ignore storage errors
    }
  }
  const handleOpenTessdataFolder = async () => {
    if (!canOpenTessdataFolder) return
    try {
      await window.markitdown.openTessdataFolder()
    } catch (err) {
      console.error('Failed to open tessdata folder:', err)
    }
  }
  const handleImportTessdata = async () => {
    if (!canImportTessdata) return
    try {
      setTessdataImportNotice(null)
      const res = await window.markitdown.importTessdataFiles()
      if (!res || res.canceled || !Array.isArray(res.imported) || res.imported.length === 0) return
      const firstCode = res.imported[0]
      if (OCR_LANG_OPTIONS.some((opt) => opt.value === firstCode)) {
        handleOcrLangChange(firstCode)
      }
      setTessdataImportNotice({
        type: 'success',
        text: t('converter.importedTessdataNotice').replace('{langs}', res.imported.join(', ')),
      })
    } catch (err) {
      setTessdataImportNotice({
        type: 'error',
        text: err?.message || 'Failed to import language pack.',
      })
    }
  }
  const handleConvert = () => {
    setHasExportedResult(false)
    setSelectedResultIndex(0)
    setResultOverrides({})
    setRetryingOcrIndex(null)
    setRetryOcrError(null)
    convert()
  }
  const handleReset = () => {
    setHasExportedResult(false)
    setSelectedResultIndex(0)
    setResultOverrides({})
    setRetryingOcrIndex(null)
    setRetryOcrError(null)
    reset()
  }
  const handleDownloadSingle = (res) => {
    if (!res || res.error || !res.markdown) return
    downloadMarkdown(res.markdown, res.fileName)
    setHasExportedResult(true)
  }
  const displayResults = results.map((res, idx) => resultOverrides[idx] || res)
  const handleDownloadZip = () => {
    downloadAllAsZip(displayResults)
    setHasExportedResult(true)
  }
  const handleForceOcrRetry = async (targetIndex, targetResult) => {
    const sourceFile = files[targetIndex] || files.find((f) => f.name === targetResult?.fileName)
    if (
      !isDesktop ||
      !sourceFile ||
      !/\.pdf$/i.test(targetResult?.fileName || sourceFile.name || '') ||
      typeof window === 'undefined' ||
      typeof window.markitdown?.convertFile !== 'function'
    ) {
      return
    }
    setRetryingOcrIndex(targetIndex)
    setRetryOcrError(null)
    try {
      const nativeResult = await window.markitdown.convertFile(sourceFile, {
        ocrLang: desktopOcrLang,
        forceOcr: true,
      })
      const updatedResult = {
        ...targetResult,
        ...nativeResult,
        error: undefined,
        fileName: sourceFile.name,
        fileSize: sourceFile.size,
        fileType: sourceFile.type || targetResult?.fileType || '',
      }
      setResultOverrides((prev) => ({ ...prev, [targetIndex]: updatedResult }))
    } catch (err) {
      setRetryOcrError(err?.message || t('converter.emptyDiagnosticRetryFailed'))
    } finally {
      setRetryingOcrIndex(null)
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
  if (state === 'result' && displayResults && displayResults.length > 0) {
    const activeIndex = displayResults[selectedResultIndex] ? selectedResultIndex : 0
    const activeResult = displayResults[activeIndex]
    const successfulResults = displayResults.filter((r) => !r.error && r.markdown)
    const singleSuccessfulResult = successfulResults.length === 1 ? successfulResults[0] : null
    const activeSourceFile = files[activeIndex] || files.find((f) => f.name === activeResult?.fileName)
    const activeMarkdownTrimmed = (activeResult?.markdown || '').trim()
    const isEmptyOcrPlaceholder =
      activeResult?.ocrEngine === 'tesseract' &&
      (activeMarkdownTrimmed.includes('*[No readable text found by local Tesseract OCR]*') ||
        activeMarkdownTrimmed.includes('*[No readable pages found in PDF for local Tesseract OCR]*'))
    const showEmptyMdDiagnostic =
      isDesktop &&
      activeResult &&
      /\.(pdf|jpe?g|png|gif|bmp|tiff?|webp)$/i.test(activeResult.fileName || '') &&
      (activeMarkdownTrimmed.length < 20 || isEmptyOcrPlaceholder)
    const canRetryPdfForceOcr =
      isDesktop &&
      Boolean(activeSourceFile) &&
      /\.pdf$/i.test(activeResult?.fileName || '') &&
      typeof window !== 'undefined' &&
      typeof window.markitdown?.convertFile === 'function'
    const isRetryingActiveOcr = retryingOcrIndex === activeIndex
    const activeSummary =
      activeResult && !activeResult.error ? computeExtractionSummary(activeResult) : null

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
            <h2 className="text-label-caps text-secondary mb-xs">PROCESSED FILES ({displayResults.length})</h2>
            
            <div className="flex flex-col gap-sm">
              {displayResults.map((res, idx) => (
                <div 
                  key={idx} 
                  className={`border p-md cursor-pointer transition-colors ${activeIndex === idx ? 'border-primary bg-surface-container-low' : 'border-outline-variant hover:border-primary'}`}
                  onClick={() => {
                    setSelectedResultIndex(idx)
                    setRetryOcrError(null)
                  }}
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
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDownloadSingle(res)
                        }}
                        aria-label={`Download ${res.fileName} as Markdown`}
                        className="text-label-caps text-primary hover:bg-primary hover:text-on-primary px-sm py-xs border border-primary transition-colors flex items-center gap-xs cursor-pointer"
                        title={`Download ${res.fileName} as Markdown`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
                        <span>DOWNLOAD .MD</span>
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
                {showEmptyMdDiagnostic && (
                    <div
                      id="empty-md-diagnostic"
                      role="status"
                      className="border-2 border-primary bg-[#FFFBEB] text-primary p-md"
                    >
                      <div className="text-label-caps text-[#FF6B00] mb-xs flex items-center gap-xs">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">info</span>
                        {t('converter.emptyDiagnosticTitle')}
                      </div>
                      <p className="text-body-md text-primary mb-xs">
                        {t('converter.emptyDiagnosticBody').replace('{lang}', desktopOcrLang)}
                      </p>
                      {activeResult.ocrEngine === 'tesseract' && (
                        <p className="text-xs font-mono text-primary bg-white border border-primary px-sm py-xs mb-xs">
                          {t('converter.emptyDiagnosticOcrRanHint').replace('{lang}', desktopOcrLang)}
                        </p>
                      )}
                      <p className="text-sm font-mono text-secondary mb-sm">
                        {t('converter.emptyDiagnosticTessdataHint')}
                      </p>
                      {retryOcrError && (
                        <p role="alert" className="text-xs font-mono text-[#B71C1C] bg-[#FFEBEE] border border-[#D32F2F] px-sm py-xs mb-sm">
                          {retryOcrError}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-sm">
                        {canRetryPdfForceOcr && (
                          <button
                            type="button"
                            id="force-ocr-retry-btn"
                            disabled={isRetryingActiveOcr}
                            onClick={() => handleForceOcrRetry(activeIndex, activeResult)}
                            className="inline-flex items-center gap-xs bg-primary text-on-primary border-2 border-primary px-sm py-xs text-label-caps hover:bg-[#FF6B00] hover:text-black transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              document_scanner
                            </span>
                            {isRetryingActiveOcr
                              ? t('converter.emptyDiagnosticRetryingBtn')
                              : t('converter.emptyDiagnosticRetryBtn')}
                          </button>
                        )}
                        {canImportTessdata && (
                          <button
                            type="button"
                            onClick={handleImportTessdata}
                            className="inline-flex items-center gap-xs bg-primary text-on-primary border border-primary px-sm py-xs text-xs font-mono font-bold hover:bg-[#FF6B00] hover:text-black transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              upload_file
                            </span>
                            {t('converter.importTessdata')}
                          </button>
                        )}
                        {canOpenTessdataFolder && (
                          <button
                            type="button"
                            onClick={handleOpenTessdataFolder}
                            className="inline-flex items-center gap-xs bg-white text-primary border border-primary px-sm py-xs text-xs font-mono font-bold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                            title="%LOCALAPPDATA%\MarkItDown\tessdata"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              folder_open
                            </span>
                            {t('converter.openTessdataFolder')}
                          </button>
                        )}
                        <a
                          href="https://markitdown.neosparkx.com/convert/scanned-pdf-ocr-to-markdown"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono font-bold underline underline-offset-4 text-primary hover:text-[#FF6B00] transition-colors"
                        >
                          {t('converter.emptyDiagnosticGuideLink')}
                        </a>
                      </div>
                    </div>
                  )}
                {activeSummary && (
                  <ExtractionSummaryBar summary={activeSummary} t={t} locale={locale} />
                )}
                <CodeViewer
                  code={activeResult?.markdown || ''}
                  fileName={activeResult?.fileName}
                  onCopy={() => setHasExportedResult(true)}
                  onDownload={
                    activeResult && !activeResult.error && activeResult.markdown
                      ? () => handleDownloadSingle(activeResult)
                      : undefined
                  }
                />
              </div>
            )}
          </div>
        </div>

        {!isDesktop && (
          <div
            onClick={(e) => {
              const btn = e.target?.closest?.('button')
              if (!btn) return
              if (
                btn.id === 'save-to-extension-btn' ||
                btn.textContent?.trim().toUpperCase() === 'SEND NOW'
              ) {
                setHasExportedResult(true)
              }
            }}
          >
            <LLMSendButtons results={displayResults} />
          </div>
        )}

        {/* Bottom Action Area */}
        <div className={`${isDesktop ? 'border-t border-primary p-md' : 'mt-xl border-t border-primary pt-xl'} flex flex-col sm:flex-row justify-end gap-md`}>
          {singleSuccessfulResult && (
            <button
              type="button"
              onClick={() => handleDownloadSingle(singleSuccessfulResult)}
              className="text-label-caps flex items-center justify-center gap-xs bg-primary text-on-primary border-2 border-primary px-lg py-sm shadow-[4px_4px_0px_0px_#FF6B00] hover:bg-[#FF6B00] hover:text-black transition-colors duration-200 cursor-pointer"
              id="download-md-btn"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
              DOWNLOAD .MD
            </button>
          )}
          {successfulResults.length > 1 && (
            <button
              type="button"
              onClick={handleDownloadZip}
              className="text-label-caps flex items-center justify-center gap-xs text-primary bg-surface-container-lowest border-2 border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200 cursor-pointer"
              id="download-zip-btn"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">folder_zip</span>
              {t('converter.downloadZip')}
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="text-label-caps flex items-center justify-center gap-xs text-primary bg-transparent border-2 border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200 cursor-pointer"
            id="new-conversion-btn"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
            {t('converter.startNew')}
          </button>
        </div>

        {hasExportedResult && <ReviewSection compact={isDesktop} />}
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
          onOpenTessdataFolder={canOpenTessdataFolder ? handleOpenTessdataFolder : undefined}
          onImportTessdata={canImportTessdata ? handleImportTessdata : undefined}
          tessdataImportNotice={tessdataImportNotice}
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
                  onClick={(e) => {
                    trackSeoFunnelEvent('windows_cta_click', '/')
                    openMicrosoftStore(e)
                  }}
                  className="underline underline-offset-4 font-bold text-on-primary hover:opacity-80 transition-opacity"
                >
                  MarkItDown desktop app on Microsoft Store
                </a>
                .
              </p>
            )}
            {unsupportedDesktopFormat && !isDesktop && (
              <div className="mt-sm border border-white/30 bg-white/10 p-sm space-y-xs">
                <p className="text-body-md text-on-primary/95">
                  ZIP archives, Outlook <code>.msg</code> emails, scanned images (OCR), and audio files are supported offline in{' '}
                  <strong>MarkItDown Desktop</strong> with bundled Tesseract OCR and FFmpeg (zero Python setup).
                </p>
                <div className="flex flex-wrap items-center gap-sm pt-xs">
                  <a
                    href={EXTENSION_LINKS.microsoftStore}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      trackSeoFunnelEvent('windows_cta_click', '/')
                      openMicrosoftStore(e)
                    }}
                    className="group inline-flex items-center gap-xs bg-[#FF6B00] text-black border border-white px-sm py-xs text-label-caps font-bold shadow-[3px_3px_0px_0px_#fff] hover:-translate-y-0.5 hover:bg-white transition-all duration-200 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span className="w-2 h-2 bg-black animate-pulse motion-reduce:animate-none" aria-hidden="true" />
                    GET MARKITDOWN DESKTOP ON MICROSOFT STORE →
                  </a>
                  <Link
                    to="/download/windows"
                    onClick={() => trackSeoFunnelEvent('windows_cta_click', '/')}
                    className="underline underline-offset-4 text-xs font-mono text-on-primary hover:opacity-80"
                  >
                    See all Windows Desktop formats
                  </Link>
                </div>
              </div>
            )}
            {scannedPdfRequiresOcr && !isDesktop && (
              <div className="mt-sm flex flex-wrap items-center gap-sm">
                <a
                  href={EXTENSION_LINKS.microsoftStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    trackSeoFunnelEvent('windows_cta_click', '/')
                    openMicrosoftStore(e)
                  }}
                  className="group inline-flex items-center gap-xs bg-[#FF6B00] text-black border border-white px-sm py-xs text-label-caps font-bold shadow-[3px_3px_0px_0px_#fff] hover:-translate-y-0.5 hover:bg-white transition-all duration-200 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <span className="w-2 h-2 bg-black animate-pulse motion-reduce:animate-none" aria-hidden="true" />
                  GET WINDOWS DESKTOP ON MICROSOFT STORE (OFFLINE OCR) →
                </a>
                <Link
                  to="/download/windows"
                  onClick={() => trackSeoFunnelEvent('windows_cta_click', '/')}
                  className="underline underline-offset-4 text-xs font-mono text-on-primary hover:opacity-80"
                >
                  Windows Desktop overview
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
        {isDesktop && (
          <div
            id="desktop-dropzone-ocr-bar"
            className="mb-md border border-primary bg-[#F4F4F0] px-sm py-xs flex flex-wrap items-center justify-between gap-sm"
          >
            <div className="flex flex-wrap items-center gap-sm">
              <label
                htmlFor="dropzone-ocr-lang"
                className="text-label-caps text-secondary flex items-center gap-xs"
              >
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                  document_scanner
                </span>
                {t('converter.ocrActiveLabel')}
              </label>
              <select
                id="dropzone-ocr-lang"
                value={desktopOcrLang}
                onChange={(e) => handleOcrLangChange(e.target.value)}
                className="border border-primary bg-white px-sm py-[3px] text-xs font-mono text-primary focus:outline-none"
              >
                {OCR_LANG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {formatOcrLangLabel(opt, t)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-xs">
              {canImportTessdata && (
                <button
                  type="button"
                  id="import-tessdata-btn"
                  onClick={handleImportTessdata}
                  className="text-label-caps text-on-primary bg-primary border border-primary px-sm py-[3px] hover:bg-[#FF6B00] hover:text-black transition-colors flex items-center gap-xs cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    upload_file
                  </span>
                  {t('converter.importTessdata')}
                </button>
              )}
              {canOpenTessdataFolder && (
                <button
                  type="button"
                  id="open-tessdata-folder-btn"
                  onClick={handleOpenTessdataFolder}
                  className="text-label-caps text-primary bg-white border border-primary px-sm py-[3px] hover:bg-primary hover:text-on-primary transition-colors flex items-center gap-xs cursor-pointer"
                  title="%LOCALAPPDATA%\MarkItDown\tessdata"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    folder_open
                  </span>
                  {t('converter.openTessdataFolder')}
                </button>
              )}
            </div>
          </div>
        )}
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
          onClick={handleConvert}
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

function DesktopSetupGuide({
  t,
  languages,
  uiLang,
  ocrLang,
  onUiLangChange,
  onOcrLangChange,
  onOpenTessdataFolder,
  onImportTessdata,
  tessdataImportNotice,
}) {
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
                {formatOcrLangLabel(opt, t)}
              </option>
            ))}
          </select>
          <div className="mt-xs flex flex-wrap items-center justify-between gap-xs">
            <p className="text-[11px] font-mono text-secondary">
              {t('converter.ocrHelp')}
            </p>
            <div className="flex flex-wrap items-center gap-sm shrink-0">
              {onImportTessdata && (
                <button
                  type="button"
                  onClick={onImportTessdata}
                  className="text-[11px] font-mono font-bold text-primary underline underline-offset-4 hover:text-[#FF6B00] transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    upload_file
                  </span>
                  {t('converter.importTessdata')}
                </button>
              )}
              {onOpenTessdataFolder && (
                <button
                  type="button"
                  onClick={onOpenTessdataFolder}
                  className="text-[11px] font-mono font-bold text-primary underline underline-offset-4 hover:text-[#FF6B00] transition-colors inline-flex items-center gap-1 cursor-pointer shrink-0"
                  title="%LOCALAPPDATA%\MarkItDown\tessdata"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    folder_open
                  </span>
                  {t('converter.openTessdataFolder')}
                </button>
              )}
            </div>
          </div>
          {tessdataImportNotice && (
            <p
              role="status"
              className={`mt-xs text-[11px] font-mono font-bold ${
                tessdataImportNotice.type === 'error' ? 'text-[#B91C1C]' : 'text-[#166534]'
              }`}
            >
              {tessdataImportNotice.text}
            </p>
          )}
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

function ExtractionSummaryBar({ summary, t, locale }) {
  const formatCount = (value) => {
    try {
      return Number(value || 0).toLocaleString(locale || undefined)
    } catch {
      return String(value || 0)
    }
  }

  const unitLabel = t(`converter.extractionSummary.units.${summary.unitType}`)
  let coverageText
  if (summary.isMultiUnit && summary.coveragePercent !== null) {
    coverageText = `${summary.coveragePercent}% (${summary.nonEmptyUnits}/${summary.totalUnits} ${unitLabel})`
  } else if (summary.totalUnits > 0 && summary.nonEmptyUnits > 0) {
    coverageText = t('converter.extractionSummary.singleUnitExtracted')
  } else {
    coverageText = t('converter.extractionSummary.noTextExtracted')
  }

  const isFullCoverage = summary.coveragePercent === 100
  const coverageBadgeClass = isFullCoverage
    ? 'border-green-800 bg-[#ECFDF5] text-green-950'
    : 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]'

  const warningsBadgeClass =
    summary.issueCount > 0
      ? 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]'
      : 'border-primary/40 bg-white text-secondary'

  const engineText =
    summary.engine === 'tesseract'
      ? t('converter.extractionSummary.engineTesseract')
      : t('converter.extractionSummary.engineLocal')

  return (
    <section
      id="extraction-coverage-bar"
      aria-label={t('converter.extractionSummary.ariaLabel')}
      className="border border-primary bg-[#F4F4F0] p-sm md:p-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-xs mb-xs">
        <div className="text-label-caps text-primary flex items-center gap-xs">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            fact_check
          </span>
          <span>{t('converter.extractionSummary.title')}</span>
        </div>
        {summary.isMultiUnit && summary.coveragePercent !== null && (
          <div
            className="w-24 h-1.5 bg-white border border-primary/40 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`h-full ${isFullCoverage ? 'bg-green-700' : 'bg-[#FF6B00]'}`}
              style={{ width: `${Math.max(0, Math.min(100, summary.coveragePercent))}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-xs text-xs font-mono">
        <span
          data-metric="coverage"
          className={`inline-flex items-center gap-1 border px-2 py-1 ${coverageBadgeClass}`}
        >
          <span className="opacity-75">{t('converter.extractionSummary.coverageLabel')}:</span>
          <strong className="font-bold">{coverageText}</strong>
        </span>

        <span
          data-metric="words-tokens"
          className="inline-flex items-center gap-1 border border-primary/40 bg-white text-primary px-2 py-1"
        >
          <span className="text-secondary">{t('converter.extractionSummary.wordsTokensLabel')}:</span>
          <strong className="font-bold">
            {formatCount(summary.wordCount)} {t('converter.extractionSummary.wordsUnit')} / ~{formatCount(summary.estimatedTokens)} {t('converter.extractionSummary.tokensUnit')}
          </strong>
        </span>

        <span
          data-metric="tables"
          className="inline-flex items-center gap-1 border border-primary/40 bg-white text-primary px-2 py-1"
        >
          <span className="text-secondary">{t('converter.extractionSummary.tablesLabel')}:</span>
          <strong className="font-bold">{formatCount(summary.tableCount)}</strong>
        </span>

        <span
          data-metric="engine"
          className="inline-flex items-center gap-1 border border-primary/40 bg-white text-primary px-2 py-1"
        >
          <span className="text-secondary">{t('converter.extractionSummary.engineLabel')}:</span>
          <strong className="font-bold">{engineText}</strong>
        </span>

        <span
          data-metric="warnings"
          className={`inline-flex items-center gap-1 border px-2 py-1 ${warningsBadgeClass}`}
        >
          <span className="opacity-80">{t('converter.extractionSummary.warningsLabel')}:</span>
          <strong className="font-bold">{formatCount(summary.issueCount)}</strong>
        </span>
      </div>

      <p className="mt-xs text-xs font-mono text-secondary">
        {t('converter.extractionSummary.helperCaption')}
      </p>
    </section>
  )
}

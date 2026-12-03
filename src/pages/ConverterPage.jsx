import { useState } from 'react'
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
  const isDesktop = isDesktopEngine()
  const pageClassName = isDesktop
    ? 'flex-grow w-full'
    : 'flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl'

  // Processing State
  if (state === 'processing') {
    return (
      <main className="flex-grow flex flex-col items-center justify-center p-md">
        <ProcessingLoader status={processingStatus} />
        <div className="mt-md text-label-caps text-secondary">
          PROCESSING {processedCount} OF {totalCount} FILES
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
          <h1 className="text-headline-lg text-primary">CONVERSION RESULTS</h1>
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
              <CodeViewer code={activeResult?.markdown || ''} />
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
              DOWNLOAD ALL (ZIP)
            </button>
          )}
          <button
            onClick={reset}
            className="text-label-caps flex items-center justify-center gap-xs text-primary bg-transparent border-2 border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200"
            id="new-conversion-btn"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            START NEW CONVERSION
          </button>
        </div>

        <ReviewSection compact={isDesktop} />
      </main>
    )
  }

  // Default: Upload State (idle | file-selected | error)
  return (
    <main className={pageClassName}>
      {/* Header */}
      <header className={`${isDesktop ? 'p-md border-b border-primary' : 'mb-xl'}`}>
        <h1 className="text-headline-lg text-primary mb-md">Markdown Converter For LLMS</h1>
        <div className="w-full h-[1px] bg-primary" />
      </header>

      {isDesktop && (
        <DesktopSetupGuide />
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
          <h2 className="text-label-caps text-secondary">SELECTED FILES ({files.length})</h2>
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
      <section className={`${isDesktop ? 'border-t border-primary p-md' : 'mt-lg'} flex justify-end`}>
        <button
          onClick={convert}
          disabled={state !== 'file-selected' || files.length === 0}
          className={`
            bg-primary text-white text-label-caps px-xl py-md transition-opacity duration-200
            ${(state === 'file-selected' && files.length > 0)
              ? 'opacity-100 cursor-pointer hover:bg-surface-tint'
              : 'opacity-30 cursor-not-allowed'
            }
          `}
          id="convert-btn"
        >
          CONVERT {files.length > 0 ? `${files.length} FILE${files.length > 1 ? 'S' : ''} ` : ''}TO MARKDOWN
        </button>
      </section>

      <ReviewSection compact={isDesktop} />
    </main>
  )
}

function DesktopSetupGuide() {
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
          <div className="text-label-caps text-secondary mb-xs">DESKTOP ENGINE READY</div>
          <h2 className="text-headline-md text-primary">Everything needed is bundled with the Windows app</h2>
        </div>
        <div className="text-code-sm text-secondary">No Python, Tesseract, or FFmpeg setup needed. Raw files stay on this machine.</div>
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

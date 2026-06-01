import DropZone from '../components/DropZone'
import ProcessingLoader from '../components/ProcessingLoader'
import CodeViewer from '../components/CodeViewer'
import FileMetaCard from '../components/FileMetaCard'
import { useFileConverter } from '../hooks/useFileConverter'
import { downloadMarkdown, formatFileSize } from '../lib/utils'

export default function ConverterPage() {
  const {
    state,
    file,
    result,
    error,
    processingStatus,
    selectFile,
    convert,
    reset,
    dismissError,
  } = useFileConverter()

  // Processing State
  if (state === 'processing') {
    return (
      <main className="flex-grow flex flex-col items-center justify-center p-md">
        <ProcessingLoader status={processingStatus} />
      </main>
    )
  }

  // Result State
  if (state === 'result' && result) {
    return (
      <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
        {/* Title */}
        <div className="mb-xl border-t border-primary pt-sm">
          <h1 className="text-headline-lg text-primary">CONVERSION RESULT</h1>
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter items-start">
          {/* Left Column: File Details */}
          <div className="md:col-span-4">
            <FileMetaCard result={result} />
          </div>

          {/* Right Column: Code Viewer */}
          <div className="md:col-span-8">
            <CodeViewer code={result.markdown} />
          </div>
        </div>

        {/* Bottom Action Area */}
        <div className="mt-xl border-t border-primary pt-xl flex flex-col sm:flex-row justify-end gap-md">
          <button
            onClick={reset}
            className="text-label-caps text-primary bg-transparent border border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200"
            id="new-conversion-btn"
          >
            START NEW CONVERSION
          </button>
          <button
            onClick={() => downloadMarkdown(result.markdown, result.fileName)}
            className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200 flex items-center justify-center gap-sm"
            id="download-btn"
          >
            DOWNLOAD MARKDOWN
            <span className="material-symbols-outlined text-[16px]">download</span>
          </button>
        </div>
      </main>
    )
  }

  // Default: Upload State (idle | file-selected | error)
  return (
    <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
      {/* Header */}
      <header className="mb-xl">
        <h1 className="text-headline-lg text-primary mb-md">MARKDOWN CONVERTER FOR LLMS</h1>
        <div className="w-full h-[1px] bg-primary" />
      </header>

      {/* Error Toast */}
      {error && (
        <div className="mb-lg border-2 border-primary bg-primary text-on-primary p-md flex justify-between items-start" id="error-toast">
          <div>
            <span className="text-label-caps flex items-center gap-xs mb-xs">
              <span className="material-symbols-outlined text-[16px]">close</span>
              ERROR
            </span>
            <p className="text-body-md">{error}</p>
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
      <section className="mb-xl">
        <DropZone onFileSelect={selectFile} disabled={false} />
      </section>

      {/* Selected File Info */}
      {file && state === 'file-selected' && (
        <section className="mb-lg border border-primary p-md flex justify-between items-center">
          <div className="flex items-center gap-md">
            <span className="material-symbols-outlined text-primary">description</span>
            <div>
              <p className="text-body-md text-primary font-bold">{file.name}</p>
              <p className="text-code-md text-secondary">{formatFileSize(file.size)}</p>
            </div>
          </div>
          <button
            onClick={reset}
            className="text-label-caps text-secondary hover:text-primary transition-colors"
            aria-label="Remove file"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </section>
      )}

      {/* Action Area */}
      <section className="flex justify-end">
        <button
          onClick={convert}
          disabled={state !== 'file-selected'}
          className={`
            bg-primary text-white text-label-caps px-xl py-md transition-opacity duration-200
            ${state === 'file-selected'
              ? 'opacity-100 cursor-pointer hover:bg-surface-tint'
              : 'opacity-30 cursor-not-allowed'
            }
          `}
          id="convert-btn"
        >
          CONVERT TO MARKDOWN
        </button>
      </section>
    </main>
  )
}

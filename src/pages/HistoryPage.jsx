import { useState, useMemo, useCallback } from 'react'
import { useConversionHistory } from '../hooks/useConversionHistory'
import { formatFileSize, formatDate, downloadMarkdown } from '../lib/utils'
import { useNavigate } from 'react-router-dom'
import LLMSendButtons from '../components/LLMSendButtons'
import ReviewSection from '../components/ReviewSection'
import { useSEO } from '../hooks/useSEO'
import { useLanguage } from '../context/LanguageContext'
import { isDesktopEngine } from '../lib/supportedFormats'

export default function HistoryPage() {
  useSEO({
    title: 'Conversion History',
    description: 'View and manage your recent document to markdown conversions.',
    keywords: 'conversion history, saved files, clean markdown files',
    robots: 'noindex, nofollow',
  })
  const { conversions, loading, page, totalPages, nextPage, prevPage, getMarkdownContent, deleteHistoryItem } =
    useConversionHistory()
  const navigate = useNavigate()
  const isDesktop = isDesktopEngine()
  const { t } = useLanguage()

  // Map historical conversions for LLMSendButtons (markdown resolved lazily from R2)
  const llmResults = useMemo(() => {
    return conversions.map((item) => ({
      id: item.id,
      key: item.key,
      fileName: item.file_name,
      fileSize: item.file_size,
    }))
  }, [conversions])

  const resolveHistoryMarkdown = useCallback(
    (item) => getMarkdownContent({ id: item.id, key: item.key }),
    [getMarkdownContent]
  )

  // State for deletion flow
  const [deleteTarget, setDeleteTarget] = useState(null) // { id, key, fileName }
  const [deleting, setDeleting] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)

  // State for file preview viewer modal & per-item action loading
  const [viewTarget, setViewTarget] = useState(null) // { fileName, markdown }
  const [busyItemId, setBusyItemId] = useState(null)
  const [wordWrap, setWordWrap] = useState(true)

  const showToast = (msg, duration = 2500) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), duration)
  }

  const handleView = async (item) => {
    setBusyItemId(item.id)
    try {
      const markdown = await getMarkdownContent(item)
      setViewTarget({ fileName: item.file_name, markdown })
    } catch {
      showToast('FAILED TO LOAD FILE CONTENT.', 3500)
    } finally {
      setBusyItemId(null)
    }
  }

  const handleCopy = async (item) => {
    setBusyItemId(item.id)
    try {
      const markdown = await getMarkdownContent(item)
      await navigator.clipboard.writeText(markdown || '')
      showToast('COPIED TO CLIPBOARD.', 2000)
    } catch {
      showToast('FAILED TO COPY FILE.', 3500)
    } finally {
      setBusyItemId(null)
    }
  }

  const handleDownload = async (item) => {
    setBusyItemId(item.id)
    try {
      const markdown = await getMarkdownContent(item)
      downloadMarkdown(markdown || '', item.file_name)
    } catch {
      showToast('FAILED TO DOWNLOAD FILE.', 3500)
    } finally {
      setBusyItemId(null)
    }
  }

  const handleDeleteClick = (item) => {
    setDeleteTarget({ id: item.id, key: item.key, fileName: item.file_name })
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const result = await deleteHistoryItem(deleteTarget.id, deleteTarget.key)
    setDeleting(false)
    setDeleteTarget(null)

    if (result.success) {
      showToast('HISTORY RECORD REMOVED.', 3000)
    } else {
      showToast('FAILED TO DELETE RECORD.', 4000)
    }
  }

  return (
    <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl relative">
      {/* Header */}
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary uppercase border-b border-primary pb-sm mb-sm">
          {t('history.title')}
        </h1>
        <p className="text-xs font-mono text-secondary uppercase">
          {t('history.retentionNote')}
        </p>
      </header>

      {/* Table */}
      <div className="w-full">
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-12 gap-unit border-b border-primary pb-sm mb-sm text-label-caps text-secondary">
          <div className="col-span-3">{t('history.colFileName')}</div>
          <div className="col-span-2">{t('history.colDate')}</div>
          <div className="col-span-2">{t('history.colSize')}</div>
          <div className="col-span-5 text-right">{t('history.colActions')}</div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-xxl flex items-center justify-center">
            <div className="text-label-caps text-secondary animate-pulse">LOADING...</div>
          </div>
        )}

        {/* Empty State */}
        {!loading && conversions.length === 0 && (
          <div className="py-xxl flex flex-col items-center justify-center gap-md border-b border-primary">
            <span className="material-symbols-outlined text-[48px] text-secondary">history</span>
            <p className="text-body-md text-secondary">{t('history.empty')}</p>
            <button
              onClick={() => navigate('/')}
              className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors"
            >
              {t('history.startConverting')}
            </button>
          </div>
        )}

        {/* List Items */}
        {!loading && conversions.length > 0 && (
          <div className="flex flex-col">
            {conversions.map((item) => {
              const isBusy = busyItemId === item.id
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-y-sm gap-x-unit border-b border-primary py-md md:items-center group hover:bg-surface transition-colors duration-75"
                >
                  <div className="col-span-12 md:col-span-3 text-body-md text-primary truncate pr-unit">
                    {item.file_name}
                  </div>
                  <div className="col-span-2 hidden md:block text-code-md text-secondary">
                    {formatDate(item.created_at)}
                  </div>
                  <div className="col-span-2 hidden md:block text-code-md text-secondary">
                    {formatFileSize(item.file_size)}
                  </div>
                  <div className="col-span-12 md:col-span-5 flex justify-start md:justify-end gap-xs md:gap-sm flex-wrap">
                    <button
                      onClick={() => handleView(item)}
                      disabled={isBusy}
                      className="bg-transparent border border-primary text-primary text-label-caps px-sm py-xs hover:bg-primary hover:text-on-primary transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? '...' : 'VIEW'}
                    </button>
                    <button
                      onClick={() => handleCopy(item)}
                      disabled={isBusy}
                      className="bg-transparent border border-primary text-primary text-label-caps px-sm py-xs hover:bg-primary hover:text-on-primary transition-colors cursor-pointer disabled:opacity-50"
                    >
                      COPY
                    </button>
                    <button
                      onClick={() => handleDownload(item)}
                      disabled={isBusy}
                      className="bg-transparent border border-primary text-primary text-label-caps px-sm py-xs hover:bg-primary hover:text-on-primary transition-colors cursor-pointer disabled:opacity-50"
                    >
                      DOWNLOAD
                    </button>
                    <button
                      onClick={() => handleDeleteClick(item)}
                      disabled={isBusy}
                      className="bg-transparent border border-error text-error text-label-caps px-sm py-xs hover:bg-error hover:text-on-error transition-colors cursor-pointer disabled:opacity-50"
                    >
                      DELETE
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && conversions.length > 0 && (
        <div className="flex justify-between items-center mt-xl border-t border-primary pt-md">
          <button
            onClick={prevPage}
            disabled={page <= 1}
            className={`bg-transparent border border-primary text-primary text-label-caps px-md py-sm hover:bg-primary hover:text-on-primary transition-colors ${
              page <= 1 ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            PREV
          </button>
          <span className="text-code-md text-secondary">
            PAGE {page} OF {totalPages}
          </span>
          <button
            onClick={nextPage}
            disabled={page >= totalPages}
            className={`bg-transparent border border-primary text-primary text-label-caps px-md py-sm hover:bg-primary hover:text-on-primary transition-colors ${
              page >= totalPages ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            NEXT
          </button>
        </div>
      )}

      {/* Branded Send to LLM buttons */}
      {!isDesktop && !loading && conversions.length > 0 && (
        <div className="mt-md">
          <LLMSendButtons results={llmResults} resolveMarkdown={resolveHistoryMarkdown} />
        </div>
      )}

      {/* Premium custom confirmation modal overlay */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-primary/20 backdrop-blur-[1px] flex items-center justify-center z-50 p-md animate-fade-in">
          <div className="bg-canvas border-[2px] border-primary max-w-[400px] w-full p-lg shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative">
            <h3 className="text-headline-md text-error uppercase border-b border-primary pb-sm mb-md flex items-center gap-xs">
              <span className="material-symbols-outlined text-error">warning</span>
              DELETE RECORD
            </h3>

            <p className="text-body-md text-primary mb-lg">
              Are you sure you want to permanently delete the history record for{' '}
              <strong className="break-all font-bold">&quot;{deleteTarget.fileName}&quot;</strong>? This action cannot be undone.
            </p>

            <div className="flex gap-md justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-grow md:flex-grow-0 bg-transparent border border-primary text-primary text-label-caps px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-75 disabled:opacity-50"
              >
                CANCEL
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-grow md:flex-grow-0 bg-error border border-error text-on-error text-label-caps px-md py-sm hover:bg-[#93000a] hover:border-[#93000a] transition-colors duration-75 disabled:opacity-50"
              >
                {deleting ? 'DELETING...' : 'DELETE PERMANENTLY'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium File Viewer Modal */}
      {viewTarget && (
        <div className="fixed inset-0 bg-primary/20 backdrop-blur-[1px] flex items-center justify-center z-50 p-md animate-fade-in">
          <div className="bg-canvas border-[2px] border-primary max-w-[800px] w-full p-lg shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col max-h-[85vh]">
            <h3 className="text-headline-md text-primary uppercase border-b border-primary pb-sm mb-md flex items-center justify-between">
              <span className="truncate pr-md font-bold text-left" title={viewTarget.fileName}>
                📄 {viewTarget.fileName}
              </span>
              <button
                onClick={() => setViewTarget(null)}
                className="text-secondary hover:text-primary transition-colors focus:outline-none flex items-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[24px]">close</span>
              </button>
            </h3>

            <div className="flex justify-between items-center mb-sm bg-surface-container-low p-sm border border-primary text-code-md text-secondary">
              <div className="flex gap-sm">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(viewTarget.markdown || '')
                    showToast('COPIED TO CLIPBOARD.', 2000)
                  }}
                  className="px-sm py-xs bg-canvas border border-primary hover:bg-primary hover:text-on-primary transition-colors text-[10px] text-label-caps font-bold cursor-pointer"
                >
                  COPY ALL
                </button>
                <button
                  onClick={() => downloadMarkdown(viewTarget.markdown || '', viewTarget.fileName)}
                  className="px-sm py-xs bg-canvas border border-primary hover:bg-primary hover:text-on-primary transition-colors text-[10px] text-label-caps font-bold cursor-pointer"
                >
                  DOWNLOAD
                </button>
              </div>

              <label className="flex items-center gap-xs cursor-pointer select-none text-[10px] text-label-caps font-bold pr-xs">
                <input
                  type="checkbox"
                  checked={wordWrap}
                  onChange={(e) => setWordWrap(e.target.checked)}
                  className="w-3.5 h-3.5 accent-primary border border-primary text-primary focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
                WORD WRAP
              </label>
            </div>

            <div className="flex-grow overflow-auto border border-primary bg-surface-container-lowest p-md custom-scrollbar mb-lg">
              <pre
                style={{
                  whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
                  wordBreak: wordWrap ? 'break-all' : 'normal',
                }}
                className="text-code-md text-primary font-mono select-text text-left"
              >
                {viewTarget.markdown || '* Empty file content *'}
              </pre>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setViewTarget(null)}
                className="bg-primary border border-primary text-on-primary text-label-caps px-xl py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors cursor-pointer"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}

      <ReviewSection compact={isDesktop} />

      {/* Premium brutalist toast notification */}
      {toastMessage && (
        <div className="fixed bottom-lg right-lg bg-primary text-on-primary text-code-md px-md py-sm border border-primary z-50 shadow-[4px_4px_0px_0px_rgba(255,255,255,1)]">
          {toastMessage}
        </div>
      )}
    </main>
  )
}

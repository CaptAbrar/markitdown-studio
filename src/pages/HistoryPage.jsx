import { useConversionHistory } from '../hooks/useConversionHistory'
import { formatFileSize, formatDate, downloadMarkdown } from '../lib/utils'
import { useNavigate } from 'react-router-dom'

export default function HistoryPage() {
  const { conversions, loading, page, totalPages, nextPage, prevPage } = useConversionHistory()
  const navigate = useNavigate()

  // Mocking Pro user check since auth is currently anonymous/mocked
  const isProUser = false

  if (!isProUser) {
    return (
      <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
        {/* Header */}
        <header className="mb-xl">
          <h1 className="text-display-lg-mobile md:text-display-lg text-primary uppercase border-b border-primary pb-sm mb-lg">
            CONVERSION HISTORY
          </h1>
        </header>

        <div className="py-xxl flex flex-col items-center justify-center gap-md border-b border-primary">
          <span className="material-symbols-outlined text-[48px] text-primary">lock</span>
          <p className="text-headline-md text-primary font-bold uppercase">PRO FEATURE</p>
          <p className="text-body-md text-secondary max-w-md text-center">
            Conversion history is only available for Pro users. Upgrade to access your previous conversions, along with support for advanced file types like Images, Audio, and Excel.
          </p>
          <button
            onClick={() => navigate('/upgrade')}
            className="text-label-caps text-on-primary bg-primary border border-primary px-lg py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors mt-sm"
          >
            UPGRADE TO PRO
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
      {/* Header */}
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary uppercase border-b border-primary pb-sm mb-lg">
          CONVERSION HISTORY
        </h1>
      </header>

      {/* Table */}
      <div className="w-full">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-unit border-b border-primary pb-sm mb-sm text-label-caps text-secondary">
          <div className="col-span-6 md:col-span-5">FILE NAME</div>
          <div className="col-span-3 hidden md:block">DATE</div>
          <div className="col-span-2 hidden md:block">SIZE</div>
          <div className="col-span-6 md:col-span-2 text-right">ACTIONS</div>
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
            <p className="text-body-md text-secondary">No conversions yet.</p>
            <button
              onClick={() => navigate('/')}
              className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors"
            >
              START CONVERTING
            </button>
          </div>
        )}

        {/* List Items */}
        {!loading && conversions.length > 0 && (
          <div className="flex flex-col">
            {conversions.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-12 gap-unit border-b border-primary py-md items-center group hover:bg-surface transition-colors duration-75"
              >
                <div className="col-span-6 md:col-span-5 text-body-md text-primary truncate pr-unit">
                  {item.file_name}
                </div>
                <div className="col-span-3 hidden md:block text-code-md text-secondary">
                  {formatDate(item.created_at)}
                </div>
                <div className="col-span-2 hidden md:block text-code-md text-secondary">
                  {formatFileSize(item.file_size)}
                </div>
                <div className="col-span-6 md:col-span-2 flex justify-end gap-sm">
                  <button
                    onClick={() => {
                      // Could navigate to result view — for now, copy to clipboard
                      navigator.clipboard.writeText(item.markdown_output || '')
                    }}
                    className="bg-transparent border border-primary text-primary text-label-caps px-sm py-xs hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    VIEW
                  </button>
                  <button
                    onClick={() => downloadMarkdown(item.markdown_output || '', item.file_name)}
                    className="bg-transparent border border-primary text-primary text-label-caps px-sm py-xs hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    DOWNLOAD
                  </button>
                </div>
              </div>
            ))}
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
    </main>
  )
}

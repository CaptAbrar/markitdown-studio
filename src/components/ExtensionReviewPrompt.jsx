import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { isDesktopEngine } from '../lib/supportedFormats'
import {
  CONVERSION_COMPLETED_EVENT,
  detectBrowserExtensionReviewTarget,
  dismissReviewPromptForSession,
  hasCompletedConversion,
  isReviewPromptCompleted,
  isReviewPromptSessionDismissed,
  markReviewPromptCompleted,
} from '../lib/extensionReviewPrompt'

const HIDDEN_ROUTES = new Set([
  '/login',
  '/auth/callback',
  '/forgot-password',
  '/reset-password',
  '/thank-you',
  '/uninstall',
])

const ENTRANCE_DELAY_MS = 1200

export default function ExtensionReviewPrompt() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const isDesktop = isDesktopEngine()

  const [eligible, setEligible] = useState(() => hasCompletedConversion())
  const [dismissed, setDismissed] = useState(
    () => isReviewPromptCompleted() || isReviewPromptSessionDismissed()
  )
  const [visible, setVisible] = useState(false)

  const target = useMemo(() => detectBrowserExtensionReviewTarget(), [])
  const isHiddenRoute = HIDDEN_ROUTES.has(pathname)

  useEffect(() => {
    const handleConversionCompleted = () => {
      setEligible(true)
    }

    window.addEventListener(CONVERSION_COMPLETED_EVENT, handleConversionCompleted)
    return () => {
      window.removeEventListener(CONVERSION_COMPLETED_EVENT, handleConversionCompleted)
    }
  }, [])

  const shouldShow = Boolean(!isDesktop && user && eligible && !dismissed && !isHiddenRoute)

  useEffect(() => {
    if (!shouldShow) {
      return undefined
    }

    const timer = setTimeout(() => {
      setVisible(true)
    }, ENTRANCE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [shouldShow])

  if (!shouldShow || !visible) return null

  const handleClose = () => {
    dismissReviewPromptForSession()
    setDismissed(true)
    setVisible(false)
  }

  const handleReviewClick = () => {
    markReviewPromptCompleted()
    setDismissed(true)
    setVisible(false)
  }

  return (
    <aside
      id="extension-review-prompt"
      role="region"
      aria-label={`Leave a review on ${target.storeName}`}
      className="fixed bottom-5 right-5 z-40 hidden sm:block w-[328px] bg-[#101010] text-[#F4F4F0] border-2 border-black shadow-[5px_5px_0px_0px_#FF6B00] anim-review-slide-up"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#2E2E2E]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="bg-white border border-black p-[3px] inline-flex items-center justify-center shrink-0">
            <img
              src={target.icon}
              alt=""
              width="14"
              height="14"
              className="w-[14px] h-[14px]"
            />
          </span>
          <span className="font-mono text-[10px] font-bold tracking-[0.14em] uppercase text-[#FF6B00] truncate">
            RATE THE EXTENSION
          </span>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Dismiss extension review notification"
          className="text-[#9B9B94] hover:text-white transition-colors p-0.5 shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            close
          </span>
        </button>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-1" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              className="material-symbols-outlined text-[#FF6B00]"
              style={{
                fontSize: '16px',
                fontVariationSettings: "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20",
              }}
            >
              star
            </span>
          ))}
          <span className="ml-1.5 font-mono text-[10px] font-bold tracking-[0.1em] uppercase text-[#9B9B94]">
            MARKITDOWN COMPANION
          </span>
        </div>

        <div>
          <h3 className="text-[15px] font-bold leading-snug text-white">
            Enjoying MarkItDown?
          </h3>
          <p className="text-xs text-[#C7C7BF] leading-relaxed mt-1">
            Leave a quick review on the {target.storeName} — it takes 15 seconds and helps others find the extension.
          </p>
        </div>

        <a
          href={target.reviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleReviewClick}
          className="w-full inline-flex items-center justify-center gap-1.5 bg-[#FF6B00] text-black border border-[#FF6B00] px-4 py-2.5 text-label-caps hover:bg-white hover:border-white transition-colors duration-150"
        >
          <span>LEAVE A REVIEW</span>
          <span className="material-symbols-outlined" style={{ fontSize: '15px' }} aria-hidden="true">
            open_in_new
          </span>
        </a>
      </div>
    </aside>
  )
}

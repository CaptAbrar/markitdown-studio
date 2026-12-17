import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../context/LanguageContext'
import { fetchConversionStats, submitReview, trackSeoFunnelEvent } from '../lib/api'
import {
  CONVERSION_COMPLETED_EVENT,
  hasUserCompletedConversion,
  markConversionCompleted,
} from '../lib/extensionReviewPrompt'
import { EXTENSION_REVIEW_LINKS } from '../lib/seoConfig'

const MIN_MESSAGE_LEN = 10
const MAX_MESSAGE_LEN = 2000
const REVIEW_STATE_KEY_PREFIX = 'markitdown.review-section.state:'
const userEligibilityCache = new Map() // userId -> boolean

function getReviewStateStorageKey(userId) {
  return `${REVIEW_STATE_KEY_PREFIX}${userId || 'device'}`
}

function readReviewSectionState(userId) {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(getReviewStateStorageKey(userId))
    return value === 'submitted' || value === 'dismissed' ? value : null
  } catch {
    return null
  }
}

function writeReviewSectionState(userId, value) {
  if (typeof window === 'undefined') return
  if (value !== 'submitted' && value !== 'dismissed') return
  try {
    window.localStorage.setItem(getReviewStateStorageKey(userId), value)
  } catch {
    // Ignore storage errors in private or restricted quota modes
  }
}

function formatCountdown(seconds) {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  const rem = seconds % 60
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`
}

function looksLikeConversionPrompt(text) {
  const value = String(text || '').trim()
  if (value.length < 8) return false
  return (
    /\b(please\s+(review|convert|summarize|translate|extract|analyze|rewrite)|convert\s+(this|the|my|file|pdf|doc)\s+(to|into)|pasar\s+.*\s+a\s+(md|markdown)|para\s+subirlo\s+a\s+(claude|chatgpt)|summarize\s+(this|the)|extract\s+(text|data|tables)|act\s+as\s+a|you\s+are\s+a\s+|rfp|curricula)\b/i.test(
      value
    ) || /(حول|لخص|ترجم|استخرج)/.test(value)
  )
}

export default function ReviewSection({ compact = false, forceShow = false }) {
  const { user } = useAuth()
  const { t } = useLanguage()
  const userId = user?.id || ''
  const [eligibleByUser, setEligibleByUser] = useState({})
  const accountEmail = (user?.email || '').trim()
  const rawAccountName = (
    user?.user_metadata?.username ||
    (accountEmail ? accountEmail.split('@')[0] : '') ||
    'MarkItDown User'
  ).trim()
  const accountName = rawAccountName.length >= 2 ? rawAccountName : 'MarkItDown User'

  const cachedEligible = Boolean(
    forceShow ||
      (userId && (eligibleByUser[userId] || userEligibilityCache.get(userId) || hasUserCompletedConversion(userId)))
  )

  useEffect(() => {
    if (!userId || cachedEligible) return undefined
    let active = true

    const handleConversionDone = (event) => {
      const eventUserId = event?.detail?.userId
      if (!eventUserId || eventUserId === userId) {
        userEligibilityCache.set(userId, true)
        if (active) {
          setEligibleByUser((prev) => ({ ...prev, [userId]: true }))
        }
      }
    }

    window.addEventListener(CONVERSION_COMPLETED_EVENT, handleConversionDone)

    if (userEligibilityCache.get(userId) === undefined) {
      fetchConversionStats()
        .then((stats) => {
          const hasAny = Number(stats?.count || 0) > 0
          userEligibilityCache.set(userId, hasAny)
          if (hasAny) {
            markConversionCompleted(userId)
            if (active) {
              setEligibleByUser((prev) => ({ ...prev, [userId]: true }))
            }
          }
        })
        .catch(() => {
          // Leave hidden if stats cannot be verified
        })
    }

    return () => {
      active = false
      window.removeEventListener(CONVERSION_COMPLETED_EVENT, handleConversionDone)
    }
  }, [userId, cachedEligible])

  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('') // Honeypot field for bots
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  const storageUserKey = userId || 'device'
  const [collapsedStateOverrides, setCollapsedStateOverrides] = useState({})
  const [expandedOverrides, setExpandedOverrides] = useState({})

  const collapsedState = collapsedStateOverrides[storageUserKey] ?? readReviewSectionState(userId)
  const isExpanded = forceShow || (expandedOverrides[storageUserKey] ?? !collapsedState)

  const handleDismiss = () => {
    if (collapsedState !== 'submitted') {
      writeReviewSectionState(userId, 'dismissed')
      setCollapsedStateOverrides((prev) => ({ ...prev, [storageUserKey]: 'dismissed' }))
    }
    setExpandedOverrides((prev) => ({ ...prev, [storageUserKey]: false }))
  }

  const handleReopen = () => {
    setExpandedOverrides((prev) => ({ ...prev, [storageUserKey]: true }))
  }

  const formLoadedAtRef = useRef(0)

  useEffect(() => {
    formLoadedAtRef.current = Date.now()
  }, [])

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownSeconds])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || cooldownSeconds > 0) return

    setError(null)
    setSuccessMessage(null)

    const trimmedMessage = message.trim()

    if (!accountEmail) {
      setError('Your signed-in account email could not be loaded. Please refresh and try again.')
      return
    }
    if (trimmedMessage.length < MIN_MESSAGE_LEN) {
      setError(`Please write at least ${MIN_MESSAGE_LEN} characters in your review.`)
      return
    }

    setSubmitting(true)
    try {
      const elapsedMs = formLoadedAtRef.current > 0 ? Math.max(0, Date.now() - formLoadedAtRef.current) : 2000
      const res = await submitReview({
        name: accountName,
        email: accountEmail.toLowerCase(),
        rating: rating > 0 ? rating : null,
        message: trimmedMessage,
        website,
        elapsedMs,
      })

      setMessage('')
      setRating(0)
      setHoveredRating(0)
      writeReviewSectionState(userId, 'submitted')
      setCollapsedStateOverrides((prev) => ({ ...prev, [storageUserKey]: 'submitted' }))
      setExpandedOverrides((prev) => ({ ...prev, [storageUserKey]: true }))
      setSuccessMessage(res?.message || 'Review sent to hello@neosparkx.com. Thank you for your feedback!')
      setCooldownSeconds(120)
      formLoadedAtRef.current = Date.now()
    } catch (err) {
      if (err?.status === 429 && err?.retryAfterSeconds) {
        setCooldownSeconds(err.retryAfterSeconds)
      }
      setError(err?.message || 'Could not send your review right now. Please try again later.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!user || !cachedEligible) {
    return null
  }

  if (!isExpanded && !forceShow) {
    const isSubmitted = collapsedState === 'submitted'
    return (
      <section
        id="review-section-collapsed"
        aria-label={t('review.kicker')}
        className={compact ? 'border-t border-primary p-md' : 'mt-xxl pt-xl border-t border-primary'}
      >
        <div
          className={`border-2 border-primary bg-[#F4F4F0] px-md py-sm flex flex-col sm:flex-row sm:items-center justify-between gap-sm ${
            compact ? '' : 'shadow-[4px_4px_0px_0px_#000]'
          }`}
        >
          <div className="flex items-center gap-xs text-xs font-mono text-primary">
            <span
              className={`material-symbols-outlined shrink-0 ${isSubmitted ? 'text-green-700' : 'text-[#FF6B00]'}`}
              style={{ fontSize: '16px' }}
              aria-hidden="true"
            >
              {isSubmitted ? 'check_circle' : 'rate_review'}
            </span>
            <span className="font-bold">
              {isSubmitted ? t('review.collapsedSubmittedNote') : t('review.collapsedDismissedNote')}
            </span>
          </div>
          <button
            type="button"
            id="review-section-reopen-btn"
            onClick={handleReopen}
            className="inline-flex items-center justify-center gap-1.5 border border-primary bg-white px-sm py-xs text-[11px] font-mono font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }} aria-hidden="true">
              edit_note
            </span>
            {t('review.reopenBtn')}
          </button>
        </div>
      </section>
    )
  }

  return (
    <section
      id="review-section"
      aria-labelledby="review-section-heading"
      className={compact ? 'border-t border-primary p-md' : 'mt-xxl pt-xl border-t border-primary'}
    >
      <div
        className={`border-2 border-primary bg-white p-md md:p-lg ${
          compact ? '' : 'shadow-[6px_6px_0px_0px_#000]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm border-b border-primary pb-md mb-lg">
          <div>
            <div className="text-label-caps text-[#FF6B00] mb-xs">{t('review.kicker')}</div>
            <h2 id="review-section-heading" className="text-headline-md text-primary">
              {t('review.heading')}
            </h2>
            <p className="text-body-md text-secondary mt-xs">
              <strong>{t('review.helperBold')}</strong> {t('review.helperRest')}{' '}
              <a
                href="mailto:hello@neosparkx.com"
                className="font-mono text-primary font-bold underline underline-offset-4 hover:text-[#FF6B00] transition-colors"
              >
                hello@neosparkx.com
              </a>
              .
            </p>
          </div>
          <div className="flex items-center gap-xs shrink-0 self-start sm:self-auto">
            <div className="inline-flex items-center gap-1.5 border border-primary bg-[#F4F4F0] px-2.5 py-1 text-[10px] font-mono font-bold text-primary">
              <span className="material-symbols-outlined" style={{ fontSize: '14px' }} aria-hidden="true">
                verified_user
              </span>
              {t('review.directBadge')}
            </div>
            {!forceShow && (
              <button
                type="button"
                id="review-section-dismiss-btn"
                onClick={handleDismiss}
                className="inline-flex items-center gap-1 border border-primary bg-white px-2.5 py-1 text-[10px] font-mono font-bold text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '14px' }} aria-hidden="true">
                  visibility_off
                </span>
                {t('review.dismissBtn')}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-md border-2 border-primary bg-primary text-on-primary p-sm md:p-md flex items-start justify-between gap-md"
          >
            <div className="flex items-start gap-xs">
              <span className="material-symbols-outlined text-[#FF6B00] shrink-0 mt-0.5" style={{ fontSize: '18px' }}>
                error
              </span>
              <p className="text-sm font-mono">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss review error"
              className="text-on-primary hover:opacity-70 transition-opacity shrink-0"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
            </button>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-md border-2 border-primary bg-[#F4F4F0] text-primary p-sm md:p-md flex items-start justify-between gap-md"
          >
            <div className="flex items-start gap-xs">
              <span className="material-symbols-outlined text-green-700 shrink-0" style={{ fontSize: '20px' }}>
                check_circle
              </span>
              <p className="text-sm font-mono font-bold">{successMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              aria-label="Dismiss confirmation"
              className="text-secondary hover:text-primary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-md" noValidate>
          {/* Hidden honeypot field - traps automated form bots */}
          <div
            aria-hidden="true"
            className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden"
          >
            <label htmlFor="review-website">Website</label>
            <input
              id="review-website"
              name="website"
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div>
              <label htmlFor="review-name" className="text-label-caps text-secondary flex items-center justify-between mb-xs">
                <span>NAME</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-secondary">
                  <span className="material-symbols-outlined" style={{ fontSize: '12px' }} aria-hidden="true">
                    lock
                  </span>
                  ACCOUNT
                </span>
              </label>
              <input
                id="review-name"
                name="name"
                type="text"
                value={accountName}
                readOnly
                disabled
                aria-readonly="true"
                title="Automatically filled from your signed-in account"
                className="w-full border border-outline-variant bg-[#E9E9E3] text-primary/80 px-sm py-sm text-body-md cursor-not-allowed select-none focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="review-email" className="text-label-caps text-secondary flex items-center justify-between mb-xs">
                <span>EMAIL</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-secondary">
                  <span className="material-symbols-outlined" style={{ fontSize: '12px' }} aria-hidden="true">
                    lock
                  </span>
                  ACCOUNT
                </span>
              </label>
              <input
                id="review-email"
                name="email"
                type="email"
                value={accountEmail}
                readOnly
                disabled
                aria-readonly="true"
                title="Automatically filled from your signed-in account"
                className="w-full border border-outline-variant bg-[#E9E9E3] text-primary/80 px-sm py-sm text-body-md cursor-not-allowed select-none focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="text-label-caps text-secondary block mb-xs">RATING</span>
            <div
              className="flex flex-wrap items-center gap-xs"
              role="group"
              aria-label="Rating out of 5"
              onMouseLeave={() => setHoveredRating(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const activeLevel = hoveredRating || rating
                const selected = activeLevel > 0 && star <= activeLevel
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating((prev) => (prev === star ? 0 : star))}
                    onMouseEnter={() => setHoveredRating(star)}
                    disabled={submitting}
                    aria-label={`Rate ${star} out of 5`}
                    aria-pressed={rating === star}
                    className={`h-9 px-3 border border-primary font-mono text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                      selected
                        ? 'bg-primary text-[#FF6B00]'
                        : 'bg-[#F4F4F0] text-secondary hover:border-primary hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }} aria-hidden="true">
                      star
                    </span>
                    {star}
                  </button>
                )
              })}
              <span className="text-xs font-mono text-secondary ml-xs">{rating} / 5</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-xs">
              <label htmlFor="review-message" className="text-label-caps text-secondary">
                {t('review.messageLabel')}
              </label>
              <span className="text-[11px] font-mono text-secondary">
                {message.length} / {MAX_MESSAGE_LEN}
              </span>
            </div>
            <textarea
              id="review-message"
              name="message"
              rows={4}
              required
              minLength={MIN_MESSAGE_LEN}
              maxLength={MAX_MESSAGE_LEN}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('review.placeholder')}
              disabled={submitting}
              className="w-full border border-primary bg-[#F4F4F0] text-primary px-sm py-sm text-body-md resize-y focus:outline-none focus:bg-white focus:ring-1 focus:ring-primary disabled:opacity-60"
            />
            {looksLikeConversionPrompt(message) && (
              <div
                role="status"
                className="mt-xs border border-[#FF6B00] bg-[#FFFBEB] text-primary px-sm py-xs text-xs font-mono flex items-start gap-xs"
              >
                <span className="material-symbols-outlined text-[#FF6B00] shrink-0 mt-0.5" style={{ fontSize: '16px' }} aria-hidden="true">
                  warning
                </span>
                <span>{t('review.promptWarning')}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md pt-xs">
            <p className="text-[11px] font-mono text-secondary">
              {t('review.footerNote')}
            </p>
            <button
              type="submit"
              disabled={submitting || cooldownSeconds > 0 || !accountEmail}
              className="inline-flex items-center justify-center gap-xs bg-primary text-on-primary border-2 border-primary px-lg py-sm text-label-caps hover:bg-[#FF6B00] hover:text-black transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              id="submit-review-btn"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }} aria-hidden="true">
                send
              </span>
              {submitting
                ? t('review.sendingBtn')
                : cooldownSeconds > 0
                  ? `WAIT ${formatCountdown(cooldownSeconds)}`
                  : t('review.sendBtn')}
            </button>
          </div>
        </form>

        {/* MarkItDown Companion Extension Store Review Bar CTA */}
        <div className={`border-t border-primary bg-[#F4F4F0] ${compact ? 'mt-md p-sm' : 'mt-lg p-md'} flex flex-col sm:flex-row sm:items-center justify-between gap-sm`}>
          <div>
            <div className="text-[11px] font-mono font-bold text-[#FF6B00] tracking-wider uppercase">
              {t('review.extKicker')}
            </div>
            <p className="text-xs font-mono text-secondary mt-0.5">
              {t('review.extCopy')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-xs">
            <a
              href={EXTENSION_REVIEW_LINKS.chrome}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackSeoFunnelEvent(
                  'extension_cta_click',
                  typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
                )
              }
              className="inline-flex items-center gap-1.5 border border-primary bg-white px-2.5 py-1.5 text-[11px] font-mono font-bold text-primary hover:bg-primary hover:text-white transition-colors"
            >
              <img src="/chrome.svg" alt="" width="14" height="14" className="w-3.5 h-3.5" />
              CHROME
            </a>
            <a
              href={EXTENSION_REVIEW_LINKS.firefox}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackSeoFunnelEvent(
                  'extension_cta_click',
                  typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
                )
              }
              className="inline-flex items-center gap-1.5 border border-primary bg-white px-2.5 py-1.5 text-[11px] font-mono font-bold text-primary hover:bg-primary hover:text-white transition-colors"
            >
              <img src="/firefox.svg" alt="" width="14" height="14" className="w-3.5 h-3.5" />
              FIREFOX
            </a>
            <a
              href={EXTENSION_REVIEW_LINKS.edge}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackSeoFunnelEvent(
                  'extension_cta_click',
                  typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
                )
              }
              className="inline-flex items-center gap-1.5 border border-primary bg-white px-2.5 py-1.5 text-[11px] font-mono font-bold text-primary hover:bg-primary hover:text-white transition-colors"
            >
              <img src="/edge.svg" alt="" width="14" height="14" className="w-3.5 h-3.5" />
              EDGE
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

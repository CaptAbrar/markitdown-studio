import { EXTENSION_REVIEW_LINKS } from './seoConfig'

export const CONVERSION_COMPLETED_EVENT = 'markitdown:conversion-completed'

const CONVERTED_KEY = 'markitdown.extension-review.converted'
const CONVERTED_USER_KEY_PREFIX = 'markitdown.user-converted:'
const REVIEWED_KEY = 'markitdown.extension-review.completed'
const SESSION_DISMISSED_KEY = 'markitdown.extension-review.session-dismissed'

export function markConversionCompleted(userId) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(CONVERTED_KEY, '1')
    if (userId) {
      localStorage.setItem(`${CONVERTED_USER_KEY_PREFIX}${userId}`, '1')
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  window.dispatchEvent(new CustomEvent(CONVERSION_COMPLETED_EVENT, { detail: { userId: userId || null } }))
}

export function hasCompletedConversion() {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(CONVERTED_KEY) === '1'
  } catch {
    return false
  }
}

export function hasUserCompletedConversion(userId) {
  if (typeof window === 'undefined' || !userId) return false
  try {
    return localStorage.getItem(`${CONVERTED_USER_KEY_PREFIX}${userId}`) === '1'
  } catch {
    return false
  }
}

export function isReviewPromptCompleted() {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(REVIEWED_KEY) === '1'
  } catch {
    return false
  }
}

export function markReviewPromptCompleted() {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(REVIEWED_KEY, '1')
  } catch {
    // Ignore storage errors
  }
}

export function isReviewPromptSessionDismissed() {
  if (typeof window === 'undefined') return false
  try {
    return sessionStorage.getItem(SESSION_DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissReviewPromptForSession() {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(SESSION_DISMISSED_KEY, '1')
  } catch {
    // Ignore storage errors
  }
}

export function detectBrowserExtensionReviewTarget() {
  if (typeof navigator === 'undefined') {
    return {
      browser: 'Chrome',
      storeName: 'Chrome Web Store',
      reviewUrl: EXTENSION_REVIEW_LINKS.chrome,
      icon: '/chrome.svg',
    }
  }

  const ua = navigator.userAgent || ''

  if (/\bEdg(?:A|iOS)?\//i.test(ua)) {
    return {
      browser: 'Edge',
      storeName: 'Edge Add-ons Store',
      reviewUrl: EXTENSION_REVIEW_LINKS.edge,
      icon: '/edge.svg',
    }
  }

  if (/\b(?:Firefox|FxiOS)\//i.test(ua)) {
    return {
      browser: 'Firefox',
      storeName: 'Firefox Add-ons',
      reviewUrl: EXTENSION_REVIEW_LINKS.firefox,
      icon: '/firefox.svg',
    }
  }

  return {
    browser: 'Chrome',
    storeName: 'Chrome Web Store',
    reviewUrl: EXTENSION_REVIEW_LINKS.chrome,
    icon: '/chrome.svg',
  }
}

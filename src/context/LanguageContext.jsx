import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  LOCALE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  detectBrowserLocale,
  localeFromCountry,
  normalizeLocaleCode,
  resolveInitialLocale,
  translateKey,
} from '../lib/i18n'
import { getApiBaseUrl } from '../lib/desktopAuth'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const initial = useMemo(() => resolveInitialLocale(), [])
  const [locale, setLocaleState] = useState(initial.locale)
  const [isAuto, setIsAuto] = useState(initial.isAuto)
  const [detectedCountry, setDetectedCountry] = useState(initial.country)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }, [locale])

  // On Desktop (or when SSR <meta name="x-cf-country"> is absent), fetch Cloudflare Edge country once
  useEffect(() => {
    if (detectedCountry) return undefined
    let active = true
    const baseUrl = getApiBaseUrl()
    fetch(`${baseUrl}/api/geo`, { method: 'GET' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.country) return
        const cc = String(data.country).trim().toUpperCase()
        if (!/^[A-Z]{2}$/.test(cc)) return
        setDetectedCountry(cc)
        if (isAuto) {
          const regionLocale = localeFromCountry(cc)
          if (regionLocale) {
            setLocaleState(regionLocale)
          }
        }
      })
      .catch(() => {
        // Non-fatal: browser language / default English stays active
      })
    return () => {
      active = false
    }
  }, [detectedCountry, isAuto])

  const setLocale = useCallback((nextCode) => {
    const clean = normalizeLocaleCode(nextCode) || 'en'
    setLocaleState(clean)
    setIsAuto(false)
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, clean)
    } catch {
      // Ignore storage errors
    }
  }, [])

  const resetToAuto = useCallback(() => {
    try {
      localStorage.removeItem(LOCALE_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
    setIsAuto(true)
    const next = localeFromCountry(detectedCountry) || detectBrowserLocale() || 'en'
    setLocaleState(next)
  }, [detectedCountry])

  const t = useCallback((key) => translateKey(locale, key), [locale])

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      resetToAuto,
      isAuto,
      detectedCountry,
      t,
      languages: SUPPORTED_LANGUAGES,
    }),
    [locale, setLocale, resetToAuto, isAuto, detectedCountry, t]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    return {
      locale: 'en',
      setLocale: () => {},
      resetToAuto: () => {},
      isAuto: true,
      detectedCountry: '',
      t: (key) => translateKey('en', key),
      languages: SUPPORTED_LANGUAGES,
    }
  }
  return ctx
}

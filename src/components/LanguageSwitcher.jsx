import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'

export default function LanguageSwitcher({ inverted = false, compact = false }) {
  const { locale, setLocale, resetToAuto, isAuto, detectedCountry, t, languages } = useLanguage()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const current = languages.find((l) => l.code === locale) || languages[0]

  useEffect(() => {
    if (!open) return undefined
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('lang.buttonTitle')}: ${current.nativeName}`}
        title={`${t('lang.buttonTitle')} (${current.nativeName})`}
        id="language-switcher-btn"
        className={`inline-flex items-center gap-1.5 border font-mono text-xs font-bold tracking-wider uppercase transition-colors cursor-pointer ${
          compact ? 'h-[34px] px-2' : 'h-[38px] px-2.5'
        } ${
          inverted
            ? 'border-[#454545] bg-[#1a1a1a] text-[#F4F4F0] hover:bg-[#F4F4F0] hover:text-black'
            : 'border-primary bg-white text-primary hover:bg-primary hover:text-on-primary'
        }`}
      >
        <span className="material-symbols-outlined" style={{ fontSize: '16px' }} aria-hidden="true">
          language
        </span>
        <span>{current.short}</span>
        <span className="material-symbols-outlined" style={{ fontSize: '14px' }} aria-hidden="true">
          {open ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('lang.buttonTitle')}
          className="absolute right-0 mt-1.5 w-52 border-2 border-black bg-white text-black shadow-[4px_4px_0px_0px_#000] z-[70]"
        >
          <div className="border-b border-black bg-[#F4F4F0] px-3 py-2 flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-700">
              LANGUAGE
            </span>
            {detectedCountry && (
              <span className="font-mono text-[9px] font-bold uppercase bg-white border border-black px-1.5 py-0.5 text-black">
                {t('lang.regionDetected')}: {detectedCountry}
              </span>
            )}
          </div>

          <ul className="py-1">
            {languages.map((lang) => {
              const active = lang.code === locale
              return (
                <li key={lang.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setLocale(lang.code)
                      setOpen(false)
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs font-mono transition-colors cursor-pointer ${
                      active
                        ? 'bg-black text-white font-bold'
                        : 'bg-white text-black hover:bg-[#FDF4EB]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`text-[10px] px-1 py-0.5 border ${
                          active
                            ? 'border-[#FF6B00] bg-[#FF6B00] text-black font-bold'
                            : 'border-black bg-[#F4F4F0] text-black'
                        }`}
                      >
                        {lang.short}
                      </span>
                      <span>{lang.nativeName}</span>
                    </span>
                    {active && (
                      <span className="material-symbols-outlined text-[#FF6B00]" style={{ fontSize: '15px' }}>
                        check
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="border-t border-black bg-[#F4F4F0] p-1.5">
            <button
              type="button"
              onClick={() => {
                resetToAuto()
                setOpen(false)
              }}
              className={`w-full px-2 py-1.5 text-left text-[10px] font-mono font-bold uppercase flex items-center justify-between transition-colors cursor-pointer ${
                isAuto ? 'text-[#FF6B00]' : 'text-neutral-700 hover:text-black'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                  public
                </span>
                {t('lang.autoDetect')}
              </span>
              {isAuto && <span>ON</span>}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

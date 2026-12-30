import { useState } from 'react'
import { EXTENSION_LINKS } from '../lib/seoConfig'
import { useLanguage } from '../context/LanguageContext'

function GitHubIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.03 11.03 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.12 3.05.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

export default function OpenSourceNewsflashBanner() {
  const [dismissed, setDismissed] = useState(false)
  const { t } = useLanguage()

  if (dismissed) return null

  return (
    <aside
      role="status"
      aria-label="Open-source release announcement"
      className="w-full shrink-0 bg-[#FFE8D6] text-primary border-b border-primary px-md py-1"
    >
      <div className="max-w-[1120px] mx-auto flex items-center justify-between gap-2 min-h-[24px]">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-2 gap-y-0.5 min-w-0">
          <span className="inline-flex items-center gap-1 bg-black text-[#FF6B00] border border-black px-1.5 py-[1px] font-mono text-[10px] leading-tight font-bold tracking-[0.12em] uppercase shrink-0">
            <span className="w-1.5 h-1.5 bg-[#FF6B00] animate-pulse shrink-0" aria-hidden="true" />
            {t('ossNewsflash.badge')}
          </span>
          <p className="text-xs font-mono text-black leading-tight truncate">
            <strong className="font-bold">{t('ossNewsflash.headline')}</strong>{' '}
            <span className="hidden md:inline">{t('ossNewsflash.message')} </span>
            <a
              href={EXTENSION_LINKS.githubRepo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-black hover:text-[#FF6B00] transition-colors whitespace-nowrap"
            >
              <GitHubIcon />
              <span className="underline decoration-2 underline-offset-2">{t('ossNewsflash.cta')}</span>
              <span
                className="material-symbols-outlined shrink-0"
                style={{ fontSize: '13px' }}
                aria-hidden="true"
              >
                open_in_new
              </span>
            </a>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss open-source newsflash"
          className="text-black hover:text-[#FF6B00] transition-colors p-0.5 shrink-0"
        >
          <span className="material-symbols-outlined block" style={{ fontSize: '16px' }}>
            close
          </span>
        </button>
      </div>
    </aside>
  )
}

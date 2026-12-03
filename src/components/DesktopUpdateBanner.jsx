import { useState } from 'react'
import { EXTENSION_LINKS, openMicrosoftStore } from '../lib/seoConfig'
import { useLanguage } from '../context/LanguageContext'

export default function DesktopUpdateBanner() {
  const [dismissed, setDismissed] = useState(false)
  const { t } = useLanguage()

  if (dismissed) return null

  return (
    <div
      role="status"
      aria-label="Desktop app update notice"
      className="w-full shrink-0 bg-[#E7F0FF] text-primary border-b border-primary px-md py-2"
    >
      <div className="max-w-[1120px] mx-auto flex items-center justify-between gap-sm">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <span className="inline-flex items-center gap-1 bg-[#0A66FF] text-white border border-black px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] uppercase shrink-0">
            <span className="material-symbols-outlined" style={{ fontSize: '13px' }} aria-hidden="true">
              system_update_alt
            </span>
            {t('banner.tag')}
          </span>
          <p className="text-xs sm:text-[13px] font-mono text-primary leading-snug">
            {t('banner.prefix')}{' '}
            <a
              href={EXTENSION_LINKS.microsoftStore}
              target="_blank"
              rel="noopener noreferrer"
              onClick={openMicrosoftStore}
              title="Download MarkItDown Desktop from Microsoft Store"
              className="font-bold text-[#0A66FF] hover:text-black transition-colors"
            >
              <span className="underline decoration-2 underline-offset-4">{t('banner.link')}</span>
              <span
                className="material-symbols-outlined align-middle ml-0.5"
                style={{ fontSize: '14px' }}
                aria-hidden="true"
              >
                open_in_new
              </span>
            </a>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss desktop update notice"
          className="text-secondary hover:text-primary transition-colors p-0.5 shrink-0"
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
        </button>
      </div>
    </div>
  )
}

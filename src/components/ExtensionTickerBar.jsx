import { EXTENSION_LINKS } from '../lib/seoConfig'
import { trackSeoFunnelEvent } from '../lib/api'
import { useLanguage } from '../context/LanguageContext'

function detectBrowserExtensionTarget() {
  if (typeof navigator === 'undefined') {
    return {
      browser: 'Chrome',
      storeName: 'Chrome Web Store',
      url: EXTENSION_LINKS.chrome,
      icon: '/chrome.svg',
    }
  }

  const ua = navigator.userAgent || ''

  if (/\bEdg(?:A|iOS)?\//i.test(ua)) {
    return {
      browser: 'Edge',
      storeName: 'Edge Add-ons Store',
      url: EXTENSION_LINKS.edge,
      icon: '/edge.svg',
    }
  }

  if (/\b(?:Firefox|FxiOS)\//i.test(ua)) {
    return {
      browser: 'Firefox',
      storeName: 'Firefox Add-ons',
      url: EXTENSION_LINKS.firefox,
      icon: '/firefox.svg',
    }
  }

  return {
    browser: 'Chrome',
    storeName: 'Chrome Web Store',
    url: EXTENSION_LINKS.chrome,
    icon: '/chrome.svg',
  }
}

export default function ExtensionTickerBar() {
  const { t } = useLanguage()
  const target = detectBrowserExtensionTarget()

  const items = [
    {
      headline: t('ticker.h1'),
      copy: t('ticker.c1'),
      cta: `${target.storeName}`,
    },
    {
      headline: t('ticker.h2'),
      copy: t('ticker.c2'),
      cta: `${target.browser}`,
    },
    {
      headline: t('ticker.h3'),
      copy: t('ticker.c3'),
      cta: `${target.storeName}`,
    },
    {
      headline: t('ticker.h4'),
      copy: t('ticker.c4'),
      cta: `${target.storeName}`,
    },
  ]

  const renderGroup = (isDuplicate = false) => (
    <div
      className="flex items-center shrink-0"
      aria-hidden={isDuplicate ? 'true' : undefined}
    >
      {items.map((item, index) => (
        <a
          key={`${isDuplicate ? 'dup' : 'orig'}-${index}`}
          href={target.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackSeoFunnelEvent(
              'extension_cta_click',
              typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
            )
          }
          tabIndex={isDuplicate ? -1 : undefined}
          className="group inline-flex items-center gap-2.5 pl-4 pr-10 text-xs font-mono text-white transition-colors whitespace-nowrap shrink-0"
        >
          <span className="w-1.5 h-1.5 bg-[#FF6B00] shrink-0" aria-hidden="true" />
          <span className="font-bold tracking-wider text-[#FF6B00]">{item.headline}</span>
          <span className="text-neutral-200 group-hover:text-white transition-colors">{item.copy}</span>
          <span className="inline-flex items-center gap-1 font-bold text-white group-hover:text-[#FF6B00] transition-colors">
            <span className="underline underline-offset-4">{item.cta}</span>
            <span
              className="material-symbols-outlined shrink-0"
              style={{ fontSize: '14px' }}
              aria-hidden="true"
            >
              open_in_new
            </span>
          </span>
        </a>
      ))}
    </div>
  )

  return (
    <aside
      aria-label={`MarkItDown Companion browser extension on ${target.storeName}`}
      className="extension-ticker w-full h-[36px] bg-black text-white border-b border-primary flex items-center overflow-hidden select-none"
    >
      <a
        href={target.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackSeoFunnelEvent(
            'extension_cta_click',
            typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
          )
        }
        className="relative z-10 shrink-0 h-full bg-[#FF6B00] text-black border-r-2 border-black px-3 sm:px-4 flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.12em] uppercase hover:bg-white transition-colors"
        title={`Install MarkItDown Companion from ${target.storeName}`}
      >
        <span className="w-2 h-2 bg-black animate-pulse shrink-0" aria-hidden="true" />
        <span className="bg-white border border-black p-[2px] inline-flex items-center justify-center shrink-0">
          <img
            src={target.icon}
            alt=""
            width="14"
            height="14"
            className="w-[14px] h-[14px]"
          />
        </span>
        <span className="hidden sm:inline">{t('ticker.extension')}</span>
        <span className="sm:hidden">{t('ticker.addon')}</span>
      </a>

      <div className="flex-1 min-w-0 overflow-hidden h-full flex items-center">
        <div className="extension-ticker-track">
          {renderGroup(false)}
          {renderGroup(true)}
        </div>
      </div>
    </aside>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { fetchSeoPage, trackSeoFunnelEvent } from '../lib/api'
import { EXTENSION_LINKS, openMicrosoftStore } from '../lib/seoConfig'
import { buildDynamicRouteSEO } from '../lib/dynamicSeo'
import { useSEO } from '../hooks/useSEO'
import AuthenticatedConverterWidget from '../components/AuthenticatedConverterWidget'
import MicrosoftStoreBadge from '../components/MicrosoftStoreBadge'
import NotFoundPage from './NotFoundPage'

function readEmbeddedDynamicPage(expectedPath) {
  try {
    const el = document.getElementById('__GROWTH_DATA__')
    if (!el?.textContent) return null
    const parsed = JSON.parse(el.textContent)
    if (parsed?.kind === 'dynamic-page' && parsed?.page?.path === expectedPath) {
      return parsed
    }
  } catch {
    return null
  }
  return null
}

function WindowsDesktopFunnelCard({ formatName, accept, pathname }) {
  return (
    <div className="border-2 border-black bg-white p-6 shadow-[6px_6px_0px_0px_#000] space-y-5">
      <div className="border-b border-black pb-3 flex items-center justify-between gap-2">
        <span className="text-code-md font-bold uppercase tracking-wider">
          [ OFFLINE DESKTOP {formatName} ENGINE ]
        </span>
        <span className="text-[10px] font-mono bg-[#0A66FF] text-white px-2 py-0.5">WINDOWS 10/11</span>
      </div>
      <p className="text-sm text-neutral-800 leading-relaxed">
        Converting <strong>{accept || formatName}</strong> files requires native offline Tesseract OCR,
        FFmpeg audio decoding, or full archive unpacking that browsers cannot run safely at scale.
        MarkItDown Desktop bundles everything offline with zero Python setup.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={EXTENSION_LINKS.microsoftStore}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            trackSeoFunnelEvent('windows_cta_click', pathname)
            openMicrosoftStore(e)
          }}
          className="inline-flex items-center gap-2 bg-black text-white border border-black px-4 py-2.5 text-label-caps hover:bg-[#FF6B00] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
          MICROSOFT STORE (FREE)
        </a>
        <Link
          to="/download/windows"
          onClick={() => trackSeoFunnelEvent('windows_cta_click', pathname)}
          className="inline-flex items-center gap-2 bg-[#F4F4F0] text-black border border-black px-4 py-2.5 text-label-caps hover:bg-black hover:text-white transition-colors"
        >
          DIRECT .EXE INSTALLER
        </Link>
      </div>
      <div className="pt-2">
        <MicrosoftStoreBadge />
      </div>
    </div>
  )
}

function ExtensionFunnelCard({ pathname }) {
  return (
    <div className="border-2 border-black bg-[#FDF4EB] p-6 shadow-[6px_6px_0px_0px_#000] space-y-5">
      <div className="border-b border-black pb-3 flex items-center justify-between gap-2">
        <span className="text-code-md font-bold uppercase tracking-wider">
          [ MARKITDOWN COMPANION EXTENSION ]
        </span>
        <span className="text-[10px] font-mono bg-[#FF6B00] text-black font-bold px-2 py-0.5">
          CHROME · FIREFOX · EDGE
        </span>
      </div>
      <p className="text-sm text-neutral-800 leading-relaxed">
        Track live <code className="font-mono text-xs bg-white border border-black px-1">o200k_base</code> tokens
        and export full ChatGPT, Claude, Gemini, DeepSeek, and Grok threads to clean Markdown or PDF — 100% locally.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={EXTENSION_LINKS.chrome}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
          className="inline-flex items-center gap-2 border-2 border-black bg-white px-4 py-2.5 text-xs font-mono font-bold hover:bg-black hover:text-white transition-colors"
        >
          <img src="/chrome.svg" alt="" width="16" height="16" className="w-4 h-4" />
          ADD TO CHROME
        </a>
        <a
          href={EXTENSION_LINKS.firefox}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
          className="inline-flex items-center gap-2 border-2 border-black bg-white px-4 py-2.5 text-xs font-mono font-bold hover:bg-black hover:text-white transition-colors"
        >
          <img src="/firefox.svg" alt="" width="16" height="16" className="w-4 h-4" />
          ADD TO FIREFOX
        </a>
        <a
          href={EXTENSION_LINKS.edge}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
          className="inline-flex items-center gap-2 border-2 border-black bg-white px-4 py-2.5 text-xs font-mono font-bold hover:bg-black hover:text-white transition-colors"
        >
          <img src="/edge.svg" alt="" width="16" height="16" className="w-4 h-4" />
          ADD TO EDGE
        </a>
        <Link
          to="/ai-chat-export"
          onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
          className="inline-flex items-center gap-2 bg-black text-white border border-black px-4 py-2.5 text-xs font-mono font-bold hover:bg-[#FF6B00] hover:text-black transition-colors"
        >
          EXTENSION OVERVIEW →
        </Link>
      </div>
    </div>
  )
}

function RelatedBlock({ related, pathname }) {
  return (
    <section className="bg-white px-6 py-14 border-t border-black">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-headline-md text-black">Explore More Converters &amp; Playbooks</h2>
          <Link to="/resources" className="text-label-caps underline hover:text-[#FF6B00]">
            ALL RESOURCES →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(related || []).map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="border border-black bg-[#F4F4F0] p-4 hover:bg-black hover:text-white transition-colors group"
            >
              <div className="text-label-caps text-[#FF6B00] mb-1">{item.category.toUpperCase()}</div>
              <div className="font-bold text-base mb-1">{item.shortLabel || item.title}</div>
              <p className="text-xs text-neutral-600 group-hover:text-neutral-300 line-clamp-2">
                {item.description}
              </p>
            </Link>
          ))}
          <Link
            to="/ai-chat-export"
            onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
            className="border border-black bg-[#FDF4EB] p-4 hover:bg-black hover:text-white transition-colors group"
          >
            <div className="text-label-caps text-[#FF6B00] mb-1">COMPANION EXTENSION</div>
            <div className="font-bold text-base mb-1">Export AI Chats &amp; Live Tokens</div>
            <p className="text-xs text-neutral-600 group-hover:text-neutral-300">
              Chrome, Firefox &amp; Edge extension for ChatGPT, Claude, Gemini, DeepSeek &amp; Grok.
            </p>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default function DynamicSeoPage() {
  const { pathname } = useLocation()
  const { slug } = useParams()
  const category = pathname.split('/')[1]

  const embedded = readEmbeddedDynamicPage(pathname)
  const [fetched, setFetched] = useState(null)

  useEffect(() => {
    if (embedded) return
    let active = true
    fetchSeoPage(category, slug)
      .then((data) => {
        if (!active) return
        if (!data?.page) {
          setFetched({ path: pathname, notFound: true, page: null, related: [] })
        } else {
          setFetched({
            path: pathname,
            notFound: false,
            page: data.page,
            related: Array.isArray(data.related) ? data.related : [],
          })
        }
      })
      .catch(() => {
        if (active) setFetched({ path: pathname, notFound: true, page: null, related: [] })
      })
    return () => {
      active = false
    }
  }, [category, slug, pathname, embedded])

  const state = embedded
    ? { loading: false, notFound: false, page: embedded.page, related: embedded.related || [] }
    : fetched?.path === pathname
      ? { loading: false, notFound: fetched.notFound, page: fetched.page, related: fetched.related }
      : { loading: true, notFound: false, page: null, related: [] }

  const seoPayload = useMemo(() => {
    if (!state.page) return {}
    return buildDynamicRouteSEO(state.page, state.related)
  }, [state.page, state.related])

  useSEO(
    state.page
      ? {
          title: seoPayload.title,
          description: seoPayload.description,
          keywords: seoPayload.keywords,
          canonical: seoPayload.canonical,
          robots: seoPayload.robots || 'index, follow',
          ogType: seoPayload.ogType,
          schemas: seoPayload.schemas,
        }
      : state.notFound
        ? { robots: 'noindex, nofollow' }
        : {}
  )

  if (state.loading) {
    return (
      <main className="flex-grow bg-[#F4F4F0] px-6 py-20 flex items-center justify-center">
        <div className="border-2 border-black bg-white px-6 py-4 font-mono text-sm font-bold shadow-[4px_4px_0px_0px_#000]">
          LOADING RESOURCE...
        </div>
      </main>
    )
  }

  if (state.notFound || !state.page) {
    return <NotFoundPage />
  }

  const page = state.page

  if (page.category === 'convert') {
    return (
      <main className="flex-grow bg-[#F4F4F0] text-primary">
        <section className="border-b border-black bg-white px-6 py-12 md:py-16">
          <div className="max-w-6xl mx-auto">
            <nav aria-label="Breadcrumb" className="text-label-caps text-secondary mb-6 flex items-center gap-2">
              <Link to="/" className="hover:text-primary">HOME</Link>
              <span>/</span>
              <Link to="/resources" className="hover:text-primary">RESOURCES</Link>
              <span>/</span>
              <span className="text-primary">{page.shortLabel.toUpperCase()}</span>
            </nav>

            <div className="grid lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7 space-y-6">
                <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0] text-black">
                  [ {page.badge} · {page.converterSupportedInBrowser ? '100% LOCAL IN BROWSER' : 'OFFLINE DESKTOP ENGINE'} ]
                </div>
                <h1 className="text-display-lg-mobile md:text-5xl font-bold leading-tight text-black">
                  {page.h1}
                </h1>
                <p className="text-body-lg text-neutral-700 leading-relaxed max-w-2xl">{page.subtitle}</p>
                <div className="grid sm:grid-cols-3 border border-black bg-[#F4F4F0]">
                  <div className="p-4 border-b sm:border-b-0 sm:border-r border-black">
                    <div className="text-[10px] font-mono font-bold text-neutral-600 uppercase">PRIVACY</div>
                    <div className="text-headline-md font-mono font-bold text-green-700">Zero Uploads</div>
                  </div>
                  <div className="p-4 border-b sm:border-b-0 sm:border-r border-black">
                    <div className="text-[10px] font-mono font-bold text-neutral-600 uppercase">COST</div>
                    <div className="text-headline-md font-mono font-bold text-black">100% Free</div>
                  </div>
                  <div className="p-4">
                    <div className="text-[10px] font-mono font-bold text-neutral-600 uppercase">ENGINE</div>
                    <div className="text-headline-md font-mono font-bold text-[#FF6B00]">
                      {page.converterSupportedInBrowser ? 'Browser Local' : 'Windows OCR'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                {page.converterSupportedInBrowser ? (
                  <AuthenticatedConverterWidget
                    accept={page.accept}
                    formatName={page.formatName}
                    pathname={pathname}
                  />
                ) : (
                  <WindowsDesktopFunnelCard
                    formatName={page.formatName}
                    accept={page.accept}
                    pathname={pathname}
                  />
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-black bg-[#F4F4F0] px-6 py-16">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 items-start">
            <div className="space-y-6">
              <h2 className="text-headline-lg text-black">How This Workflow Works</h2>
              <p className="text-body-md text-neutral-800 leading-relaxed">{page.engineDetail}</p>
              <p className="text-body-md text-neutral-700 leading-relaxed">{page.tokenWhy}</p>
              <div className="border border-black bg-white p-5 space-y-3">
                <h3 className="text-label-caps text-black">STEP-BY-STEP WORKFLOW</h3>
                <ol className="space-y-3">
                  {(page.steps || []).map((step, idx) => (
                    <li key={step.name} className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-black text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-bold text-sm text-black">{step.name}</div>
                        <p className="text-sm text-neutral-700">{step.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="border-2 border-black bg-white p-6 shadow-[6px_6px_0px_0px_#000]">
              <div className="flex items-center justify-between border-b border-black pb-3 mb-4">
                <span className="text-label-caps text-black">EXAMPLE OUTPUT</span>
                <span className="text-xs font-mono text-neutral-600">{page.sampleInputName}</span>
              </div>
              <pre className="bg-[#F4F4F0] border border-black p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
                <code>{page.sampleMarkdown}</code>
              </pre>
            </div>
          </div>
        </section>

        <section className="border-b border-black bg-white px-6 py-16">
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-6">
            {(page.highlights || []).map((item) => (
              <div key={item.title} className="border border-black bg-[#F4F4F0] p-6 shadow-[4px_4px_0px_0px_#000]">
                <h3 className="text-headline-md text-black mb-2">{item.title}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#F4F4F0] px-6 py-16">
          <div className="max-w-4xl mx-auto space-y-4">
            <h2 className="text-headline-lg text-black mb-6">Frequently Asked Questions</h2>
            {(page.faqs || []).map((faq) => (
              <div key={faq.q} className="border border-black bg-white p-6">
                <h3 className="text-headline-md text-black mb-2">{faq.q}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        <RelatedBlock related={state.related} pathname={pathname} />
      </main>
    )
  }

  if (page.category === 'guides') {
    return (
      <main className="flex-grow bg-[#F4F4F0] text-primary">
        <section className="border-b border-black bg-white px-6 py-12 md:py-16">
          <div className="max-w-4xl mx-auto space-y-6">
            <nav aria-label="Breadcrumb" className="text-label-caps text-secondary flex items-center gap-2">
              <Link to="/" className="hover:text-primary">HOME</Link>
              <span>/</span>
              <Link to="/resources" className="hover:text-primary">RESOURCES</Link>
              <span>/</span>
              <span className="text-primary">GUIDE</span>
            </nav>
            <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0]">
              [ {page.badge} ]
            </div>
            <h1 className="text-display-lg-mobile md:text-5xl font-bold leading-tight text-black">
              {page.h1}
            </h1>
            <p className="text-body-lg text-neutral-700 leading-relaxed">{page.subtitle}</p>

            <div className="border-2 border-black bg-[#FDF4EB] p-6 shadow-[4px_4px_0px_0px_#000] space-y-3">
              <div className="text-label-caps text-[#FF6B00]">TL;DR &amp; KEY TAKEAWAYS</div>
              <p className="text-sm text-neutral-900 font-medium leading-relaxed">{page.tldr}</p>
              <ul className="space-y-1.5 pt-2">
                {(page.keyTakeaways || []).map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-neutral-800">
                    <span className="font-mono font-bold text-[#FF6B00]">→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="border-b border-black bg-[#F4F4F0] px-6 py-14">
          <div className="max-w-4xl mx-auto space-y-8">
            {(page.sections || []).map((sec) => (
              <article key={sec.heading} className="border border-black bg-white p-6 md:p-8 space-y-4">
                <h2 className="text-headline-lg text-black">{sec.heading}</h2>
                <p className="text-body-md text-neutral-800 leading-relaxed whitespace-pre-line">{sec.body}</p>
                {sec.code && (
                  <pre className="bg-[#F4F4F0] border border-black p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                    <code>{sec.code}</code>
                  </pre>
                )}
              </article>
            ))}

            {page.funnelTarget === 'extension' ? (
              <div className="border-2 border-black bg-white p-6 shadow-[6px_6px_0px_0px_#000] space-y-4">
                <div className="text-label-caps text-[#FF6B00]">MARKITDOWN COMPANION EXTENSION</div>
                <h2 className="text-headline-md text-black">
                  Track Context Tokens Live &amp; Export AI Chats Locally
                </h2>
                <p className="text-sm text-neutral-700">
                  Install the free MarkItDown Companion on Chrome, Firefox, or Edge for real-time o200k_base token
                  gauges and 1-click Markdown or PDF exports on ChatGPT, Claude, Gemini, DeepSeek, and Grok.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={EXTENSION_LINKS.chrome}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
                    className="bg-black text-white px-4 py-2.5 text-label-caps border border-black hover:bg-[#FF6B00]"
                  >
                    CHROME WEB STORE
                  </a>
                  <a
                    href={EXTENSION_LINKS.firefox}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
                    className="bg-white text-black px-4 py-2.5 text-label-caps border border-black hover:bg-black hover:text-white"
                  >
                    FIREFOX ADD-ONS
                  </a>
                  <a
                    href={EXTENSION_LINKS.edge}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackSeoFunnelEvent('extension_cta_click', pathname)}
                    className="bg-white text-black px-4 py-2.5 text-label-caps border border-black hover:bg-black hover:text-white"
                  >
                    MICROSOFT EDGE
                  </a>
                </div>
              </div>
            ) : page.funnelTarget === 'windows' ? (
              <WindowsDesktopFunnelCard formatName="OCR & AUDIO" accept="Images, Audio, ZIP, MSG" pathname={pathname} />
            ) : (
              <AuthenticatedConverterWidget
                accept=".pdf,.docx,.pptx,.xlsx,.csv,.epub,.html"
                formatName="DOCUMENT"
                pathname={pathname}
                compactTitle="[ TRY IT RIGHT NOW — ZERO UPLOAD ]"
              />
            )}
          </div>
        </section>

        <section className="bg-white px-6 py-14">
          <div className="max-w-4xl mx-auto space-y-4">
            <h2 className="text-headline-lg text-black mb-6">Frequently Asked Questions</h2>
            {(page.faqs || []).map((faq) => (
              <div key={faq.q} className="border border-black bg-[#F4F4F0] p-6">
                <h3 className="text-headline-md text-black mb-2">{faq.q}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        <RelatedBlock related={state.related} pathname={pathname} />
      </main>
    )
  }

  // Compare layout
  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary">
      <section className="border-b border-black bg-white px-6 py-12 md:py-16">
        <div className="max-w-5xl mx-auto space-y-6">
          <nav aria-label="Breadcrumb" className="text-label-caps text-secondary flex items-center gap-2">
            <Link to="/" className="hover:text-primary">HOME</Link>
            <span>/</span>
            <Link to="/resources" className="hover:text-primary">RESOURCES</Link>
            <span>/</span>
            <span className="text-primary">COMPARISON</span>
          </nav>
          <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0]">
            [ {page.badge} · HONEST COMPARISON ]
          </div>
          <h1 className="text-display-lg-mobile md:text-5xl font-bold leading-tight text-black">
            {page.h1}
          </h1>
          <p className="text-body-lg text-neutral-700 leading-relaxed">{page.subtitle}</p>
          <div className="border-2 border-black bg-[#F4F4F0] p-6 shadow-[4px_4px_0px_0px_#000]">
            <div className="text-label-caps text-[#FF6B00] mb-2">QUICK VERDICT</div>
            <p className="text-body-md text-black leading-relaxed">{page.verdictSummary}</p>
          </div>
        </div>
      </section>

      <section className="border-b border-black bg-[#F4F4F0] px-6 py-14">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="border-2 border-black bg-white overflow-x-auto shadow-[6px_6px_0px_0px_#000]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-black bg-black text-white font-mono text-xs uppercase">
                  <th className="p-4">Feature</th>
                  <th className="p-4">MarkItDown</th>
                  <th className="p-4">{page.competitorName}</th>
                </tr>
              </thead>
              <tbody>
                {(page.comparisonRows || []).map((row) => (
                  <tr key={row.feature} className="border-b border-black text-sm">
                    <td className="p-4 font-bold text-black">{row.feature}</td>
                    <td className="p-4 text-neutral-800">{row.markitdown}</td>
                    <td className="p-4 text-neutral-700">{row.competitor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="border-2 border-black bg-white p-6 space-y-3">
              <div className="text-label-caps text-green-700">CHOOSE MARKITDOWN WHEN</div>
              <ul className="space-y-2 text-sm text-neutral-800">
                {(page.whenToChooseMarkItDown || []).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="font-mono font-bold text-green-700">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-2 border-black bg-white p-6 space-y-3">
              <div className="text-label-caps text-neutral-700">
                CHOOSE {page.competitorName.toUpperCase()} WHEN
              </div>
              <ul className="space-y-2 text-sm text-neutral-700">
                {(page.whenToChooseCompetitor || []).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="font-mono font-bold text-black">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-6">
            {(page.deepDiveSections || []).map((sec) => (
              <article key={sec.heading} className="border border-black bg-white p-6 space-y-3">
                <h2 className="text-headline-md text-black">{sec.heading}</h2>
                <p className="text-body-md text-neutral-800 leading-relaxed whitespace-pre-line">{sec.body}</p>
              </article>
            ))}
          </div>

          {page.funnelTarget === 'windows' ? (
            <WindowsDesktopFunnelCard
              formatName={page.shortLabel || 'OCR & DOCUMENT'}
              accept="PDF, Scanned Images, Office, Audio & Archives"
              pathname={pathname}
            />
          ) : page.funnelTarget === 'extension' ? (
            <ExtensionFunnelCard pathname={pathname} />
          ) : (
            <AuthenticatedConverterWidget
              accept=".pdf,.docx,.pptx,.xlsx,.csv,.epub,.html"
              formatName="DOCUMENT"
              pathname={pathname}
              compactTitle="[ TEST MARKITDOWN LOCALLY IN YOUR BROWSER ]"
            />
          )}
        </div>
      </section>

      <section className="bg-white px-6 py-14">
        <div className="max-w-4xl mx-auto space-y-4">
          <h2 className="text-headline-lg text-black mb-6">Frequently Asked Questions</h2>
          {(page.faqs || []).map((faq) => (
            <div key={faq.q} className="border border-black bg-[#F4F4F0] p-6">
              <h3 className="text-headline-md text-black mb-2">{faq.q}</h3>
              <p className="text-body-md text-neutral-700 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      <RelatedBlock related={state.related} pathname={pathname} />
    </main>
  )
}

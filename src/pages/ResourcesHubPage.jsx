import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchSeoIndex } from '../lib/api'
import { FORMAT_PAGE_LIST } from '../lib/seoConfig'
import { buildResourcesHubSEO } from '../lib/dynamicSeo'
import { useSEO } from '../hooks/useSEO'

function readEmbeddedResourcesIndex() {
  try {
    const el = document.getElementById('__GROWTH_DATA__')
    if (!el?.textContent) return null
    const parsed = JSON.parse(el.textContent)
    if (parsed?.kind === 'resources-index' && Array.isArray(parsed.pages)) {
      return parsed.pages
    }
  } catch {
    return null
  }
  return null
}

export default function ResourcesHubPage() {
  const initialPages = readEmbeddedResourcesIndex()
  const [pages, setPages] = useState(() => initialPages || [])
  const [loading, setLoading] = useState(() => !initialPages)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  useEffect(() => {
    let active = true
    fetchSeoIndex()
      .then((data) => {
        if (active && Array.isArray(data?.pages)) {
          setPages(data.pages)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const seoPayload = useMemo(() => buildResourcesHubSEO(pages), [pages])
  useSEO({
    title: seoPayload.title,
    description: seoPayload.description,
    keywords: seoPayload.keywords,
    canonical: seoPayload.canonical,
    schemas: seoPayload.schemas,
  })

  const filteredDynamic = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pages.filter((p) => {
      if (filter !== 'all' && p.category !== filter) return false
      if (!q) return true
      return `${p.shortLabel} ${p.title} ${p.description} ${p.targetKeyword}`
        .toLowerCase()
        .includes(q)
    })
  }, [pages, filter, query])

  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary">
      <section className="border-b border-black bg-white px-6 py-12 md:py-16">
        <div className="max-w-6xl mx-auto space-y-6">
          <nav aria-label="Breadcrumb" className="text-label-caps text-secondary flex items-center gap-2">
            <Link to="/" className="hover:text-primary">HOME</Link>
            <span>/</span>
            <span className="text-primary">RESOURCES</span>
          </nav>

          <div className="text-label-caps inline-block border border-black px-3 py-1 bg-[#F4F4F0]">
            [ MARKITDOWN DIRECTORY · CONVERTERS, GUIDES &amp; COMPARISONS ]
          </div>
          <h1 className="text-display-lg-mobile md:text-5xl font-bold leading-tight text-black">
            Markdown Converters, AI Playbooks &amp; Tool Comparisons
          </h1>
          <p className="text-body-lg text-neutral-700 max-w-3xl">
            Every workflow resource is verified against our local browser engine, Windows OCR desktop bundle,
            and Chrome/Firefox/Edge Companion extension.
          </p>

          <div className="flex flex-col md:flex-row gap-4 pt-2">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'ALL' },
                { id: 'convert', label: 'CONVERTERS' },
                { id: 'guides', label: 'GUIDES' },
                { id: 'compare', label: 'COMPARISONS' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-4 py-2 text-label-caps border border-black transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-black text-white'
                      : 'bg-white text-black hover:bg-[#F4F4F0]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workflows, formats, or tools..."
              className="flex-grow border border-black bg-[#F4F4F0] px-4 py-2 text-sm font-mono focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="border-b border-black bg-[#F4F4F0] px-6 py-12">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-headline-md text-black">
              Workflow Converters, Guides &amp; Comparisons ({filteredDynamic.length})
            </h2>
            {loading && <span className="text-xs font-mono text-secondary">SYNCING...</span>}
          </div>

          {filteredDynamic.length === 0 ? (
            <div className="border border-black bg-white p-8 font-mono text-sm text-neutral-700">
              {pages.length === 0
                ? 'The autonomous growth team has not published dynamic workflow pages yet — core converters below are live.'
                : 'No matching resources found for your filter.'}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDynamic.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="border-2 border-black bg-white p-5 shadow-[4px_4px_0px_0px_#000] hover:bg-black hover:text-white transition-colors group flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-[#FF6B00] text-black uppercase">
                        {item.category}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-500 group-hover:text-neutral-300 uppercase">
                        {item.funnelTarget}
                      </span>
                    </div>
                    <h3 className="font-bold text-base mb-1.5">{item.shortLabel || item.title}</h3>
                    <p className="text-xs text-neutral-600 group-hover:text-neutral-300 line-clamp-3">
                      {item.description}
                    </p>
                  </div>
                  <div className="text-label-caps text-xs underline pt-2">OPEN RESOURCE →</div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-white px-6 py-12">
        <div className="max-w-6xl mx-auto space-y-6">
          <h2 className="text-headline-md text-black">Core Browser Converters &amp; Companions</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FORMAT_PAGE_LIST.map((item) => (
              <Link
                key={item.slug}
                to={item.slug}
                className="border border-black bg-[#F4F4F0] p-4 hover:bg-black hover:text-white transition-colors"
              >
                <div className="text-label-caps text-[#FF6B00] mb-1">{item.formatName}</div>
                <div className="font-bold text-sm">{item.shortLabel}</div>
              </Link>
            ))}
            <Link
              to="/ai-chat-export"
              className="border border-black bg-[#FDF4EB] p-4 hover:bg-black hover:text-white transition-colors"
            >
              <div className="text-label-caps text-[#FF6B00] mb-1">EXTENSION</div>
              <div className="font-bold text-sm">AI Chat Export</div>
            </Link>
            <Link
              to="/download/windows"
              className="border border-black bg-[#E7F0FF] p-4 hover:bg-black hover:text-white transition-colors"
            >
              <div className="text-label-caps text-[#0A66FF] mb-1">DESKTOP APP</div>
              <div className="font-bold text-sm">Windows OCR App</div>
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}

import { Link } from 'react-router-dom'
import { useSEO } from '../hooks/useSEO'
import { AI_CHAT_EXPORT_FAQS, EXTENSION_LINKS, FORMAT_PAGE_LIST } from '../lib/seoConfig'
import { trackSeoFunnelEvent } from '../lib/api'

const PLATFORMS = [
  { name: 'Claude', domain: 'claude.ai', icon: '/claude-ai-icon.svg', note: 'Full threads, artifacts, and live context-window alerts.' },
  { name: 'ChatGPT', domain: 'chatgpt.com', icon: '/ChatGPT-Logo.png', note: 'Clean user/assistant Markdown turns and printable PDFs.' },
  { name: 'Gemini', domain: 'gemini.google.com', icon: '/gemini.svg', note: 'Structured code blocks, lists, and multi-turn transcripts.' },
  { name: 'DeepSeek', domain: 'chat.deepseek.com', icon: '/deepseek.svg', note: 'Local Markdown exports without copy-paste formatting breaks.' },
  { name: 'Grok', domain: 'grok.com', icon: '/grok-light.svg', note: 'One-click local chat archiving and session handoffs.' },
]

const CAPABILITIES = [
  {
    title: 'Real-Time o200k_base Token Tracker',
    body: 'Counts conversation tokens locally as AI responses stream, updating a floating badge with yellow warnings at 70% capacity and red alerts at 90% before you hit platform message lockouts.',
  },
  {
    title: 'One-Click Markdown & Offscreen PDF Export',
    body: 'Extracts semantic prompts, assistant outputs, tables, and fenced code blocks without scraping avatars, timestamps, or UI chrome. Compiles printable PDFs locally via Manifest V3 offscreen documents.',
  },
  {
    title: 'Automated Context Handoff Snapshots',
    body: 'Generates structured Markdown resume prompts for dev projects, study sessions, and exam prep so you can start a fresh AI tab with zero context loss.',
  },
  {
    title: 'Direct Sync to MarkItDown Web Workspace',
    body: 'Queues up to 50 local exports in chrome.storage.local and hands them off cleanly into your MarkItDown workspace via a scoped postMessage bridge.',
  },
]

export default function AiChatExportPage() {
  useSEO()

  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary">
      {/* Hero */}
      <section className="border-b border-black bg-[#FDF4EB] px-6 py-14 md:py-20">
        <div className="max-w-6xl mx-auto">
          <nav aria-label="Breadcrumb" className="text-label-caps text-secondary mb-6 flex items-center gap-2">
            <Link to="/" className="hover:text-primary transition-colors">
              HOME
            </Link>
            <span>/</span>
            <span className="text-primary">AI CHAT EXPORT EXTENSION</span>
          </nav>

          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="text-label-caps inline-block border border-black bg-white px-3 py-1 shadow-[2px_2px_0px_0px_#000]">
                [ MARKITDOWN COMPANION · CHROME, FIREFOX &amp; EDGE ]
              </div>
              <h1 className="text-display-lg-mobile md:text-5xl font-bold leading-tight text-black">
                Export ChatGPT, Claude, Gemini, DeepSeek &amp; Grok Chats to Markdown
              </h1>
              <p className="text-body-lg text-neutral-800 leading-relaxed max-w-2xl">
                Track live AI token usage before hitting chat limits and export entire conversations into clean GitHub Flavored Markdown or PDF — 100% locally in your browser.
              </p>

              <div className="flex flex-wrap gap-4 pt-2">
                <a
                  href={EXTENSION_LINKS.chrome}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSeoFunnelEvent('extension_cta_click', '/ai-chat-export')}
                  className="inline-flex items-center gap-3 border-2 border-black bg-white px-5 py-3 font-bold text-sm shadow-[4px_4px_0px_0px_#FBBC04] hover:translate-x-0.5 hover:translate-y-0.5 transition-transform"
                >
                  <img src="/chrome.svg" alt="Google Chrome" width="24" height="24" className="w-6 h-6" />
                  ADD TO CHROME
                </a>
                <a
                  href={EXTENSION_LINKS.firefox}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSeoFunnelEvent('extension_cta_click', '/ai-chat-export')}
                  className="inline-flex items-center gap-3 border-2 border-black bg-white px-5 py-3 font-bold text-sm shadow-[4px_4px_0px_0px_#FF7139] hover:translate-x-0.5 hover:translate-y-0.5 transition-transform"
                >
                  <img src="/firefox.svg" alt="Mozilla Firefox" width="24" height="24" className="w-6 h-6" />
                  ADD TO FIREFOX
                </a>
                <a
                  href={EXTENSION_LINKS.edge}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSeoFunnelEvent('extension_cta_click', '/ai-chat-export')}
                  className="inline-flex items-center gap-3 border-2 border-black bg-white px-5 py-3 font-bold text-sm shadow-[4px_4px_0px_0px_#0078D7] hover:translate-x-0.5 hover:translate-y-0.5 transition-transform"
                >
                  <img src="/edge.svg" alt="Microsoft Edge" width="24" height="24" className="w-6 h-6" />
                  ADD TO EDGE
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="border-2 border-black bg-white p-6 shadow-[8px_8px_0px_0px_#000] space-y-4">
                <div className="border-b border-black pb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider">SUPPORTED PLATFORMS</span>
                  <span className="bg-green-100 text-green-800 border border-green-800 font-mono text-[10px] font-bold px-2 py-0.5">
                    100% LOCAL
                  </span>
                </div>
                <div className="space-y-3">
                  {PLATFORMS.map((p) => (
                    <div key={p.name} className="border border-black bg-[#F4F4F0] p-3 flex items-start gap-3">
                      <img src={p.icon} alt={`${p.name} logo`} width="24" height="24" className="w-6 h-6 shrink-0 mt-0.5 object-contain" />
                      <div>
                        <div className="font-mono text-xs font-bold text-black">
                          {p.name} <span className="text-neutral-500 font-normal">({p.domain})</span>
                        </div>
                        <p className="text-xs text-neutral-700 mt-0.5">{p.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="border-b border-black bg-white px-6 py-16">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-headline-lg text-black mb-8">
            Built for Long AI Sessions Without Data Leaks
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {CAPABILITIES.map((cap) => (
              <div key={cap.title} className="border border-black bg-[#F4F4F0] p-6 shadow-[4px_4px_0px_0px_#000]">
                <h3 className="text-headline-md text-black mb-2">{cap.title}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{cap.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="border-b border-black bg-[#F4F4F0] px-6 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-headline-lg text-black mb-8">MarkItDown Companion FAQ</h2>
          <div className="space-y-4">
            {AI_CHAT_EXPORT_FAQS.map((faq) => (
              <div key={faq.q} className="border border-black bg-white p-6">
                <h3 className="text-headline-md text-black mb-2">{faq.q}</h3>
                <p className="text-body-md text-neutral-700 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cross-links */}
      <section className="bg-white px-6 py-14">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-headline-md text-black mb-6">Convert Local Documents Before Prompting</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FORMAT_PAGE_LIST.map((item) => (
              <Link
                key={item.slug}
                to={item.slug}
                className="border border-black bg-[#F4F4F0] p-4 hover:bg-black hover:text-white transition-colors"
              >
                <div className="text-label-caps text-[#FF6B00] mb-1">{item.formatName}</div>
                <div className="font-bold text-base">{item.shortLabel}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}

import { useEffect } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useSEO } from '../hooks/useSEO'
import { DOC_SECTIONS, EXTENSION_LINKS, FORMAT_PAGE_LIST } from '../lib/seoConfig'
import MicrosoftStoreBadge from '../components/MicrosoftStoreBadge'

const NAV_ITEMS = [
  { id: 'getting-started', path: '/docs', label: 'GETTING STARTED' },
  { id: 'supported-formats', path: '/docs/supported-formats', label: 'SUPPORTED FORMATS' },
  { id: 'windows-app', path: '/docs/windows-app', label: 'WINDOWS APP' },
  { id: 'api-reference', path: '/docs/api-reference', label: 'API REFERENCE' },
  { id: 'security', path: '/docs/security', label: 'SECURITY' },
  { id: 'extensions', path: '/docs/extensions', label: 'EXTENSIONS' },
]

const HASH_REDIRECTS = {
  '#desktop-app': '/docs/windows-app',
  '#windows-app': '/docs/windows-app',
  '#supported-formats': '/docs/supported-formats',
  '#api-reference': '/docs/api-reference',
  '#security': '/docs/security',
  '#extensions': '/docs/extensions',
}

export default function DocumentationPage() {
  const { section } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!section && location.hash && HASH_REDIRECTS[location.hash]) {
      navigate(HASH_REDIRECTS[location.hash], { replace: true })
    }
  }, [section, location.hash, navigate])

  const activeSection = section && DOC_SECTIONS[section] ? section : 'getting-started'
  const sectionMeta = DOC_SECTIONS[activeSection]

  useSEO({
    title: sectionMeta.title,
    description: sectionMeta.description,
    keywords: sectionMeta.keywords,
  })

  return (
    <div className="flex-grow flex flex-col md:flex-row max-w-[1440px] mx-auto w-full min-h-[calc(100vh-64px)]">
      {/* Left Sidebar */}
      <aside className="w-full md:w-64 border-r border-primary bg-[#F4F4F0] shrink-0 p-lg hidden md:block">
        <h2 className="text-label-caps text-primary mb-lg">CONTENTS</h2>
        <nav aria-label="Documentation sections">
          <ul className="space-y-md">
            {NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.path}
                  className={`text-label-caps block pb-xs text-left w-full transition-colors ${
                    activeSection === item.id
                      ? 'text-primary border-b border-primary'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      {/* Mobile Sidebar */}
      <nav
        aria-label="Documentation sections mobile"
        className="md:hidden border-b border-primary bg-[#F4F4F0] px-md py-md overflow-x-auto"
      >
        <div className="flex gap-lg">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              className={`text-label-caps whitespace-nowrap pb-xs transition-colors ${
                activeSection === item.id
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-secondary'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Main Documentation Canvas */}
      <main className="flex-1 p-md md:p-xl w-full max-w-full overflow-hidden">
        <nav aria-label="Breadcrumb" className="text-label-caps text-secondary mb-6 flex items-center gap-2">
          <Link to="/" className="hover:text-primary transition-colors">
            HOME
          </Link>
          <span>/</span>
          <Link to="/docs" className="hover:text-primary transition-colors">
            DOCUMENTATION
          </Link>
          {activeSection !== 'getting-started' && (
            <>
              <span>/</span>
              <span className="text-primary">{sectionMeta.label}</span>
            </>
          )}
        </nav>

        {activeSection === 'getting-started' && <GettingStarted />}
        {activeSection === 'supported-formats' && <SupportedFormats />}
        {activeSection === 'windows-app' && <DesktopAppDocs />}
        {activeSection === 'api-reference' && <ApiReference />}
        {activeSection === 'security' && <Security />}
        {activeSection === 'extensions' && <Extensions />}
      </main>
    </div>
  )
}

function GettingStarted() {
  return (
    <article className="max-w-3xl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-md">
          MARKITDOWN DOCUMENTATION &amp; SETUP GUIDE
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section id="overview" className="mb-xl">
        <p className="text-body-lg text-on-surface mb-md">
          MarkItDown is a privacy-first document converter suite by NeoSparkX inspired by Microsoft&apos;s MarkItDown project. It transforms PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, and EPUB files into clean, structured Markdown locally in your browser with zero file uploads.
        </p>
        <div className="border-2 border-primary p-md bg-[#FDF4EB] mb-lg flex flex-col sm:flex-row sm:items-center justify-between gap-sm">
          <p className="text-body-md text-primary font-medium">
            Want to convert files right now? Open the browser converter on the homepage.
          </p>
          <Link
            to="/"
            className="inline-block bg-black text-white border border-black px-4 py-2 text-label-caps hover:bg-[#FF6B00] hover:text-black transition-colors shrink-0 text-center"
          >
            MARKITDOWN ONLINE BROWSER CONVERTER →
          </Link>
        </div>
        <div className="border border-primary p-md bg-surface-container-lowest">
          <p className="text-body-md text-secondary">
            Need more than the browser-safe set? The{' '}
            <Link to="/docs/windows-app" className="text-primary underline font-bold">
              Windows desktop companion
            </Link>{' '}
            reuses the same account and synced history, but runs the broader Microsoft MarkItDown engine for extra local formats like ZIP, Outlook messages, images, audio, and free local OCR. Python, Tesseract OCR, and FFmpeg are bundled with the Windows installer, so normal users do not need separate setup.
          </p>
        </div>
      </section>

      <div className="w-full border-b border-primary mb-xl" />

      <section id="how-to-convert" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">HOW TO CONVERT FILES</h2>
        <p className="text-body-lg text-on-surface mb-lg">
          Open any dedicated format converter (such as{' '}
          <Link to="/pdf-to-markdown" className="underline font-bold">
            PDF to Markdown
          </Link>{' '}
          or{' '}
          <Link to="/docx-to-markdown" className="underline font-bold">
            DOCX to Markdown
          </Link>
          ) or sign in to the multi-file Converter dashboard, then drag and drop your file. The system automatically detects the file type and outputs clean Markdown.
        </p>
        <div className="bg-surface-container-lowest border border-primary p-md mb-lg">
          <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
            STEPS
          </div>
          <pre className="overflow-x-auto">
            <code className="text-code-md text-primary whitespace-pre">
              {`1. Open a converter page (e.g. /pdf-to-markdown) or sign in to the Converter dashboard
2. Drag & drop your file (PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, EPUB)
3. Click "CONVERT TO MARKDOWN"
4. Copy, download .md, or send straight to ChatGPT, Claude, Gemini, DeepSeek, or Grok`}
            </code>
          </pre>
        </div>
      </section>

      <section id="file-limits" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">BROWSER CONVERTER LIMITS</h2>
        <p className="text-body-lg text-on-surface mb-md">
          Browser files must be under 16MB. The converter supports all listed formats locally.
        </p>
        <div className="overflow-x-auto border-b border-primary pb-md">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="text-label-caps text-primary border-b border-primary p-sm w-1/3">
                  Limit
                </th>
                <th className="text-label-caps text-primary border-b border-primary p-sm">
                  Value
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-code-md text-primary border-b border-outline-variant p-sm">
                  Max File Size
                </td>
                <td className="text-body-md text-on-surface border-b border-outline-variant p-sm">
                  16 MB (browser) · Unlimited local size on Windows Desktop
                </td>
              </tr>
              <tr>
                <td className="text-code-md text-primary border-b border-outline-variant p-sm">
                  Supported Formats
                </td>
                <td className="text-body-md text-on-surface border-b border-outline-variant p-sm">
                  .pdf, .docx, .pptx, .xlsx, .xls, .csv, .json, .xml, .html, .txt, .md, .epub
                </td>
              </tr>
              <tr>
                <td className="text-code-md text-primary border-b border-outline-variant p-sm">
                  Processing
                </td>
                <td className="text-body-md text-on-surface border-b border-outline-variant p-sm">
                  100% Client-side (browser) or Local Offline (Windows Desktop)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </article>
  )
}

function SupportedFormats() {
  const formats = [
    { format: 'PDF', ext: '.pdf', slug: '/pdf-to-markdown', desc: 'Portable Document Format. Text extraction with Y-coordinate table detection, page separation, and partial-numbering cleanup.' },
    { format: 'DOCX', ext: '.docx', slug: '/docx-to-markdown', desc: 'Microsoft Word documents. Full structural conversion including H1–H6 heading style mapping, lists, and tables.' },
    { format: 'PPTX', ext: '.pptx', slug: '/pptx-to-markdown', desc: 'PowerPoint presentations. Slide-by-slide extraction with titles, DrawingML tables, and text hierarchy.' },
    { format: 'XLSX / XLS', ext: '.xlsx, .xls', slug: '/xlsx-to-markdown', desc: 'Excel spreadsheets. Sheet-by-sheet conversion to GitHub Flavored Markdown tables with header detection.' },
    { format: 'CSV', ext: '.csv', slug: '/xlsx-to-markdown', desc: 'Comma-separated values. Auto-detects delimiters (comma, tab, semicolon) and renders as a Markdown table.' },
    { format: 'JSON', ext: '.json', slug: '/html-to-markdown', desc: 'JavaScript Object Notation. Pretty-printed as a fenced code block with syntax highlighting.' },
    { format: 'XML', ext: '.xml', slug: '/html-to-markdown', desc: 'Extensible Markup Language. Structured text extraction with hierarchical Markdown output.' },
    { format: 'HTML', ext: '.html, .htm', slug: '/html-to-markdown', desc: 'Web pages. Strips script and style noise and converts headings, links, lists, and tables to Markdown.' },
    { format: 'TXT / MD', ext: '.txt, .md', slug: '/html-to-markdown', desc: 'Plain text and Markdown files. Clean pass-through with no modification needed.' },
    { format: 'EPUB', ext: '.epub', slug: '/epub-to-markdown', desc: 'Electronic publications. Extracts chapter content in OPF spine order and converts XHTML to Markdown.' },
  ]

  return (
    <article className="max-w-3xl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-md">
          SUPPORTED FORMATS
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section id="all-formats" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">BROWSER-LOCAL FORMATS</h2>
        <div className="space-y-md">
          {formats.map((item) => (
            <div key={item.format} className="border border-primary p-md bg-white">
              <div className="flex flex-wrap justify-between items-center gap-2 mb-sm">
                <h3 className="text-headline-md text-primary">{item.format}</h3>
                <div className="flex items-center gap-3">
                  <span className="text-label-caps text-secondary">{item.ext}</span>
                  <Link
                    to={item.slug}
                    className="text-label-caps border border-primary px-2 py-1 hover:bg-primary hover:text-white transition-colors"
                  >
                    OPEN CONVERTER →
                  </Link>
                </div>
              </div>
              <p className="text-body-md text-secondary">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-primary bg-[#E7F0FF] p-md">
        <h2 className="text-headline-md text-primary mb-sm">EXTRA WINDOWS DESKTOP FORMATS</h2>
        <p className="text-body-md text-secondary mb-md">
          MarkItDown Desktop adds ZIP archives, Outlook <code>.msg</code> emails, local Tesseract image OCR (JPG, PNG, GIF, BMP, TIFF, WEBP), and FFmpeg audio workflows (MP3, WAV, M4A).
        </p>
        <Link
          to="/download/windows"
          className="inline-flex items-center gap-2 border border-primary bg-primary text-white px-4 py-2 text-label-caps hover:bg-white hover:text-primary transition-colors"
        >
          DOWNLOAD FOR WINDOWS →
        </Link>
      </section>
    </article>
  )
}

function ApiReference() {
  return (
    <article className="max-w-3xl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-md">
          API REFERENCE
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section id="client-side-api" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">CLIENT-SIDE CONVERTER FUNCTION</h2>
        <p className="text-body-lg text-on-surface mb-lg">
          MarkItDown processes files entirely in the browser. The core conversion function accepts a standard browser <code>File</code> object and returns structured output.
        </p>
        <div className="bg-surface-container-lowest border border-primary p-md mb-lg">
          <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
            CONVERTER.JS
          </div>
          <pre className="overflow-x-auto">
            <code className="text-code-md text-primary whitespace-pre">
              {`import { convertFile } from './lib/converter'

// Convert a file locally in the browser
const result = await convertFile(file)

// Result shape:
// {
//   markdown: string,
//   pageCount: number | null,
//   processingTimeMs: number,
//   fileName: string,
//   fileSize: number,
//   fileType: 'pdf' | 'docx' | 'pptx' | 'xlsx' | 'xls' | 'csv'
//            | 'json' | 'xml' | 'html' | 'htm' | 'txt' | 'md' | 'epub'
// }`}
            </code>
          </pre>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {FORMAT_PAGE_LIST.slice(0, 3).map((item) => (
            <Link
              key={item.slug}
              to={item.slug}
              className="border border-primary bg-white p-3 text-label-caps text-center hover:bg-primary hover:text-white transition-colors"
            >
              TRY {item.formatName} →
            </Link>
          ))}
        </div>
      </section>
    </article>
  )
}

function DesktopAppDocs() {
  const formats = ['PDF', 'DOCX', 'PPTX', 'XLSX/XLS', 'CSV', 'JSON', 'XML', 'HTML', 'TXT/MD', 'EPUB', 'ZIP', 'Outlook MSG', 'Images: JPG/JPEG/PNG/GIF/BMP/TIFF/WEBP', 'Audio: MP3/WAV/M4A']
  const features = [
    'Same MarkItDown account, auth, and synced R2 history as the web app',
    'Bundled Microsoft MarkItDown worker running locally on Windows',
    'Multi-file drag and drop with desktop file picker support',
    'Bundled local image OCR through Tesseract, no LLM API key required',
    'Bundled FFmpeg and FFprobe for audio/media-assisted conversion support',
    'No separate Python, pip, Tesseract, or FFmpeg installation for normal users',
  ]
  const bundledRuntime = [
    {
      title: 'Conversion Worker',
      body: 'The installer includes the MarkItDown worker as a Windows executable, so users do not need Python installed.',
      icon: 'deployed_code',
    },
    {
      title: 'Local Image OCR',
      body: 'Tesseract OCR is included inside the app resources. Image OCR stays local and does not require an API key.',
      icon: 'document_scanner',
    },
    {
      title: 'Audio / Media Helper',
      body: 'FFmpeg and FFprobe are included for media-assisted conversions. Users do not need to install FFmpeg system-wide.',
      icon: 'graphic_eq',
    },
    {
      title: 'Synced Account',
      body: 'Raw files stay on the Windows machine while conversion history syncs to the same MarkItDown account used on the web.',
      icon: 'sync',
    },
  ]

  return (
    <article className="max-w-4xl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-md">
          WINDOWS APP
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section className="mb-xl border border-primary p-lg bg-surface-container-lowest">
        <div className="flex flex-col lg:flex-row gap-lg lg:items-start">
          <div className="lg:w-[240px] shrink-0">
            <div className="text-label-caps text-secondary mb-sm">WHY IT EXISTS</div>
            <h2 className="text-headline-md text-primary">The desktop app is the extra companion for the full Microsoft MarkItDown Windows workflow.</h2>
          </div>
          <div className="space-y-md flex-1">
            <p className="text-body-md text-secondary">
              The web app stays best for fast browser-based conversions. The Windows app is there for the formats and local tools that do not fit cleanly inside a browser-only pipeline. It keeps the same product account and history, but runs a bundled local MarkItDown engine, Tesseract OCR, and FFmpeg tooling on your machine.
            </p>
            <div className="flex flex-wrap items-center gap-md">
              <Link
                to="/download/windows"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 border border-primary bg-primary text-on-primary hover:bg-surface-container-lowest hover:text-primary transition-colors font-medium"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                Download for Windows
              </Link>
              <MicrosoftStoreBadge />
            </div>
          </div>
        </div>
      </section>

      <section className="mb-xl">
        <h2 className="text-label-caps text-secondary mb-md">SUPPORTED DESKTOP FORMATS</h2>
        <div className="flex flex-wrap gap-sm">
          {formats.map((format) => (
            <span key={format} className="border border-primary px-sm py-xs text-code-md text-primary bg-white">
              {format}
            </span>
          ))}
        </div>
      </section>

      <section className="mb-xl">
        <div className="grid md:grid-cols-2 gap-md">
          {features.map((feature) => (
            <div key={feature} className="border border-primary p-md bg-white">
              <div className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-primary text-[18px] mt-1">check_circle</span>
                <p className="text-body-md text-secondary">{feature}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-xl">
        <div className="bg-surface-container-lowest border border-primary p-md">
          <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
            DESKTOP QUICK START
          </div>
          <pre className="overflow-x-auto">
            <code className="text-code-md text-primary whitespace-pre">
              {`1. Download the Windows desktop app (Microsoft Store or direct installer)
2. Sign in with the same MarkItDown account you use on the web
3. Open New Conversion
4. Drag local files into the app
5. Convert with the Microsoft MarkItDown engine
6. Review, copy, download, or bundle the markdown output
7. Find synced records later in History`}
            </code>
          </pre>
        </div>
      </section>

      <section className="mb-xl">
        <h2 className="text-label-caps text-secondary mb-md">WHAT THE WINDOWS INSTALLER INCLUDES</h2>
        <div className="grid md:grid-cols-2 gap-md">
          {bundledRuntime.map((item) => (
            <div key={item.title} className="border border-primary p-md bg-white">
              <div className="flex items-start gap-sm mb-sm">
                <span className="material-symbols-outlined text-primary text-[22px]">{item.icon}</span>
                <h3 className="text-label-caps text-primary">{item.title}</h3>
              </div>
              <p className="text-body-md text-secondary">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-md border border-primary bg-surface-container-lowest p-md">
          <div className="text-label-caps text-primary mb-xs">NO EXTRA INSTALLS FOR NORMAL USERS</div>
          <p className="text-body-md text-secondary">
            Users do not need to install Python, run pip, install Tesseract OCR, or install FFmpeg separately. The installer is intentionally larger because it carries the local conversion runtime needed by the desktop app.
          </p>
        </div>
      </section>

      <section className="mb-xl border border-primary p-md bg-surface-container-lowest">
        <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
          OCR AND LOCAL TOOLING BEHAVIOR
        </div>
        <div className="grid md:grid-cols-3 gap-md">
          <div>
            <h3 className="text-label-caps text-primary mb-xs">IMAGE OCR</h3>
            <p className="text-body-md text-secondary">
              Standalone image files run through bundled local Tesseract OCR. Files stay on the user&apos;s machine and no LLM API key is needed.
            </p>
          </div>
          <div>
            <h3 className="text-label-caps text-primary mb-xs">BUNDLED RUNTIME</h3>
            <p className="text-body-md text-secondary">
              The desktop app prefers its packaged worker, OCR, and media binaries. External system installs are not part of the normal setup path.
            </p>
          </div>
          <div>
            <h3 className="text-label-caps text-primary mb-xs">AUDIO SUPPORT</h3>
            <p className="text-body-md text-secondary">
              Audio/media support uses bundled FFmpeg and FFprobe. If a rare runtime issue occurs, document and image conversion can still be diagnosed separately.
            </p>
          </div>
        </div>
      </section>
    </article>
  )
}

function Security() {
  return (
    <article className="max-w-3xl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-md">
          SECURITY
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section id="privacy-first" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">ZERO-UPLOAD LOCAL ARCHITECTURE</h2>
        <p className="text-body-lg text-on-surface mb-lg">
          All document processing happens locally in your browser or Windows desktop app. Your raw source files never leave your device, and no source documents are transmitted to external servers during conversion.
        </p>
      </section>

      <section id="security-measures" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">SECURITY CONTROLS</h2>
        <ul className="space-y-md">
          {[
            'Browser file size capped at 16MB to prevent tab memory exhaustion',
            'Strict file type validation across all supported browser and desktop formats',
            'No server-side source file storage — client-side or local desktop parsing only',
            'Optional synced Markdown history authenticated via Clerk and isolated per-user in Cloudflare R2 with automatic 4-day retention',
            'Strict origin CORS allowlists and verified JWT checks on all Worker API endpoints',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-sm border-b border-outline-variant pb-sm">
              <span className="material-symbols-outlined text-primary text-[16px] mt-1">check</span>
              <span className="text-body-md text-on-surface">{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}

function Extensions() {
  return (
    <article className="max-w-3xl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-md">
          EXTENSIONS
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section id="markitdown-companion" className="mb-xl">
        <p className="text-body-lg text-on-surface mb-lg">
          The MarkItDown Companion is the official browser extension designed to bridge your AI conversations with your Markdown workflow. Export entire chat histories from AI platforms directly into clean Markdown or PDF formats completely locally.
        </p>
        <p className="text-body-md text-secondary mb-6">
          See the full feature overview on the{' '}
          <Link to="/ai-chat-export" className="text-primary font-bold underline">
            AI Chat Export Extension page
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-4 mt-6">
          <a
            href={EXTENSION_LINKS.firefox}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 border border-primary bg-surface-container-lowest hover:bg-[#EBEBE6] transition-colors text-primary font-medium"
          >
            <img src="/firefox.svg" alt="Firefox logo" width="24" height="24" className="w-6 h-6" />
            Get for Firefox
          </a>
          <a
            href={EXTENSION_LINKS.chrome}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 border border-primary bg-surface-container-lowest hover:bg-[#EBEBE6] transition-colors text-primary font-medium"
          >
            <img src="/chrome.svg" alt="Chrome logo" width="24" height="24" className="w-6 h-6" />
            Get for Chrome
          </a>
          <a
            href={EXTENSION_LINKS.edge}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 border border-primary bg-surface-container-lowest hover:bg-[#EBEBE6] transition-colors text-primary font-medium"
          >
            <img src="/edge.svg" alt="Edge logo" width="24" height="24" className="w-6 h-6" />
            Get for Edge
          </a>
        </div>
      </section>

      <section id="supported-ai-platforms" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">SUPPORTED AI PLATFORMS</h2>
        <ul className="space-y-md">
          {[
            'Claude (claude.ai)',
            'ChatGPT (chatgpt.com)',
            'Gemini (gemini.google.com)',
            'DeepSeek (chat.deepseek.com)',
            'Grok (grok.com)',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-sm border-b border-outline-variant pb-sm">
              <span className="material-symbols-outlined text-primary text-[16px] mt-1">check</span>
              <span className="text-body-md text-on-surface">{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="key-features" className="mb-xl">
        <h2 className="text-headline-md text-primary mb-md">KEY EXTENSION FEATURES</h2>
        <div className="space-y-md">
          <div className="border border-primary p-md bg-white">
            <h3 className="text-headline-md text-primary mb-sm">Chat Export</h3>
            <p className="text-body-md text-secondary">Export entire conversation histories from supported platforms into perfectly formatted Markdown files or high-quality PDFs with a single click.</p>
          </div>
          <div className="border border-primary p-md bg-white">
            <h3 className="text-headline-md text-primary mb-sm">Live Token Tracking</h3>
            <p className="text-body-md text-secondary">Keep an eye on context window usage with live token tracking indicators injected directly into the AI platform&apos;s UI.</p>
          </div>
          <div className="border border-primary p-md bg-white">
            <h3 className="text-headline-md text-primary mb-sm">One-Click Sync</h3>
            <p className="text-body-md text-secondary">Save extracted snippets and Markdown files directly to your MarkItDown workspace instantly.</p>
          </div>
        </div>
      </section>
    </article>
  )
}

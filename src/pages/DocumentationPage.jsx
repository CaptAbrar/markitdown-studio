import { useState } from 'react'
import { useSEO } from '../hooks/useSEO'

const NAV_ITEMS = [
  { id: 'getting-started', label: 'GETTING STARTED' },
  { id: 'supported-formats', label: 'SUPPORTED FORMATS' },
  { id: 'desktop-app', label: 'WINDOWS APP' },
  { id: 'api-reference', label: 'API REFERENCE' },
  { id: 'security', label: 'SECURITY' },
  { id: 'extensions', label: 'EXTENSIONS' },
]

const WINDOWS_DOWNLOAD_URL = 'https://github.com/nabil24024004/MarkItDown/releases/latest'

export default function DocumentationPage() {
  useSEO({
    title: 'Documentation',
    description: 'Read the official documentation for MarkItDown. Learn how to convert files, use the browser extension, install the Windows desktop app, and work with supported formats securely.',
    keywords: 'markitdown documentation, converter api, browser extension docs, windows desktop app, markdown guide'
  })
  const [activeSection, setActiveSection] = useState('getting-started')

  return (
    <div className="flex-grow flex flex-col md:flex-row max-w-[1440px] mx-auto w-full min-h-[calc(100vh-64px)]">
      {/* Left Sidebar */}
      <aside className="w-full md:w-64 border-r border-primary bg-[#F4F4F0] shrink-0 p-lg hidden md:block">
        <h2 className="text-label-caps text-primary mb-lg">CONTENTS</h2>
        <ul className="space-y-md">
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveSection(item.id)}
                className={`text-label-caps block pb-xs text-left w-full transition-colors ${activeSection === item.id
                    ? 'text-primary border-b border-primary'
                    : 'text-secondary hover:text-primary'
                  }`}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* Mobile Sidebar */}
      <div className="md:hidden border-b border-primary bg-[#F4F4F0] px-md py-md overflow-x-auto">
        <div className="flex gap-lg">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`text-label-caps whitespace-nowrap pb-xs transition-colors ${activeSection === item.id
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-secondary'
                }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Documentation Canvas */}
      <main className="flex-1 p-md md:p-xl w-full max-w-full overflow-hidden">
        {activeSection === 'getting-started' && <GettingStarted />}
        {activeSection === 'supported-formats' && <SupportedFormats />}
        {activeSection === 'desktop-app' && <DesktopAppDocs />}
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
          GETTING STARTED
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section id="overview" className="mb-xl">
        <p className="text-body-lg text-on-surface mb-lg">
          MarkItDown is a web-based document converter inspired by Microsoft&apos;s MarkItDown project. It transforms PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, and EPUB files into clean, structured Markdown. All processing happens locally in your browser, no files are uploaded to any server, ensuring maximum privacy.
        </p>
        <div className="border border-primary p-md bg-surface-container-lowest">
          <p className="text-body-md text-secondary">
            Need more than the browser-safe set? The Windows desktop companion reuses the same account and synced history, but runs the broader Microsoft MarkItDown Python engine for extra local formats like ZIP, Outlook messages, images, audio, and free local Tesseract OCR workflows.
          </p>
        </div>
      </section>

      <div className="w-full border-b border-primary mb-xl" />

      <section id="how-to-convert" className="mb-xl">
        <p className="text-body-lg text-on-surface mb-lg">
          Navigate to the Converter page, then drag and drop your file or click to browse. The system will automatically detect the file type and output clean Markdown.
        </p>
        <div className="bg-surface-container-lowest border border-primary p-md mb-lg">
          <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
            STEPS
          </div>
          <pre className="overflow-x-auto">
            <code className="text-code-md text-primary whitespace-pre">
              {`1. Go to CONVERTER page
2. Drag & drop your file (PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, EPUB)
3. Click "CONVERT TO MARKDOWN"
4. Copy or download the result`}
            </code>
          </pre>
        </div>
      </section>

      <section id="file-limits" className="mb-xl">
        <p className="text-body-lg text-on-surface mb-md">
          Files must be under 16MB. The converter supports all listed formats.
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
                  16 MB
                </td>
              </tr>
              <tr>
                <td className="text-code-md text-primary border-b border-outline-variant p-sm">
                  Supported Formats
                </td>
                <td className="text-body-md text-on-surface border-b border-outline-variant p-sm">
                  .pdf, .docx, .pptx, .xlsx, .csv, .json, .xml, .html, .txt, .md, .epub
                </td>
              </tr>
              <tr>
                <td className="text-code-md text-primary border-b border-outline-variant p-sm">
                  Processing
                </td>
                <td className="text-body-md text-on-surface border-b border-outline-variant p-sm">
                  Client-side (browser)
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
    { format: 'PDF', ext: '.pdf', desc: 'Portable Document Format. Text extraction with table detection, page separation, and partial-numbering support.' },
    { format: 'DOCX', ext: '.docx', desc: 'Microsoft Word documents. Full structural conversion including headings, lists, tables, and images.' },
    { format: 'PPTX', ext: '.pptx', desc: 'PowerPoint presentations. Slide-by-slide extraction with titles, tables, and text hierarchy.' },
    { format: 'XLSX', ext: '.xlsx', desc: 'Excel spreadsheets. Sheet-by-sheet conversion to Markdown tables with header detection.' },
    { format: 'CSV', ext: '.csv', desc: 'Comma-separated values. Auto-detects delimiters (comma, tab, semicolon) and renders as Markdown table.' },
    { format: 'JSON', ext: '.json', desc: 'JavaScript Object Notation. Pretty-printed as a fenced code block with syntax highlighting.' },
    { format: 'XML', ext: '.xml', desc: 'Extensible Markup Language. Structured text extraction with hierarchical Markdown output.' },
    { format: 'HTML', ext: '.html', desc: 'Web pages. Converts headings, links, lists, tables, and text formatting to Markdown equivalents.' },
    { format: 'TXT / MD', ext: '.txt, .md', desc: 'Plain text and Markdown files. Pass-through with no modification needed.' },
    { format: 'EPUB', ext: '.epub', desc: 'Electronic publications. Extracts chapter content in spine order and converts XHTML to Markdown.' },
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
        <div className="space-y-md">
          {formats.map((item) => (
            <div key={item.format} className="border border-primary p-md">
              <div className="flex justify-between items-center mb-sm">
                <h3 className="text-headline-md text-primary">{item.format}</h3>
                <span className="text-label-caps text-secondary">{item.ext}</span>
              </div>
              <p className="text-body-md text-secondary">{item.desc}</p>
            </div>
          ))}
        </div>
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
        <p className="text-body-lg text-on-surface mb-lg">
          MarkItDown processes files entirely in the browser. The core conversion function accepts a File object and returns structured output.
        </p>
        <div className="bg-surface-container-lowest border border-primary p-md mb-lg">
          <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
            CONVERTER.JS
          </div>
          <pre className="overflow-x-auto">
            <code className="text-code-md text-primary whitespace-pre">
              {`import { convertFile } from './lib/converter'

// Convert a file
const result = await convertFile(file)

// Result shape:
// {
//   markdown: string,
//   pageCount: number | null,
//   processingTimeMs: number,
//   fileName: string,
//   fileSize: number,
//   fileType: 'pdf' | 'docx' | 'pptx' | 'xlsx' | 'csv'
//            | 'json' | 'xml' | 'html' | 'txt' | 'md' | 'epub'
// }`}
            </code>
          </pre>
        </div>
      </section>
    </article>
  )
}

function DesktopAppDocs() {
  const [copiedCommand, setCopiedCommand] = useState('')
  const formats = ['PDF', 'DOCX', 'PPTX', 'XLSX/XLS', 'CSV', 'JSON', 'XML', 'HTML', 'TXT/MD', 'EPUB', 'ZIP', 'Outlook MSG', 'Images: JPG/JPEG/PNG/GIF/BMP/TIFF/WEBP', 'Audio: MP3/WAV/M4A']
  const features = [
    'Same Supabase account, auth, and synced history as the web app',
    'Microsoft MarkItDown Python engine running locally on Windows',
    'Multi-file drag and drop with desktop file picker support',
    'Free local image OCR through Tesseract, no LLM API key required',
    'Optional FFmpeg and Azure-assisted workflows when installed',
  ]
  const installSteps = [
    {
      title: 'Install Python Packages',
      body: 'Required for the desktop Python worker and Microsoft MarkItDown engine.',
      command: 'py -m pip install -r python/requirements.txt',
    },
    {
      title: 'Install Tesseract OCR',
      body: 'Required only for standalone image OCR. No API key or cloud OCR service is needed.',
      command: 'winget install --id tesseract-ocr.tesseract --exact',
    },
    {
      title: 'Verify Or Set OCR Path',
      body: 'The app auto-detects the normal install folder. Use TESSERACT_CMD only for custom install locations.',
      command: 'tesseract --version\n$env:TESSERACT_CMD="C:\\Program Files\\Tesseract-OCR\\tesseract.exe"',
    },
    {
      title: 'Install FFmpeg',
      body: 'Optional. Add this when audio conversion is needed.',
      command: 'winget install Gyan.FFmpeg',
    },
  ]
  const copyCommand = async (command) => {
    try {
      await navigator.clipboard.writeText(command)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = command
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopiedCommand(command)
    setTimeout(() => setCopiedCommand(''), 1600)
  }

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
            <p className="text-headline-md text-primary">The desktop app is the extra companion for the full Microsoft MarkItDown Windows workflow.</p>
          </div>
          <div className="space-y-md flex-1">
            <p className="text-body-md text-secondary">
              The web app stays best for fast browser-based conversions. The Windows app is there for the formats and local tools that do not fit cleanly inside a browser-only pipeline. It keeps the same product account and history, but runs the Python engine and local OCR/audio tooling on your machine.
            </p>
            <div className="flex flex-col sm:flex-row gap-md">
              <a
                href={WINDOWS_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-3 border border-primary bg-primary text-on-primary hover:bg-surface-container-lowest hover:text-primary transition-colors font-medium"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                Download for Windows
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-xl">
        <div className="text-label-caps text-secondary mb-md">SUPPORTED DESKTOP FORMATS</div>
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
              {`1. Download the Windows desktop app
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
        <div className="text-label-caps text-secondary mb-md">WINDOWS INSTALLATION CHECKLIST</div>
        <div className="grid md:grid-cols-2 gap-md">
          {installSteps.map((step, index) => (
            <div key={step.title} className="border border-primary p-md bg-white">
              <div className="flex items-center gap-sm mb-sm">
                <span className="text-code-sm border border-primary px-xs py-[2px] bg-surface-container-lowest">{String(index + 1).padStart(2, '0')}</span>
                <h3 className="text-label-caps text-primary">{step.title}</h3>
              </div>
              <p className="text-body-md text-secondary mb-md">{step.body}</p>
              <CommandBox command={step.command} copied={copiedCommand === step.command} onCopy={copyCommand} />
            </div>
          ))}
        </div>
      </section>

      <section className="mb-xl border border-primary p-md bg-surface-container-lowest">
        <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
          OCR AND LOCAL TOOLING BEHAVIOR
        </div>
        <div className="grid md:grid-cols-3 gap-md">
          <div>
            <div className="text-label-caps text-primary mb-xs">IMAGE OCR</div>
            <p className="text-body-md text-secondary">
              Standalone image files run through local Tesseract OCR. Files stay on the user&apos;s machine and no LLM API key is needed.
            </p>
          </div>
          <div>
            <div className="text-label-caps text-primary mb-xs">MISSING TESSERACT</div>
            <p className="text-body-md text-secondary">
              Normal MarkItDown conversions still work. Standalone image OCR shows a setup error until Tesseract is installed or <code className="text-code-sm text-primary">TESSERACT_CMD</code> points to <code className="text-code-sm text-primary">tesseract.exe</code>.
            </p>
          </div>
          <div>
            <div className="text-label-caps text-primary mb-xs">AUDIO SUPPORT</div>
            <p className="text-body-md text-secondary">
              Audio conversion depends on FFmpeg. If FFmpeg is missing, document and image conversion still work normally.
            </p>
          </div>
        </div>
      </section>
    </article>
  )
}

function CommandBox({ command, copied, onCopy }) {
  return (
    <div className="border border-primary bg-white">
      <div className="flex items-center justify-between border-b border-primary bg-surface-container-lowest px-sm py-xs gap-sm">
        <span className="text-label-caps text-secondary">COMMAND</span>
        <button
          type="button"
          onClick={() => onCopy(command)}
          className="inline-flex items-center gap-xs border border-primary bg-white px-xs py-[2px] text-label-caps text-primary hover:bg-primary hover:text-on-primary transition-colors"
          aria-label="Copy command"
        >
          <span className="material-symbols-outlined text-[14px]">{copied ? 'check' : 'content_copy'}</span>
          {copied ? 'COPIED' : 'COPY'}
        </button>
      </div>
      <pre className="max-h-[132px] overflow-auto custom-scrollbar p-sm">
        <code className="block text-code-sm text-primary whitespace-pre-wrap break-words leading-relaxed">{command}</code>
      </pre>
    </div>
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
        <p className="text-body-lg text-on-surface mb-lg">
          All document processing happens locally in your browser. Your files never leave your device. No data is transmitted to external servers during the conversion process.
        </p>
      </section>

      <section id="security-measures" className="mb-xl">
        <ul className="space-y-md">
          {[
            'File size limited to 16MB to prevent memory exhaustion',
            'Strict file type validation across all 12 supported formats',
            'No server-side file storage, client-side processing only',
            'Conversion history stored securely with Row Level Security',
            'CORS restrictions on all API endpoints',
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
          The MarkItDown Companion is the official browser extension designed to bridge your AI conversations with your markdown workflow. It allows you to seamlessly export your entire chat history from AI platforms directly into clean Markdown or PDF formats.
        </p>
        <p className="text-body-lg text-primary font-bold italic">
          Download and add the MarkItDown Companion Extension today to boost your workflow!
        </p>
        <div className="flex flex-wrap gap-4 mt-6">
          <a
            href="https://addons.mozilla.org/en-US/firefox/addon/markitdown/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 border border-primary bg-surface-container-lowest hover:bg-[#EBEBE6] transition-colors text-primary font-medium"
          >
            <img src="/firefox.svg" alt="Firefox logo" className="w-6 h-6" />
            Get for Firefox
          </a>
          <a
            href="https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 border border-primary bg-surface-container-lowest hover:bg-[#EBEBE6] transition-colors text-primary font-medium"
          >
            <img src="/chrome.svg" alt="Chrome logo" className="w-6 h-6" />
            Get for Chrome
          </a>
          <a
            href="https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 border border-primary bg-surface-container-lowest hover:bg-[#EBEBE6] transition-colors text-primary font-medium"
          >
            <img src="/edge.svg" alt="Edge logo" className="w-6 h-6" />
            Get for Edge
          </a>
        </div>
      </section>

      <section id="supported-ai-platforms" className="mb-xl">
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
        <div className="space-y-md">
          <div className="border border-primary p-md">
            <h3 className="text-headline-md text-primary mb-sm">Chat Export</h3>
            <p className="text-body-md text-secondary">Export entire conversation histories from supported platforms into perfectly formatted Markdown files or high-quality PDFs with a single click.</p>
          </div>
          <div className="border border-primary p-md">
            <h3 className="text-headline-md text-primary mb-sm">Live Token Tracking</h3>
            <p className="text-body-md text-secondary">Keep an eye on context window usage with live token tracking indicators injected directly into the AI platform's UI.</p>
          </div>
          <div className="border border-primary p-md">
            <h3 className="text-headline-md text-primary mb-sm">One-Click Sync</h3>
            <p className="text-body-md text-secondary">Save extracted snippets and markdown files directly to your MarkItDown instance workspace instantly.</p>
          </div>
        </div>
      </section>
    </article>
  )
}

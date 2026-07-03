import { useState } from 'react'
import { useSEO } from '../hooks/useSEO'

const NAV_ITEMS = [
  { id: 'getting-started', label: 'GETTING STARTED' },
  { id: 'supported-formats', label: 'SUPPORTED FORMATS' },
  { id: 'api-reference', label: 'API REFERENCE' },
  { id: 'security', label: 'SECURITY' },
  { id: 'extensions', label: 'EXTENSIONS' },
]

export default function DocumentationPage() {
  useSEO({
    title: 'Documentation',
    description: 'Read the official documentation for MarkItDown. Learn how to convert files, use the browser extension, integrate local APIs, and how we protect your security.',
    keywords: 'markitdown documentation, converter api, browser extension docs, markdown guide'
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

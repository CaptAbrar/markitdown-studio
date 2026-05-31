import { useState } from 'react'

const NAV_ITEMS = [
  { id: 'getting-started', label: 'GETTING STARTED' },
  { id: 'supported-formats', label: 'SUPPORTED FORMATS' },
  { id: 'api-reference', label: 'API REFERENCE' },
  { id: 'security', label: 'SECURITY' },
]

export default function DocumentationPage() {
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
                className={`text-label-caps block pb-xs text-left w-full transition-colors ${
                  activeSection === item.id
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
              className={`text-label-caps whitespace-nowrap pb-xs transition-colors ${
                activeSection === item.id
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
      <main className="flex-1 p-md md:p-xl">
        {activeSection === 'getting-started' && <GettingStarted />}
        {activeSection === 'supported-formats' && <SupportedFormats />}
        {activeSection === 'api-reference' && <ApiReference />}
        {activeSection === 'security' && <Security />}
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

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">Overview</h2>
        <p className="text-body-lg text-on-surface mb-lg">
          MarkItDown is a web-based document converter that transforms PDF, DOCX, and PPTX files into clean, structured Markdown. All processing happens locally in your browser — no files are uploaded to any server, ensuring maximum privacy.
        </p>
      </section>

      <div className="w-full border-b border-primary mb-xl" />

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">How to Convert</h2>
        <p className="text-body-lg text-on-surface mb-lg">
          Navigate to the Converter page, then drag and drop your file or click to browse. The system will automatically detect the file type and output clean Markdown.
        </p>
        <div className="bg-surface-container-lowest border border-primary p-md mb-lg">
          <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
            STEPS
          </div>
          <pre>
            <code className="text-code-md text-primary">
{`1. Go to CONVERTER page
2. Drag & drop your file (PDF, DOCX, PPTX)
3. Click "CONVERT TO MARKDOWN"
4. Copy or download the result`}
            </code>
          </pre>
        </div>
      </section>

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">File Limits</h2>
        <p className="text-body-lg text-on-surface mb-md">
          Files must be under 8MB. The converter supports PDF, DOCX, and PPTX formats in the free tier.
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
                  8 MB
                </td>
              </tr>
              <tr>
                <td className="text-code-md text-primary border-b border-outline-variant p-sm">
                  Supported Formats
                </td>
                <td className="text-body-md text-on-surface border-b border-outline-variant p-sm">
                  .pdf, .docx, .pptx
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
  return (
    <article className="max-w-3xl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-md">
          SUPPORTED FORMATS
        </h1>
        <div className="w-full border-b border-primary" />
      </header>

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">Free Tier</h2>
        <div className="space-y-md">
          {[
            { format: 'PDF', ext: '.pdf', desc: 'Portable Document Format. Text extraction with page separation.' },
            { format: 'DOCX', ext: '.docx', desc: 'Microsoft Word documents. Full structural conversion including headings, lists, and tables.' },
            { format: 'PPTX', ext: '.pptx', desc: 'PowerPoint presentations. Slide-by-slide text extraction with heading hierarchy.' },
          ].map((item) => (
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

      <div className="w-full border-b border-primary mb-xl" />

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">Pro Tier</h2>
        <p className="text-body-lg text-secondary mb-md">
          Upgrade to Pro to unlock additional format support:
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-md">
          {['Images (OCR)', 'Audio (Transcription)', 'Excel (.xlsx)', 'HTML', 'CSV', 'JSON', 'XML', 'ZIP Archives', 'YouTube URLs', 'EPubs'].map((f) => (
            <div key={f} className="border border-primary p-sm text-label-caps text-secondary text-center opacity-50">
              {f}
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

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">Client-Side API</h2>
        <p className="text-body-lg text-on-surface mb-lg">
          MarkItDown processes files entirely in the browser. The core conversion function accepts a File object and returns structured output.
        </p>
        <div className="bg-surface-container-lowest border border-primary p-md mb-lg">
          <div className="text-label-caps text-secondary mb-md border-b border-secondary pb-xs">
            CONVERTER.JS
          </div>
          <pre>
            <code className="text-code-md text-primary">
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
//   fileType: 'pdf' | 'docx' | 'pptx'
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

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">Privacy First</h2>
        <p className="text-body-lg text-on-surface mb-lg">
          All document processing happens locally in your browser. Your files never leave your device. No data is transmitted to external servers during the conversion process.
        </p>
      </section>

      <section className="mb-xl">
        <h2 className="text-headline-lg text-primary mb-md">Security Measures</h2>
        <ul className="space-y-md">
          {[
            'File size limited to 8MB to prevent memory exhaustion',
            'Strict file type validation (PDF, DOCX, PPTX only)',
            'No server-side file storage — client-side processing only',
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

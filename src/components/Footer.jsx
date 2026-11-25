import { Link } from 'react-router-dom'
import { EXTENSION_LINKS } from '../lib/seoConfig'

export default function Footer() {
  return (
    <footer className="w-full border-t border-primary bg-[#F4F4F0] mt-auto">
      <div className="max-w-[1120px] mx-auto px-md py-xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-lg pb-lg border-b border-primary">
          <div>
            <h2 className="text-label-caps text-primary mb-md">CONVERTERS</h2>
            <ul className="space-y-sm text-sm font-mono">
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/pdf-to-markdown">PDF to Markdown</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docx-to-markdown">DOCX to Markdown</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/pptx-to-markdown">PPTX to Markdown</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/xlsx-to-markdown">XLSX &amp; CSV to Markdown</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/epub-to-markdown">EPUB to Markdown</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/html-to-markdown">HTML, JSON &amp; XML</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-label-caps text-primary mb-md">PRODUCTS</h2>
            <ul className="space-y-sm text-sm font-mono">
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/">Web Converter</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/download/windows">Windows Desktop App</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/ai-chat-export">Companion Extension</Link></li>
              <li>
                <a
                  className="text-secondary hover:text-primary transition-colors"
                  href={EXTENSION_LINKS.microsoftStore}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Microsoft Store
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-label-caps text-primary mb-md">DOCUMENTATION</h2>
            <ul className="space-y-sm text-sm font-mono">
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs">Getting Started</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/supported-formats">Supported Formats</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/windows-app">Windows App Guide</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/api-reference">API Reference</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/security">Security &amp; Privacy</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/extensions">Extensions</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-label-caps text-primary mb-md">LEGAL &amp; INFO</h2>
            <ul className="space-y-sm text-sm font-mono">
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/privacy">Privacy Policy</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/terms">Terms of Service</Link></li>
              <li><a className="text-secondary hover:text-primary transition-colors" href="/llms.txt">LLMs.txt</a></li>
              <li><a className="text-secondary hover:text-primary transition-colors" href="/sitemap.xml">Sitemap</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-lg flex flex-col sm:flex-row justify-between items-center gap-md">
          <div className="text-label-caps text-primary">
            © 2026 <a href="https://neosparkx.com" target="_blank" rel="noopener noreferrer" className="hover:underline">NeoSparkX</a>. ALL RIGHTS RESERVED.
          </div>
          <div className="text-xs font-mono text-secondary">
            100% LOCAL DOCUMENT CONVERSION · ZERO SOURCE FILE UPLOADS
          </div>
        </div>
      </div>
    </footer>
  )
}

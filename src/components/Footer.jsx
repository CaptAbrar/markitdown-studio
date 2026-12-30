import { Link } from 'react-router-dom'
import { EXTENSION_LINKS, openMicrosoftStore } from '../lib/seoConfig'
import { useLanguage } from '../context/LanguageContext'

export default function Footer() {
  const { t } = useLanguage()
  return (
    <footer className="w-full border-t border-primary bg-[#F4F4F0] mt-auto">
      <div className="max-w-[1120px] mx-auto px-md py-xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-lg pb-lg border-b border-primary">
          <div>
            <h2 className="text-label-caps text-primary mb-md">{t('footer.converters')}</h2>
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
            <h2 className="text-label-caps text-primary mb-md">{t('footer.products')}</h2>
            <ul className="space-y-sm text-sm font-mono">
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/">{t('footer.webConverter')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/download/windows">{t('footer.windowsDesktopApp')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/ai-chat-export">{t('footer.companionExtension')}</Link></li>
              <li>
                <a
                  className="text-secondary hover:text-primary transition-colors"
                  href={EXTENSION_LINKS.microsoftStore}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={openMicrosoftStore}
                >
                  Microsoft Store
                </a>
              </li>
              <li>
                <a
                  className="text-secondary hover:text-primary transition-colors"
                  href={EXTENSION_LINKS.githubRepo}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub (Open Source)
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-label-caps text-primary mb-md">{t('footer.documentation')}</h2>
            <ul className="space-y-sm text-sm font-mono">
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs">{t('footer.gettingStarted')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/supported-formats">{t('footer.supportedFormats')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/windows-app">{t('footer.windowsAppGuide')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/api-reference">{t('footer.apiReference')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/security">{t('footer.securityPrivacy')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/docs/extensions">{t('footer.extensions')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/resources">{t('footer.guidesComparisons')}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-label-caps text-primary mb-md">{t('footer.legalInfo')}</h2>
            <ul className="space-y-sm text-sm font-mono">
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/privacy">{t('footer.privacyPolicy')}</Link></li>
              <li><Link className="text-secondary hover:text-primary transition-colors" to="/terms">{t('footer.termsOfService')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-lg flex flex-col sm:flex-row justify-between items-center gap-md">
          <div className="text-label-caps text-primary">
            © 2026 <a href="https://neosparkx.com" target="_blank" rel="noopener noreferrer" className="hover:underline">NeoSparkX</a>. {t('footer.allRightsReserved')}
          </div>
          <div className="text-xs font-mono text-secondary">
            {t('footer.tagline')}
          </div>
        </div>
      </div>
    </footer>
  )
}

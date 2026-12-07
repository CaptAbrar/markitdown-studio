import { useState, useEffect, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSEO } from '../hooks/useSEO'
import { DOWNLOAD_FAQS, EXTENSION_LINKS } from '../lib/seoConfig'
import { trackSeoFunnelEvent } from '../lib/api'
import MicrosoftStoreBadge from '../components/MicrosoftStoreBadge'

const DOWNLOAD_URL = EXTENSION_LINKS.windowsInstaller

const DESKTOP_FORMATS = [
  'PDF',
  'DOCX',
  'PPTX',
  'XLSX / XLS',
  'CSV',
  'JSON / XML',
  'HTML',
  'TXT / MD',
  'EPUB',
  'ZIP Archives',
  'Outlook MSG',
  'Images (Local OCR)',
  'Audio (MP3 / WAV / M4A)',
]

export default function DownloadWindowsPage() {
  const location = useLocation()
  const shouldAutoDownload = Boolean(location.state?.autoDownload)
  const [downloadTriggered, setDownloadTriggered] = useState(false)
  const [countdown, setCountdown] = useState(shouldAutoDownload ? 2 : 0)

  useSEO()

  const triggerDownload = useCallback(() => {
    trackSeoFunnelEvent('windows_cta_click', '/download/windows')
    const link = document.createElement('a')
    link.href = DOWNLOAD_URL
    link.setAttribute('download', 'MarkItDown Setup 1.1.1.exe')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setDownloadTriggered(true)
  }, [])

  useEffect(() => {
    if (!shouldAutoDownload) return undefined

    const downloadTimer = setTimeout(() => {
      triggerDownload()
    }, 1200)

    const countdownInterval = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => {
      clearTimeout(downloadTimer)
      clearInterval(countdownInterval)
    }
  }, [shouldAutoDownload, triggerDownload])

  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary py-xl px-md">
      <div className="max-w-[1024px] mx-auto">
        {/* Breadcrumb & Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-xl">
          <nav aria-label="Breadcrumb" className="inline-flex items-center gap-2 text-label-caps text-secondary">
            <Link to="/" className="hover:text-primary transition-colors">
              HOME
            </Link>
            <span>/</span>
            <span className="text-primary">DOWNLOAD FOR WINDOWS</span>
          </nav>
          <Link
            to="/docs/windows-app"
            className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors"
          >
            WINDOWS DOCUMENTATION
            <span className="material-symbols-outlined text-[16px] ml-xs">arrow_forward</span>
          </Link>
        </div>

        {/* Download Hero */}
        <div className="border-2 border-primary bg-white p-lg md:p-xl mb-xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-lg">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-xs text-xs font-mono text-secondary">
                <span className={`w-2 h-2 bg-black ${shouldAutoDownload && !downloadTriggered ? 'animate-ping' : ''}`} />
                <span className="font-bold text-primary">
                  {downloadTriggered
                    ? 'DOWNLOAD INITIATED'
                    : shouldAutoDownload && countdown > 0
                      ? `STARTING IN ${countdown}S...`
                      : 'WINDOWS 10 & 11 (X64)'}
                </span>
                <span>·</span>
                <span>MarkItDown Setup 1.1.1.exe</span>
                <span>·</span>
                <span>352.2 MB (All-in-One Bundle)</span>
              </div>

              <h1 className="text-display-lg-mobile md:text-5xl font-bold text-primary leading-tight">
                Download MarkItDown for Windows
              </h1>

              <p className="text-body-md text-secondary max-w-xl leading-relaxed">
                Offline Windows desktop converter powered by the bundled Microsoft MarkItDown Python engine, free local Tesseract OCR, and FFmpeg/FFprobe. Zero Python, pip, or CLI setup required.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={DOWNLOAD_URL}
                  download="MarkItDown Setup 1.1.1.exe"
                  onClick={() => {
                    trackSeoFunnelEvent('windows_cta_click', '/download/windows')
                    setDownloadTriggered(true)
                  }}
                  className="inline-flex items-center justify-center gap-2 border border-black bg-black text-white px-6 py-3 font-bold text-label-caps shadow-[4px_4px_0px_0px_#FF6B00] hover:translate-x-0.5 hover:translate-y-0.5 transition-transform"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  {downloadTriggered ? 'DOWNLOAD AGAIN (.EXE)' : 'DOWNLOAD INSTALLER (.EXE)'}
                </a>
                <Link
                  to="/pdf-to-markdown"
                  className="inline-flex items-center justify-center gap-2 border border-black bg-[#F4F4F0] text-black px-5 py-3 font-bold text-label-caps hover:bg-black hover:text-white transition-colors"
                >
                  OR CONVERT IN BROWSER →
                </Link>
              </div>
            </div>

            <div className="border border-primary bg-[#F4F4F0] p-md shrink-0 flex flex-col items-start gap-xs lg:max-w-[280px]">
              <span className="text-label-caps text-primary font-bold">
                GET IT VIA MICROSOFT STORE
              </span>
              <MicrosoftStoreBadge />
              <span className="text-code-sm text-secondary">
                Official Store release · Automatic updates · Zero SmartScreen warning
              </span>
            </div>
          </div>
        </div>

        {/* Bundled Formats & Capabilities */}
        <section className="mb-xl border border-primary bg-white p-lg shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <h2 className="text-headline-md text-primary mb-sm">
            WHAT&apos;S BUNDLED INSIDE THE WINDOWS APP
          </h2>
          <p className="text-body-md text-secondary mb-md">
            Everything runs 100% locally on your PC. Raw documents, scanned images, Outlook messages, and audio files never leave your machine.
          </p>
          <div className="flex flex-wrap gap-2 mb-lg">
            {DESKTOP_FORMATS.map((fmt) => (
              <span key={fmt} className="border border-primary bg-[#F4F4F0] px-3 py-1 text-xs font-mono font-bold text-primary">
                {fmt}
              </span>
            ))}
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="border border-primary p-4 bg-[#F4F4F0]">
              <h3 className="text-label-caps text-primary mb-1">MICROSOFT MARKITDOWN</h3>
              <p className="text-sm text-secondary">Packaged worker executable with no Python or pip commands needed.</p>
            </div>
            <div className="border border-primary p-4 bg-[#F4F4F0]">
              <h3 className="text-label-caps text-primary mb-1">OFFLINE TESSERACT OCR</h3>
              <p className="text-sm text-secondary">Extracts text from JPG, PNG, WEBP, TIFF, BMP, and GIF images with zero API keys.</p>
            </div>
            <div className="border border-primary p-4 bg-[#F4F4F0]">
              <h3 className="text-label-caps text-primary mb-1">BUNDLED FFMPEG + SYNC</h3>
              <p className="text-sm text-secondary">Includes FFmpeg/FFprobe for audio workflows and syncs Markdown history with your web account.</p>
            </div>
          </div>
        </section>

        {/* Windows SmartScreen & Installation Guide */}
        <section className="mb-xl">
          <div className="border border-primary bg-[#F4F4F0] p-lg md:p-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex items-center gap-sm mb-sm">
              <span className="material-symbols-outlined text-primary text-[28px]">shield</span>
              <h2 className="text-headline-lg text-primary">
                WINDOWS DEFENDER SMARTSCREEN INSTALLATION GUIDE
              </h2>
            </div>

            <div className="w-full h-[1px] bg-primary mb-lg" />

            <div className="border border-primary bg-white p-md mb-xl flex items-start gap-md">
              <span className="material-symbols-outlined text-primary text-[24px] shrink-0 mt-0.5">info</span>
              <div>
                <p className="text-label-caps text-primary font-bold mb-xs">
                  WHY DOES WINDOWS SHOW THIS WARNING?
                </p>
                <p className="text-body-md text-secondary leading-relaxed">
                  Because the direct <code>.exe</code> build is an independent developer installer, Microsoft Defender SmartScreen displays an <strong className="text-primary">&quot;unrecognized app&quot;</strong> notice on first run. The app runs locally on your PC and does not upload your private files. To skip SmartScreen completely, install via the Microsoft Store badge above.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
              <div className="border border-primary bg-white flex flex-col justify-between shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <div className="p-md border-b border-primary bg-[#F4F4F0]">
                  <span className="text-label-caps text-primary font-bold flex items-center gap-xs">
                    <span className="w-6 h-6 bg-primary text-on-primary flex items-center justify-center text-xs font-mono">1</span>
                    CLICK &quot;MORE INFO&quot;
                  </span>
                  <p className="text-body-md text-secondary mt-xs">
                    When the blue <strong className="text-primary">&quot;Windows protected your PC&quot;</strong> dialog appears, click the underlined link.
                  </p>
                </div>
                <div className="p-md bg-[#005A9E] flex items-center justify-center min-h-[260px] overflow-hidden">
                  <img
                    src="/smartscreen-step1.png"
                    alt="Step 1: Click More info on Windows Defender SmartScreen dialog"
                    loading="lazy"
                    className="max-h-[280px] w-auto border border-black/20 shadow-md object-contain"
                  />
                </div>
              </div>

              <div className="border border-primary bg-white flex flex-col justify-between shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <div className="p-md border-b border-primary bg-[#F4F4F0]">
                  <span className="text-label-caps text-primary font-bold flex items-center gap-xs">
                    <span className="w-6 h-6 bg-primary text-on-primary flex items-center justify-center text-xs font-mono">2</span>
                    CLICK &quot;RUN ANYWAY&quot;
                  </span>
                  <p className="text-body-md text-secondary mt-xs">
                    The dialog will expand to display the installer details. Click the <strong className="text-primary">&quot;Run anyway&quot;</strong> button at the bottom.
                  </p>
                </div>
                <div className="p-md bg-[#005A9E] flex items-center justify-center min-h-[260px] overflow-hidden">
                  <img
                    src="/smartscreen-step2.jpg"
                    alt="Step 2: Click Run anyway on Windows Defender SmartScreen dialog"
                    loading="lazy"
                    className="max-h-[280px] w-auto border border-black/20 shadow-md object-contain"
                  />
                </div>
              </div>
            </div>

            <div className="mt-lg border border-primary bg-white p-md flex items-center justify-between flex-wrap gap-md">
              <div className="flex items-center gap-sm">
                <span className="w-6 h-6 bg-primary text-on-primary flex items-center justify-center text-xs font-mono shrink-0">3</span>
                <div>
                  <p className="text-label-caps text-primary font-bold">READY TO USE</p>
                  <p className="text-body-md text-secondary">
                    MarkItDown finishes installing and launches your local offline converter workspace automatically.
                  </p>
                </div>
              </div>
              <Link
                to="/docs/windows-app"
                className="text-label-caps text-primary border border-primary px-md py-xs hover:bg-primary hover:text-on-primary transition-colors text-xs inline-flex items-center gap-xs"
              >
                DESKTOP DOCUMENTATION
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Windows Desktop FAQs */}
        <section className="mb-lg">
          <h2 className="text-headline-lg text-primary mb-md">WINDOWS DESKTOP APP FAQ</h2>
          <div className="space-y-md">
            {DOWNLOAD_FAQS.map((faq) => (
              <div key={faq.q} className="border border-primary bg-white p-md">
                <h3 className="text-headline-md text-primary mb-xs">{faq.q}</h3>
                <p className="text-body-md text-secondary leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

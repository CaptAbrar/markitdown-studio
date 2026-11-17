import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSEO } from '../hooks/useSEO'
import MicrosoftStoreBadge from '../components/MicrosoftStoreBadge'

const DOWNLOAD_URL = 'https://pub-743250f1de4e4e668d9799b3c3cb9334.r2.dev/MarkItDown%20Setup%201.0.0.exe'

export default function DownloadWindowsPage() {
  const [downloadTriggered, setDownloadTriggered] = useState(false)
  const [countdown, setCountdown] = useState(2)

  useSEO({
    title: 'Downloading MarkItDown for Windows — Thank You',
    description: 'Downloading MarkItDown Windows desktop app. Offline document conversion, bundled OCR, and Microsoft MarkItDown engine.',
    keywords: 'download markitdown, windows app, markitdown setup, desktop converter, smartscreen guide'
  })

  const triggerDownload = () => {
    const link = document.createElement('a')
    link.href = DOWNLOAD_URL
    link.setAttribute('download', 'MarkItDown Setup 1.0.0.exe')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setDownloadTriggered(true)
  }

  useEffect(() => {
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
  }, [])

  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary py-xl px-md">
      <div className="max-w-[1024px] mx-auto">
        
        {/* Navigation */}
        <div className="flex items-center justify-between mb-xl">
          <Link
            to="/"
            className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] mr-xs">arrow_back</span>
            BACK TO HOME
          </Link>
          <Link
            to="/docs"
            className="inline-flex items-center text-label-caps text-secondary hover:text-primary transition-colors"
          >
            VIEW DOCUMENTATION
            <span className="material-symbols-outlined text-[16px] ml-xs">arrow_forward</span>
          </Link>
        </div>

        {/* Minimal & Sleek Thank You / Download Hero */}
        <div className="border border-primary bg-white p-lg md:p-xl mb-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-lg">
            <div>
              <div className="flex items-center gap-xs text-xs font-mono text-secondary mb-xs">
                <span className={`w-2 h-2 rounded-full ${downloadTriggered ? 'bg-black' : 'bg-black animate-ping'}`} />
                <span className="font-bold text-primary">
                  {downloadTriggered ? 'DOWNLOAD INITIATED' : `STARTING IN ${countdown}S...`}
                </span>
                <span>·</span>
                <span>MarkItDown Setup 1.0.0.exe</span>
                <span>·</span>
                <span>Windows x64 (346.6 MB)</span>
              </div>

              <h1 className="text-display-lg-mobile md:text-display-lg text-primary mb-xs">
                THANK YOU FOR DOWNLOADING
              </h1>

              <p className="text-body-md text-secondary">
                Your download should start automatically. If it didn&apos;t start,{' '}
                <a
                  href={DOWNLOAD_URL}
                  onClick={() => setDownloadTriggered(true)}
                  className="text-primary font-bold underline hover:opacity-75"
                >
                  click here to download manually
                </a>.
              </p>
            </div>

            <div className="border border-primary bg-[#F4F4F0] p-md shrink-0 flex flex-col items-start gap-xs">
              <span className="text-label-caps text-primary font-bold">
                GET IT VIA MICROSOFT STORE
              </span>
              <MicrosoftStoreBadge />
              <span className="text-code-sm text-secondary">
                Automatic updates, no SmartScreen warning
              </span>
            </div>
          </div>
        </div>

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

            {/* Explanatory Notice */}
            <div className="border border-primary bg-white p-md mb-xl flex items-start gap-md">
              <span className="material-symbols-outlined text-primary text-[24px] shrink-0 mt-0.5">info</span>
              <div>
                <p className="text-label-caps text-primary font-bold mb-xs">
                  WHY DOES WINDOWS SHOW THIS WARNING?
                </p>
                <p className="text-body-md text-secondary leading-relaxed">
                  Because MarkItDown Desktop is a newly released independent developer build, Microsoft Defender SmartScreen displays an <strong className="text-primary">&quot;unrecognized app&quot;</strong> notice on first run. The app is 100% safe, runs locally on your PC, and does not upload your private files.
                </p>
              </div>
            </div>

            {/* Step-by-Step Visual Guide */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
              
              {/* Step 1 */}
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
                    alt="Step 1: Click More info on Windows SmartScreen"
                    className="max-h-[280px] w-auto border border-black/20 shadow-md object-contain"
                  />
                </div>
              </div>

              {/* Step 2 */}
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
                    alt="Step 2: Click Run anyway on Windows SmartScreen"
                    className="max-h-[280px] w-auto border border-black/20 shadow-md object-contain"
                  />
                </div>
              </div>

            </div>

            {/* Step 3 Note */}
            <div className="mt-lg border border-primary bg-white p-md flex items-center justify-between flex-wrap gap-md">
              <div className="flex items-center gap-sm">
                <span className="w-6 h-6 bg-primary text-on-primary flex items-center justify-center text-xs font-mono shrink-0">3</span>
                <div>
                  <p className="text-label-caps text-primary font-bold">READY TO USE</p>
                  <p className="text-body-md text-secondary">
                    MarkItDown will finish installing and launch your local offline converter workspace automatically.
                  </p>
                </div>
              </div>
              <Link
                to="/docs#desktop-app"
                className="text-label-caps text-primary border border-primary px-md py-xs hover:bg-primary hover:text-on-primary transition-colors text-xs inline-flex items-center gap-xs"
              >
                DESKTOP DOCUMENTATION
                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
              </Link>
            </div>

          </div>
        </section>

      </div>
    </main>
  )
}

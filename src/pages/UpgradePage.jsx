export default function UpgradePage() {
  return (
    <main className="flex-grow flex flex-col items-center justify-center px-md md:px-xl py-xxl mx-auto max-w-screen-2xl w-full">
      {/* Header */}
      <div className="w-full text-center mb-xl">
        <h1 className="text-display-lg font-bold tracking-tighter uppercase mb-md text-primary">
          UPGRADE
        </h1>
        <p className="text-body-lg max-w-2xl mx-auto text-on-surface">
          Select the plan that fits your archival needs. Our system is built on precision and raw utility.
        </p>
      </div>

      {/* Pricing Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-lg w-full max-w-5xl">
        {/* Free Tier */}
        <div className="border border-primary p-xl flex flex-col relative bg-[#F4F4F0]">
          <div className="mb-lg">
            <h2 className="text-headline-lg font-bold mb-sm text-primary">FREE</h2>
            <div className="text-display-lg font-bold text-primary">
              $0<span className="text-body-md align-baseline">/mo</span>
            </div>
          </div>
          <div className="flex-grow border-t border-primary pt-md mb-xl">
            <ul className="space-y-md">
              {['PDF Conversion', 'DOCX Conversion', 'PPTX Conversion'].map((feature) => (
                <li key={feature} className="flex items-start gap-sm">
                  <span className="material-symbols-outlined mt-1 text-primary">check</span>
                  <span className="text-body-md text-primary">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            className="w-full border border-primary py-4 text-label-caps opacity-30 cursor-not-allowed text-primary"
            disabled
          >
            CURRENT PLAN
          </button>
        </div>

        {/* Pro Tier */}
        <div className="border border-primary p-xl flex flex-col relative bg-primary text-on-primary md:-translate-y-4 md:scale-105 transition-transform">
          <div className="mb-lg">
            <h2 className="text-headline-lg font-bold mb-sm">PRO</h2>
            <div className="text-display-lg font-bold">
              $12<span className="text-body-md align-baseline">/mo</span>
            </div>
          </div>
          <div className="flex-grow border-t border-[#F4F4F0] pt-md mb-xl">
            <ul className="space-y-md">
              {[
                'Everything in Free',
                'Images (EXIF metadata & OCR)',
                'Audio (EXIF & Transcription)',
                'Excel, HTML, CSV, JSON, XML',
                'ZIP Files (Iterates over contents)',
                'YouTube URLs & EPubs',
              ].map((feature) => (
                <li key={feature} className="flex items-start gap-sm">
                  <span className="material-symbols-outlined mt-1">check</span>
                  <span className="text-body-md">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            className="w-full bg-[#F4F4F0] text-primary py-4 text-label-caps hover:bg-surface-variant transition-colors border border-[#F4F4F0]"
            onClick={() => alert('Upgrade flow coming soon! This is a mock for now.')}
          >
            UPGRADE TO PRO
          </button>
        </div>
      </div>
    </main>
  )
}

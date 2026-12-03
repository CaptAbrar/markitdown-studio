import { useSEO } from '../hooks/useSEO'

export default function PrivacyPage() {
  useSEO({
    title: 'Privacy Policy',
    description: 'Privacy policy for MarkItDown. Learn how we process your documents 100% locally in your browser with no server-side data uploads.',
    keywords: 'privacy policy, local processing, data security'
  })
  return (
    <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary uppercase border-b border-primary pb-sm mb-lg">
          PRIVACY POLICY
        </h1>
        <p className="text-body-lg text-secondary">
          Last updated: June 2, 2026
        </p>
      </header>

      <div className="prose max-w-none text-body-md text-primary space-y-lg">
        <section id="information-we-collect">
          <h2 className="text-headline-md font-bold mb-md uppercase">1. Information We Collect</h2>
          <p>
            When you use MarkItDown, provided by <strong>NeoSparkX Software Agency</strong>, we process your files entirely within your web browser. 
            <strong> We do not upload, store, or transmit your files to any external servers. </strong> 
            All document conversion happens locally on your device.
          </p>
        </section>

        <section id="use-of-information">
          <h2 className="text-headline-md font-bold mb-md uppercase">2. Use of Information</h2>
          <p>
            If you create an account to save your conversion history, we collect 
            your email address and basic profile information solely for authentication and providing the service.
          </p>
        </section>

        <section id="local-storage">
          <h2 className="text-headline-md font-bold mb-md uppercase">3. Local Storage</h2>
          <p>
            We may use local storage in your browser to save your preferences and session state 
            so that you can access them seamlessly. You can clear this data at any time through your browser settings.
          </p>
        </section>

        <section id="third-party-services">
          <h2 className="text-headline-md font-bold mb-md uppercase">4. Third-Party Services</h2>
          <p>
            We use Clerk for authentication and Cloudflare R2 for synced conversion history storage. Your account data (such as email) 
            is managed securely by Clerk, and recent conversion history is stored privately in Cloudflare R2 with automatic 4-day retention. Your raw source files are converted locally and never uploaded to external conversion servers.
          </p>
        </section>

        <section id="open-source-acknowledgement">
          <h2 className="text-headline-md font-bold mb-md uppercase">5. Open Source Acknowledgement</h2>
          <p>
            This site and its core conversion functionality have been made based on the open-source Microsoft MarkItDown repository: 
            <a href="https://github.com/microsoft/markitdown" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline ml-1">
              https://github.com/microsoft/markitdown
            </a>.
          </p>
        </section>

        <section id="companion-extension">
          <h2 className="text-headline-md font-bold mb-md uppercase">6. MarkItDown Companion Extension</h2>
          <p className="mb-sm">
            If you install the MarkItDown Companion browser extension, we process additional data specific to its functionality:
          </p>
          <ul className="list-disc pl-lg space-y-sm mb-md">
            <li><strong>Personal Communications (Chat Logs):</strong> The extension extracts your conversational chat logs from AI platforms (Claude, ChatGPT, and Gemini) when you use the export or save functionality.</li>
            <li><strong>Token Usage Data:</strong> The extension tracks the number of tokens generated in your conversations to provide usage statistics.</li>
          </ul>
          <p>
            <strong>All data collected by the extension is stored locally on your device.</strong> We do not share, sell, or transmit your extension data or chat logs to any external servers. Data extraction, parsing, and export generation happens entirely locally on your machine.
          </p>
        </section>

        <section id="desktop-app">
          <h2 className="text-headline-md font-bold mb-md uppercase">7. MarkItDown Windows Desktop App</h2>
          <p>
            The Windows desktop application (<strong>Markitdown desktop</strong>) converts your selected files locally on your Windows device using its bundled conversion, OCR, and media runtime. Raw source files never leave your computer. If you sign in through the official browser authentication handoff, conversion metadata and Markdown history are synced securely to your MarkItDown account in Cloudflare R2 using the same protections described above.
          </p>
        </section>

        <section id="changes-to-policy">
          <h2 className="text-headline-md font-bold mb-md uppercase">8. Changes to This Policy</h2>
          <p>
            NeoSparkX Software Agency reserves the right to update this Privacy Policy from time to time. We will notify you of any changes by posting 
            the new Privacy Policy on this page.
          </p>
        </section>

        <section id="contact-us">
          <h2 className="text-headline-md font-bold mb-md uppercase">9. Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, please contact us at support@neosparkx.com.
          </p>
        </section>
      </div>
    </main>
  )
}

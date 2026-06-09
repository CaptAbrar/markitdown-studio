import { useSEO } from '../hooks/useSEO'

export default function TermsPage() {
  useSEO({
    title: 'Terms of Service',
    description: 'Terms of service for using MarkItDown, a free local document to Markdown converter.',
    keywords: 'terms of service, terms of use, legal agreement'
  })
  return (
    <main className="flex-grow w-full max-w-[1024px] mx-auto px-md py-xl md:py-xxl">
      <header className="mb-xl">
        <h1 className="text-display-lg-mobile md:text-display-lg text-primary uppercase border-b border-primary pb-sm mb-lg">
          TERMS OF SERVICE
        </h1>
        <p className="text-body-lg text-secondary">
          Last updated: June 1, 2026
        </p>
      </header>

      <div className="prose max-w-none text-body-md text-primary space-y-lg">
        <section id="acceptance-of-terms">
          <h2 className="text-headline-md font-bold mb-md uppercase">1. Acceptance of Terms</h2>
          <p>
            By accessing or using MarkItDown, provided by <strong>NeoSparkX Software Agency</strong>, you agree to be bound by these Terms of Service. 
            If you disagree with any part of the terms, you may not access the service.
          </p>
        </section>

        <section id="description-of-service">
          <h2 className="text-headline-md font-bold mb-md uppercase">2. Description of Service</h2>
          <p>
            MarkItDown is a web-based utility that converts various document formats (such as PDF, DOCX, PPTX, and more) 
            into Markdown. The service processes your files entirely locally within your browser.
          </p>
        </section>

        <section id="user-content">
          <h2 className="text-headline-md font-bold mb-md uppercase">3. User Content</h2>
          <p>
            Since all document processing occurs locally on your device, you retain full ownership and responsibility 
            for the content of the files you convert. NeoSparkX Software Agency does not claim any ownership rights to your files.
          </p>
        </section>

        <section id="open-source-acknowledgement">
          <h2 className="text-headline-md font-bold mb-md uppercase">4. Open Source Acknowledgement</h2>
          <p>
            This service utilizes the core concepts and functionality based on the open-source Microsoft MarkItDown project. You can find the original repository at: 
            <a href="https://github.com/microsoft/markitdown" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline ml-1">
              https://github.com/microsoft/markitdown
            </a>.
          </p>
        </section>

        <section id="disclaimer-of-warranties">
          <h2 className="text-headline-md font-bold mb-md uppercase">5. Disclaimer of Warranties</h2>
          <p>
            The service is provided "as is" and "as available" without any warranties of any kind. 
            NeoSparkX Software Agency does not guarantee that the conversion output will be 100% accurate, error-free, or meet your specific requirements.
          </p>
        </section>

        <section id="limitation-of-liability">
          <h2 className="text-headline-md font-bold mb-md uppercase">6. Limitation of Liability</h2>
          <p>
            In no event shall NeoSparkX Software Agency be liable for any indirect, incidental, special, consequential, 
            or punitive damages arising out of or related to your use of the service.
          </p>
        </section>

        <section id="changes-to-terms">
          <h2 className="text-headline-md font-bold mb-md uppercase">7. Changes to Terms</h2>
          <p>
            NeoSparkX Software Agency reserves the right to modify or replace these Terms at any time. Your continued use of the service 
            after any changes constitutes your acceptance of the new Terms.
          </p>
        </section>
      </div>
    </main>
  )
}

export default function TermsPage() {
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
        <section>
          <h2 className="text-headline-md font-bold mb-md uppercase">1. Acceptance of Terms</h2>
          <p>
            By accessing or using MarkItDown, you agree to be bound by these Terms of Service. 
            If you disagree with any part of the terms, you may not access the service.
          </p>
        </section>

        <section>
          <h2 className="text-headline-md font-bold mb-md uppercase">2. Description of Service</h2>
          <p>
            MarkItDown is a web-based utility that converts various document formats (such as PDF, DOCX, and PPTX) 
            into Markdown. The service processes your files locally within your browser.
          </p>
        </section>

        <section>
          <h2 className="text-headline-md font-bold mb-md uppercase">3. Pro Tier Subscriptions</h2>
          <p>
            Certain advanced features and formats are available exclusively to our Pro Tier subscribers. 
            Pro Tier subscriptions are billed on a recurring basis. You may cancel your subscription at any time.
          </p>
        </section>

        <section>
          <h2 className="text-headline-md font-bold mb-md uppercase">4. User Content</h2>
          <p>
            Since all document processing occurs locally, you retain full ownership and responsibility 
            for the content of the files you convert. MarkItDown does not claim any ownership rights to your files.
          </p>
        </section>

        <section>
          <h2 className="text-headline-md font-bold mb-md uppercase">5. Disclaimer of Warranties</h2>
          <p>
            The service is provided "as is" and "as available" without any warranties of any kind. 
            We do not guarantee that the conversion output will be 100% accurate, error-free, or meet your specific requirements.
          </p>
        </section>

        <section>
          <h2 className="text-headline-md font-bold mb-md uppercase">6. Limitation of Liability</h2>
          <p>
            In no event shall MarkItDown be liable for any indirect, incidental, special, consequential, 
            or punitive damages arising out of or related to your use of the service.
          </p>
        </section>

        <section>
          <h2 className="text-headline-md font-bold mb-md uppercase">7. Changes to Terms</h2>
          <p>
            We reserve the right to modify or replace these Terms at any time. Your continued use of the service 
            after any changes constitute your acceptance of the new Terms.
          </p>
        </section>
      </div>
    </main>
  )
}

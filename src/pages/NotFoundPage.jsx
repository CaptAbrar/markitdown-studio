import { Link } from 'react-router-dom'
import { useSEO } from '../hooks/useSEO'
import { NOINDEX_ROBOTS } from '../lib/seoConfig'

export default function NotFoundPage() {
  useSEO({
    title: 'Page Not Found',
    description: 'The requested MarkItDown page does not exist. Explore our free browser Markdown converters, Windows desktop app, and documentation.',
    robots: NOINDEX_ROBOTS,
  })

  return (
    <main className="flex-grow bg-[#F4F4F0] text-primary px-6 py-20 flex items-center justify-center">
      <div className="max-w-xl w-full border-2 border-black bg-white p-8 md:p-12 shadow-[8px_8px_0px_0px_#000] space-y-6">
        <div className="text-label-caps inline-block border border-black bg-[#F4F4F0] px-3 py-1">
          HTTP 404 · NOT FOUND
        </div>
        <h1 className="text-display-lg-mobile font-bold text-black">
          This page does not exist.
        </h1>
        <p className="text-body-md text-neutral-700 leading-relaxed">
          The URL you followed may have moved or been mistyped. Jump straight to a working converter or documentation page below.
        </p>
        <div className="grid sm:grid-cols-2 gap-3 pt-2">
          <Link
            to="/"
            className="text-center border border-black bg-black text-white py-3 text-label-caps hover:bg-white hover:text-black transition-colors"
          >
            GO TO HOME
          </Link>
          <Link
            to="/pdf-to-markdown"
            className="text-center border border-black bg-[#F4F4F0] text-black py-3 text-label-caps hover:bg-black hover:text-white transition-colors"
          >
            PDF TO MARKDOWN
          </Link>
          <Link
            to="/download/windows"
            className="text-center border border-black bg-[#F4F4F0] text-black py-3 text-label-caps hover:bg-black hover:text-white transition-colors"
          >
            WINDOWS DESKTOP APP
          </Link>
          <Link
            to="/docs"
            className="text-center border border-black bg-[#F4F4F0] text-black py-3 text-label-caps hover:bg-black hover:text-white transition-colors"
          >
            DOCUMENTATION
          </Link>
        </div>
      </div>
    </main>
  )
}

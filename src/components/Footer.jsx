import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="w-full border-t border-primary bg-[#F4F4F0] mt-auto">
      <div className="max-w-[1024px] mx-auto flex flex-col md:flex-row justify-between items-center py-xl px-md w-full gap-md">
        <div className="text-label-caps text-primary">
          © 2026 <a href="https://neosparkx.com" target="_blank" rel="noopener noreferrer" className="hover:underline">NeoSparkX</a>. ALL RIGHTS RESERVED.
        </div>
        <nav className="flex gap-lg">
          <Link
            className="text-label-caps text-secondary hover:text-primary transition-colors duration-200"
            to="/privacy"
          >
            PRIVACY
          </Link>
          <Link
            className="text-label-caps text-secondary hover:text-primary transition-colors duration-200"
            to="/terms"
          >
            TERMS
          </Link>
          {/* <a
            className="text-label-caps text-secondary hover:text-primary transition-colors duration-200"
            href="https://github.com/nabil24024004/MarkItDown"
            target="_blank"
            rel="noopener noreferrer"
          >
            GITHUB
          </a> */}
        </nav>
      </div>
    </footer>
  )
}

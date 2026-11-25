import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const linkClass = ({ isActive }) =>
    `text-label-caps transition-colors duration-200 px-sm py-xs ${
      isActive
        ? 'text-primary border-b-2 border-primary pb-1'
        : 'text-secondary hover:text-primary'
    }`

  return (
    <header className="bg-[#F4F4F0] w-full border-b border-primary z-50 sticky top-0">
      <div className="max-w-[1120px] mx-auto flex justify-between items-center py-md px-md w-full h-[64px]">
        {/* Logo */}
        <NavLink
          to="/"
          className="text-headline-md tracking-widest text-primary"
          style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, letterSpacing: '0.1em' }}
        >
          MARKITDOWN
        </NavLink>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden md:flex gap-md items-center">
          {user ? (
            <>
              <NavLink to="/" end className={linkClass}>
                CONVERTER
              </NavLink>
              <NavLink to="/history" className={linkClass}>
                HISTORY
              </NavLink>
              <NavLink to="/download/windows" className={linkClass}>
                WINDOWS APP
              </NavLink>
              <NavLink to="/docs" className={linkClass}>
                DOCS
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/pdf-to-markdown" className={linkClass}>
                CONVERTERS
              </NavLink>
              <NavLink to="/ai-chat-export" className={linkClass}>
                EXTENSION
              </NavLink>
              <NavLink to="/download/windows" className={linkClass}>
                WINDOWS APP
              </NavLink>
              <NavLink to="/docs" className={linkClass}>
                DOCS
              </NavLink>
            </>
          )}
        </nav>

        {/* Desktop Auth Area */}
        <div className="hidden md:flex items-center gap-md">
          {user ? (
            <>
              <NavLink
                to="/profile"
                className="text-code-md text-secondary hover:text-primary transition-colors truncate max-w-[160px]"
                title={user.email}
              >
                {user.user_metadata?.username || user.email}
              </NavLink>
              <button
                onClick={handleSignOut}
                className="text-label-caps text-primary border border-primary px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-200"
              >
                LOGOUT
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200"
            >
              LOGIN / SIGNUP
            </NavLink>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          className="md:hidden text-primary p-xs border border-primary hover:bg-primary hover:text-on-primary transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
          id="mobile-menu-toggle"
        >
          <span className="material-symbols-outlined">
            {mobileOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-primary bg-[#F4F4F0]">
          <nav aria-label="Mobile navigation" className="flex flex-col px-md py-md gap-sm">
            {user ? (
              <>
                <NavLink
                  to="/"
                  end
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps py-sm border-b border-outline-variant text-primary"
                >
                  CONVERTER
                </NavLink>
                <NavLink
                  to="/history"
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps py-sm border-b border-outline-variant text-secondary"
                >
                  HISTORY
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/pdf-to-markdown"
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps py-sm border-b border-outline-variant text-secondary"
                >
                  PDF TO MARKDOWN
                </NavLink>
                <NavLink
                  to="/docx-to-markdown"
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps py-sm border-b border-outline-variant text-secondary"
                >
                  DOCX TO MARKDOWN
                </NavLink>
                <NavLink
                  to="/ai-chat-export"
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps py-sm border-b border-outline-variant text-secondary"
                >
                  BROWSER EXTENSION
                </NavLink>
              </>
            )}

            <NavLink
              to="/download/windows"
              onClick={() => setMobileOpen(false)}
              className="text-label-caps py-sm border-b border-outline-variant text-secondary"
            >
              WINDOWS DESKTOP APP
            </NavLink>
            <NavLink
              to="/docs"
              onClick={() => setMobileOpen(false)}
              className="text-label-caps py-sm border-b border-outline-variant text-secondary"
            >
              DOCUMENTATION
            </NavLink>

            {user ? (
              <div className="pt-md mt-sm">
                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="block text-code-md text-secondary hover:text-primary transition-colors truncate mb-sm"
                >
                  {user.user_metadata?.username || user.email}
                </NavLink>
                <button
                  onClick={() => {
                    handleSignOut()
                    setMobileOpen(false)
                  }}
                  className="w-full text-label-caps text-center text-primary border border-primary py-sm hover:bg-primary hover:text-on-primary transition-colors"
                >
                  LOGOUT
                </button>
              </div>
            ) : (
              <div className="mt-sm">
                <NavLink
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block text-label-caps text-center text-on-primary bg-primary py-sm"
                >
                  LOGIN / SIGNUP
                </NavLink>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}

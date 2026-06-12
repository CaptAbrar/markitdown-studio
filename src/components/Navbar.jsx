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

  return (
    <header className="bg-[#F4F4F0] w-full border-b border-primary z-50 sticky top-0">
      <div className="max-w-[1024px] mx-auto flex justify-between items-center py-md px-md w-full h-[64px]">
        {/* Logo */}
        <NavLink
          to="/"
          className="text-headline-md tracking-widest text-primary"
          style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, letterSpacing: '0.1em' }}
        >
          MARKITDOWN
        </NavLink>

        {/* Desktop Nav */}
        {user && (
          <nav className="hidden md:flex gap-lg items-center">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `text-label-caps transition-colors duration-200 px-sm py-xs ${
                  isActive
                    ? 'text-primary border-b-2 border-primary pb-1'
                    : 'text-secondary hover:text-primary'
                }`
              }
            >
              CONVERTER
            </NavLink>
            <NavLink
              to="/history"
              className={({ isActive }) =>
                `text-label-caps transition-colors duration-200 px-sm py-xs ${
                  isActive
                    ? 'text-primary border-b-2 border-primary pb-1'
                    : 'text-secondary hover:text-primary'
                }`
              }
            >
              HISTORY
            </NavLink>
            <NavLink
              to="/docs"
              className={({ isActive }) =>
                `text-label-caps transition-colors duration-200 px-sm py-xs ${
                  isActive
                    ? 'text-primary border-b-2 border-primary pb-1'
                    : 'text-secondary hover:text-primary'
                }`
              }
            >
              DOCUMENTATION
            </NavLink>
          </nav>
        )}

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
            <>
              <NavLink
                to="/docs"
                className={({ isActive }) =>
                  `text-label-caps transition-colors duration-200 px-sm py-xs ${
                    isActive
                      ? 'text-primary border-b-2 border-primary pb-1'
                      : 'text-secondary hover:text-primary'
                  }`
                }
              >
                DOCUMENTATION
              </NavLink>
              <NavLink
                to="/login"
                className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200"
              >
                LOGIN / SIGNUP
              </NavLink>
            </>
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
          <nav className="flex flex-col px-md py-md gap-md">
            {user && (
              <>
                <NavLink
                  to="/"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `text-label-caps py-sm border-b border-outline-variant ${
                      isActive ? 'text-primary' : 'text-secondary'
                    }`
                  }
                >
                  CONVERTER
                </NavLink>
                <NavLink
                  to="/history"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `text-label-caps py-sm border-b border-outline-variant ${
                      isActive ? 'text-primary' : 'text-secondary'
                    }`
                  }
                >
                  HISTORY
                </NavLink>
                <NavLink
                  to="/docs"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `text-label-caps py-sm border-b border-outline-variant ${
                      isActive ? 'text-primary' : 'text-secondary'
                    }`
                  }
                >
                  DOCUMENTATION
                </NavLink>
              </>
            )}

            {/* Mobile Auth */}
            {user ? (
              <div className="border-t border-primary pt-md mt-sm">
                <NavLink 
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="block text-code-md text-secondary hover:text-primary transition-colors truncate mb-sm"
                >
                  {user.user_metadata?.username || user.email}
                </NavLink>
                <button
                  onClick={() => { handleSignOut(); setMobileOpen(false) }}
                  className="w-full text-label-caps text-center text-primary border border-primary py-sm hover:bg-primary hover:text-on-primary transition-colors"
                >
                  LOGOUT
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-sm mt-sm">
                <NavLink
                  to="/docs"
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps text-center text-primary border border-primary py-sm hover:bg-primary hover:text-on-primary transition-colors"
                >
                  DOCUMENTATION
                </NavLink>
                <NavLink
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps text-center text-on-primary bg-primary py-sm"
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

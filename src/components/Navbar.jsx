import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../context/LanguageContext'
import { hasGrowthAdminToken } from '../lib/api'
import LanguageSwitcher from './LanguageSwitcher'

function getUserInitials(name, email) {
  const cleanName = (name || '').trim()
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return cleanName.slice(0, 2).toUpperCase()
  }
  const emailHandle = (email || 'U').split('@')[0].trim()
  return emailHandle.slice(0, 2).toUpperCase() || 'U'
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null)
  const [isGrowthAdmin, setIsGrowthAdmin] = useState(() => hasGrowthAdminToken())
  const { user, signOut } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()

  useEffect(() => {
    const sync = () => setIsGrowthAdmin(hasGrowthAdminToken())
    window.addEventListener('growth-admin-auth-change', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('growth-admin-auth-change', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const displayName = user?.user_metadata?.username || user?.email || 'Account'
  const initials = getUserInitials(user?.user_metadata?.username, user?.email)
  const showAvatar = Boolean(user?.imageUrl && failedAvatarUrl !== user.imageUrl)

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
        <nav aria-label="Main navigation" className="hidden md:flex gap-sm lg:gap-md items-center">
          {user ? (
            <>
              <NavLink to="/" end className={linkClass}>
                {t('nav.converter')}
              </NavLink>
              <NavLink to="/history" className={linkClass}>
                {t('nav.history')}
              </NavLink>
              <NavLink to="/download/windows" className={linkClass}>
                {t('nav.windowsApp')}
              </NavLink>
              <NavLink to="/resources" className={linkClass}>
                {t('nav.guides')}
              </NavLink>
              <NavLink to="/docs" className={linkClass}>
                {t('nav.docs')}
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/pdf-to-markdown" className={linkClass}>
                {t('nav.converters')}
              </NavLink>
              <NavLink to="/ai-chat-export" className={linkClass}>
                {t('nav.extension')}
              </NavLink>
              <NavLink to="/download/windows" className={linkClass}>
                {t('nav.windowsApp')}
              </NavLink>
              <NavLink to="/resources" className={linkClass}>
                {t('nav.guides')}
              </NavLink>
              <NavLink to="/docs" className={linkClass}>
                {t('nav.docs')}
              </NavLink>
            </>
          )}
        </nav>

        {/* Desktop Auth Area */}
        <div className="hidden md:flex items-center gap-sm">
          <LanguageSwitcher />
          {isGrowthAdmin && (
            <NavLink
              to="/admin/growth"
              className={({ isActive }) =>
                `h-[38px] inline-flex items-center px-3 border border-primary text-label-caps transition-colors ${
                  isActive
                    ? 'bg-black text-white'
                    : 'bg-[#FF6B00] text-black hover:bg-black hover:text-white'
                }`
              }
            >
              {t('nav.console')}
            </NavLink>
          )}
          {user ? (
            <>
              <NavLink
                to="/profile"
                aria-label={`Open profile for ${displayName}`}
                title={`View profile (${user.email})`}
                className={({ isActive }) =>
                  `group h-[38px] inline-flex items-center border border-primary transition-all duration-150 ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-none'
                      : 'bg-white text-primary shadow-[2px_2px_0px_0px_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none hover:bg-primary hover:text-on-primary'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`w-[36px] h-full border-r border-primary flex items-center justify-center shrink-0 font-mono text-[11px] font-bold tracking-wider overflow-hidden transition-colors ${
                        isActive
                          ? 'bg-[#FF6B00] text-black'
                          : 'bg-primary text-on-primary group-hover:bg-[#FF6B00] group-hover:text-black'
                      }`}
                    >
                      {showAvatar ? (
                        <img
                          src={user.imageUrl}
                          alt=""
                          width="36"
                          height="36"
                          onError={() => setFailedAvatarUrl(user.imageUrl)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        initials
                      )}
                    </span>
                    <span className="px-2.5 flex flex-col justify-center min-w-0 leading-none">
                      <span
                        className={`font-mono text-[9px] font-bold tracking-[0.14em] uppercase transition-colors ${
                          isActive
                            ? 'text-[#FF6B00]'
                            : 'text-secondary group-hover:text-[#FF6B00]'
                        }`}
                      >
                        {t('nav.profile')}
                      </span>
                      <span className="font-mono text-xs font-bold truncate max-w-[115px] lg:max-w-[155px] mt-[2px]">
                        {displayName}
                      </span>
                    </span>
                    <span
                      className={`material-symbols-outlined text-[16px] pr-2 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                        isActive
                          ? 'text-on-primary'
                          : 'text-secondary group-hover:text-on-primary'
                      }`}
                      aria-hidden="true"
                    >
                      chevron_right
                    </span>
                  </>
                )}
              </NavLink>
              <button
                onClick={handleSignOut}
                className="h-[38px] inline-flex items-center text-label-caps text-primary border border-primary px-3 hover:bg-primary hover:text-on-primary transition-colors duration-200"
              >
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              className="text-label-caps text-on-primary bg-primary border border-primary px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-200"
            >
              {t('nav.loginSignup')}
            </NavLink>
          )}
        </div>

        {/* Mobile Controls (Language Switcher + Menu Toggle) */}
        <div className="md:hidden flex items-center gap-xs">
          <LanguageSwitcher compact />
          <button
            className="text-primary p-xs border border-primary hover:bg-primary hover:text-on-primary transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            id="mobile-menu-toggle"
          >
            <span className="material-symbols-outlined">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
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
                  {t('nav.converter')}
                </NavLink>
                <NavLink
                  to="/history"
                  onClick={() => setMobileOpen(false)}
                  className="text-label-caps py-sm border-b border-outline-variant text-secondary"
                >
                  {t('nav.history')}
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
                  {t('nav.browserExtension')}
                </NavLink>
              </>
            )}

            <NavLink
              to="/download/windows"
              onClick={() => setMobileOpen(false)}
              className="text-label-caps py-sm border-b border-outline-variant text-secondary"
            >
              {t('nav.windowsDesktopApp')}
            </NavLink>
            <NavLink
              to="/resources"
              onClick={() => setMobileOpen(false)}
              className="text-label-caps py-sm border-b border-outline-variant text-secondary"
            >
              {t('nav.guidesTools')}
            </NavLink>
            {isGrowthAdmin && (
              <NavLink
                to="/admin/growth"
                onClick={() => setMobileOpen(false)}
                className="text-label-caps py-sm border-b border-outline-variant text-[#FF6B00] font-bold"
              >
                {t('nav.console')}
              </NavLink>
            )}
            <NavLink
              to="/docs"
              onClick={() => setMobileOpen(false)}
              className="text-label-caps py-sm border-b border-outline-variant text-secondary"
            >
              {t('nav.documentation')}
            </NavLink>

            {user ? (
              <div className="pt-md mt-sm space-y-sm">
                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center justify-between border border-primary transition-colors ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'bg-white text-primary shadow-[2px_2px_0px_0px_#000] hover:bg-primary hover:text-on-primary'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center min-w-0">
                        <span
                          className={`w-10 h-10 border-r border-primary flex items-center justify-center shrink-0 font-mono text-xs font-bold overflow-hidden ${
                            isActive
                              ? 'bg-[#FF6B00] text-black'
                              : 'bg-primary text-on-primary group-hover:bg-[#FF6B00] group-hover:text-black'
                          }`}
                        >
                          {showAvatar ? (
                            <img
                              src={user.imageUrl}
                              alt=""
                              width="40"
                              height="40"
                              onError={() => setFailedAvatarUrl(user.imageUrl)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            initials
                          )}
                        </span>
                        <div className="px-3 py-1.5 min-w-0 leading-tight">
                          <span
                            className={`block font-mono text-[10px] font-bold tracking-[0.14em] uppercase ${
                              isActive
                                ? 'text-[#FF6B00]'
                                : 'text-secondary group-hover:text-[#FF6B00]'
                            }`}
                          >
                            {t('nav.viewProfile')}
                          </span>
                          <span className="block font-mono text-xs font-bold truncate">
                            {displayName}
                          </span>
                        </div>
                      </div>
                      <span
                        className="material-symbols-outlined text-[18px] pr-3 shrink-0"
                        aria-hidden="true"
                      >
                        chevron_right
                      </span>
                    </>
                  )}
                </NavLink>
                <button
                  onClick={() => {
                    handleSignOut()
                    setMobileOpen(false)
                  }}
                  className="w-full text-label-caps text-center text-primary border border-primary py-sm hover:bg-primary hover:text-on-primary transition-colors"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <div className="mt-sm">
                <NavLink
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block text-label-caps text-center text-on-primary bg-primary py-sm"
                >
                  {t('nav.loginSignup')}
                </NavLink>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}

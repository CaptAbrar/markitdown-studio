import { useLayoutEffect } from 'react'
import { BrowserRouter, HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, isClerkConfigured, useAuth } from './hooks/useAuth'
import { LanguageProvider } from './context/LanguageContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import ExtensionTickerBar from './components/ExtensionTickerBar'
import ExtensionReviewPrompt from './components/ExtensionReviewPrompt'
import DesktopUpdateBanner from './components/DesktopUpdateBanner'
import OpenSourceNewsflashBanner from './components/OpenSourceNewsflashBanner'
import Footer from './components/Footer'
import AuthPage from './pages/AuthPage'
import AuthCallback from './pages/AuthCallback'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ProfilePage from './pages/ProfilePage'
import ConverterPage from './pages/ConverterPage'
import HistoryPage from './pages/HistoryPage'
import DocumentationPage from './pages/DocumentationPage'
import PrivacyPage from './pages/PrivacyPage'
import TermsPage from './pages/TermsPage'
import LandingPage from './pages/LandingPage'
import DownloadWindowsPage from './pages/DownloadWindowsPage'
import ThankYouPage from './pages/ThankYouPage'
import FormatConverterPage from './pages/FormatConverterPage'
import AiChatExportPage from './pages/AiChatExportPage'
import ResourcesHubPage from './pages/ResourcesHubPage'
import DynamicSeoPage from './pages/DynamicSeoPage'
import NotFoundPage from './pages/NotFoundPage'
import DesktopApp from './components/DesktopApp'

const isDesktop = Boolean(window.markitdown?.isElectron)

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView()
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [pathname, hash])

  return null
}

function LocalModeAuthNotice() {
  return (
    <main className="flex-grow flex items-center justify-center px-md py-xl">
      <div className="max-w-lg w-full border border-primary bg-white p-lg shadow-[4px_4px_0px_0px_#000]">
        <p className="text-label-caps text-secondary mb-xs">LOCAL OSS MODE</p>
        <h1 className="text-headline-md text-primary mb-sm">Cloud Accounts Are Optional</h1>
        <p className="text-body-md text-secondary mb-md">
          This self-hosted build is running completely locally without cloud authentication credentials.
          All document conversions work directly in your browser with zero uploads.
        </p>
        <p className="font-mono text-xs text-secondary border-t border-outline-variant pt-sm mb-md">
          To enable optional account sync and history, copy <strong>.env.example</strong> to <strong>.env.local</strong> and configure <strong>VITE_CLERK_PUBLISHABLE_KEY</strong>.
        </p>
        <a
          href="/pdf-to-markdown"
          className="inline-flex items-center justify-center border border-primary bg-primary text-on-primary px-md py-sm text-label-caps hover:bg-white hover:text-primary transition-colors"
        >
          Open Local Converter
        </a>
      </div>
    </main>
  )
}

function RootRoute() {
  const { user } = useAuth()
  // Render LandingPage immediately while Clerk checks session so crawlers and
  // first-time visitors never hit a blank LOADING... placeholder.
  return (
    <>
      <DesktopUpdateBanner />
      {user ? <ConverterPage /> : <LandingPage />}
    </>
  )
}

export default function App() {
  if (isDesktop) {
    return (
      <LanguageProvider>
        <HashRouter>
          <ScrollToTop />
          <AuthProvider>
            <DesktopApp />
          </AuthProvider>
        </HashRouter>
      </LanguageProvider>
    )
  }

  return (
    <LanguageProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AuthProvider>
          <div className="min-h-screen flex flex-col bg-[#F4F4F0] text-primary antialiased">
          <OpenSourceNewsflashBanner />
          <Navbar />
          <ExtensionTickerBar />
          <Routes>
            <Route path="/login" element={isClerkConfigured ? <AuthPage /> : <LocalModeAuthNotice />} />
            <Route path="/auth/callback" element={isClerkConfigured ? <AuthCallback /> : <LocalModeAuthNotice />} />
            <Route path="/forgot-password" element={isClerkConfigured ? <ForgotPasswordPage /> : <LocalModeAuthNotice />} />
            <Route path="/reset-password" element={isClerkConfigured ? <ResetPasswordPage /> : <LocalModeAuthNotice />} />
            <Route path="/" element={<RootRoute />} />
            <Route path="/pdf-to-markdown" element={<FormatConverterPage />} />
            <Route path="/docx-to-markdown" element={<FormatConverterPage />} />
            <Route path="/pptx-to-markdown" element={<FormatConverterPage />} />
            <Route path="/xlsx-to-markdown" element={<FormatConverterPage />} />
            <Route path="/epub-to-markdown" element={<FormatConverterPage />} />
            <Route path="/html-to-markdown" element={<FormatConverterPage />} />
            <Route path="/ai-chat-export" element={<AiChatExportPage />} />
            <Route path="/resources" element={<ResourcesHubPage />} />
            <Route path="/convert/:slug" element={<DynamicSeoPage />} />
            <Route path="/guides/:slug" element={<DynamicSeoPage />} />
            <Route path="/compare/:slug" element={<DynamicSeoPage />} />
            <Route path="/download" element={<Navigate to="/download/windows" replace />} />
            <Route path="/download/windows" element={<DownloadWindowsPage />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/uninstall" element={<ThankYouPage />} />
            <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/docs" element={<DocumentationPage />} />
            <Route path="/docs/getting-started" element={<Navigate to="/docs" replace />} />
            <Route path="/docs/:section" element={<DocumentationPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <Footer />
            <ExtensionReviewPrompt />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  )
}

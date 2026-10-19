import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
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
import DesktopApp from './components/DesktopApp'

const isDesktop = Boolean(window.markitdown?.isElectron)

function RootRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <main className="flex-grow flex items-center justify-center">
        <div className="text-label-caps text-secondary animate-pulse">
          LOADING...
        </div>
      </main>
    )
  }

  return user ? <ConverterPage /> : <LandingPage />
}

export default function App() {
  if (isDesktop) {
    return (
      <BrowserRouter>
        <AuthProvider>
          <DesktopApp />
        </AuthProvider>
      </BrowserRouter>
    )
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col bg-[#F4F4F0] text-primary antialiased">
          <Navbar />
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/" element={<RootRoute />} />
            <Route path="/download" element={<DownloadWindowsPage />} />
            <Route path="/download/windows" element={<DownloadWindowsPage />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/uninstall" element={<ThankYouPage />} />
            <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/docs" element={<DocumentationPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
          </Routes>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}

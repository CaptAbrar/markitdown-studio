import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import './index.css'
import App from './App.jsx'
import { isElectronApp } from './lib/desktopAuth'

const DEFAULT_PROD_CLERK_KEY = ''
const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || DEFAULT_PROD_CLERK_KEY
const isDesktop = isElectronApp()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isDesktop ? (
      <App />
    ) : (
      <ClerkProvider
        publishableKey={publishableKey}
        signInUrl="/login"
        signUpUrl="/login?mode=signup"
        afterSignOutUrl="/login"
      >
        <App />
      </ClerkProvider>
    )}
  </StrictMode>
)

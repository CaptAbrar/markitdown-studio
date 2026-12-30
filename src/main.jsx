import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/react'
import './index.css'
import App from './App.jsx'
import { isElectronApp } from './lib/desktopAuth'

const publishableKey = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim()
const isDesktop = isElectronApp()
const useClerk = !isDesktop && Boolean(publishableKey)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {useClerk ? (
      <ClerkProvider
        publishableKey={publishableKey}
        signInUrl="/login"
        signUpUrl="/login?mode=signup"
        afterSignOutUrl="/login"
      >
        <App />
      </ClerkProvider>
    ) : (
      <App />
    )}
  </StrictMode>
)

import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function ResetPasswordPage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <main className="flex-grow flex items-center justify-center">
        <div className="text-label-caps text-secondary animate-pulse">LOADING...</div>
      </main>
    )
  }

  return <Navigate to={user ? '/profile' : '/forgot-password'} replace />
}

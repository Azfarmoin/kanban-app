'use client'
import dynamic from 'next/dynamic'
import { useAuth } from './AuthProvider'
import { AuthScreen } from './AuthScreen'

// The board depends on browser-only APIs and dates relative to today, so it renders on the client only.
const Board = dynamic(() => import('./App'), { ssr: false })

function Splash({ label }: { label: string }) {
  return (
    <div className="auth-splash" aria-busy="true" aria-live="polite">
      <span className="auth-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export default function Shell() {
  const { session, loading, signOut } = useAuth()

  if (loading) return <Splash label="Connecting to Supabase…" />
  if (!session) return <AuthScreen />

  return <Board userId={session.user.id} email={session.user.email ?? ''} onSignOut={signOut} />
}

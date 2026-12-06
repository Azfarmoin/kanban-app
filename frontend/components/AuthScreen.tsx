'use client'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from './AuthProvider'

type Mode = 'signin' | 'signup'

export function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const switchMode = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    setError(null)
    setNotice(null)
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setNotice(null)

    const cleanEmail = email.trim()
    if (!cleanEmail) return setError('Enter your email address.')
    if (mode === 'signup' && password.length < 6) {
      return setError('Choose a password with at least 6 characters.')
    }
    if (!password) return setError('Enter your password.')

    setBusy(true)
    try {
      if (mode === 'signin') {
        const result = await signIn(cleanEmail, password)
        if (result.error) {
          setError(
            /confirm/i.test(result.error)
              ? 'Your email is not confirmed yet. Open the confirmation link in your inbox, then sign in.'
              : result.error,
          )
        }
      } else {
        const result = await signUp(cleanEmail, password, fullName.trim())
        if (result.error) {
          setError(result.error)
        } else if (result.needsConfirmation) {
          setNotice('Account created. Check your inbox for a confirmation link, then sign in.')
          setMode('signin')
          setPassword('')
        } else {
          setNotice('Account created. Loading your board…')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <section className="auth-brand" aria-label="Fieldwork">
        <div className="eyebrow">
          <i />
          <em>Fieldwork</em>
          <span>Mobile app relaunch</span>
        </div>
        <div>
          <h1>
            Sprint <em>fourteen</em>
          </h1>
          <p>Plan the work, ship on time, and keep the whole team in step. Your board follows you across devices.</p>
        </div>
        <ul className="auth-feats">
          <li>Five renamable columns and drag-and-drop planning</li>
          <li>Checklists, comments and deadline tracking</li>
          <li>Private board, secured by Supabase Auth</li>
        </ul>
      </section>

      <section className="auth-panel" aria-label="Account">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Account action">
            <button type="button" role="tab" id="tab-signin" aria-controls="auth-form" aria-selected={mode === 'signin'} onClick={() => switchMode('signin')}>
              Sign in
            </button>
            <button type="button" role="tab" id="tab-signup" aria-controls="auth-form" aria-selected={mode === 'signup'} onClick={() => switchMode('signup')}>
              Create account
            </button>
          </div>

          <form id="auth-form" role="tabpanel" aria-labelledby={mode === 'signin' ? 'tab-signin' : 'tab-signup'} onSubmit={submit} noValidate>
            <h2>
              {mode === 'signin' ? (
                <>Welcome <b>back</b></>
              ) : (
                <>Create <b>account</b></>
              )}
            </h2>

            {mode === 'signup' && (
              <label>
                Full name
                <input
                  name="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  placeholder="Aisha Khan"
                  maxLength={80}
                />
              </label>
            )}

            <label>
              Email
              <input
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                placeholder="you@studio.com"
                required
                autoFocus
              />
            </label>

            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <span className="auth-pass">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder="At least 6 characters"
                  minLength={6}
                  required
                />
                <button type="button" className="auth-eye" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </span>
            </div>

            <div aria-live="polite">
              {error && <p className="auth-alert err" role="alert">{error}</p>}
              {notice && <p className="auth-alert ok" role="status">{notice}</p>}
            </div>

            <button className="btn primary auth-submit" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>

            <p className="auth-note">
              {mode === 'signin' ? (
                <>New to Fieldwork? <button type="button" className="auth-link" onClick={() => switchMode('signup')}>Create an account</button>.</>
              ) : (
                <>Already have an account? <button type="button" className="auth-link" onClick={() => switchMode('signin')}>Sign in</button>.</>
              )}
            </p>
          </form>
        </div>
      </section>
    </div>
  )
}

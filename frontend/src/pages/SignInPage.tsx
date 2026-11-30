import { motion } from 'framer-motion'
import { useState } from 'react'
import GoogleSignIn from '../components/auth/GoogleSignIn'
import { NMark } from '../components/brand/NMark'
import { DataStorm } from '../features/intro/DataStorm'
import { Button, Input, cn, focusRing } from '../ui'

/* ---------------- AUTHENTICATION ---------------- */

export function SignIn({
  onLogin,
  onClose,
}: {
  onLogin: (token: string) => void
  onClose?: () => void
}) {
  type AuthMode = 'login' | 'register' | 'forgot' | 'resend'
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const resetMessages = () => {
    setError('')
    setMessage('')
  }

  const switchMode = (next: AuthMode) => {
    resetMessages()
    setPassword('')
    setConfirmPassword('')
    setMode(next)
  }

  const readError = (
    payload: {
      error?: { message?: string }
      detail?: string
      message?: string
    } | null | undefined,
    fallback: string
  ) =>
    payload?.error?.message || payload?.detail || payload?.message || fallback

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    resetMessages()
    setLoading(true)

    try {
      if (mode === 'register') {
        if (password.length < 12) {
          throw new Error('Your password must contain at least 12 characters.')
        }
        if (password !== confirmPassword) {
          throw new Error('The passwords do not match.')
        }

        const response = await fetch('/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(readError(payload, 'Registration failed. Please try again.'))
        setMessage(payload?.message || 'Account created. Check your email for the verification link.')
        setMode('login')
        setPassword('')
        setConfirmPassword('')
        return
      }

      if (mode === 'forgot' || mode === 'resend') {
        const endpoint = mode === 'forgot' ? '/auth/forgot-password' : '/auth/resend-verification'
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase() }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(readError(payload, 'Unable to process your request. Please try again.'))
        setMessage(payload?.message || (mode === 'forgot'
          ? 'If an eligible account exists, password-reset instructions will be sent.'
          : 'If an eligible account exists, verification instructions will be sent.'))
        return
      }

      const response = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || typeof payload.access_token !== 'string') {
        throw new Error(readError(payload, 'Sign-in failed. Check your credentials and try again.'))
      }

      const verifyResponse = await fetch('/auth/me', {
        method: 'GET',
        headers: { Authorization: `Bearer ${payload.access_token}` },
      })
      if (!verifyResponse.ok) {
        if (verifyResponse.status === 403) {
          throw new Error('Your email may not be verified yet. Use Resend verification to request a new link.')
        }
        throw new Error('Your session could not be verified. Please sign in again.')
      }
      onLogin(payload.access_token)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to NIORYX.')
    } finally {
      setLoading(false)
    }
  }

  const title = mode === 'register' ? 'Create your account'
    : mode === 'forgot' ? 'Reset your password'
    : mode === 'resend' ? 'Verify your email'
    : 'Operator sign in'

  const subtitle = mode === 'register' ? 'Create a NIORYX account to screen transactions, open cases and keep evidence.'
    : mode === 'forgot' ? 'We will email you a secure password-reset link.'
    : mode === 'resend' ? 'We will email you a new verification link.'
    : 'Public data stays visible to everyone. Sign in to act on it.'

  const submitLabel = mode === 'register' ? 'Create account'
    : mode === 'forgot' ? 'Send reset link'
    : mode === 'resend' ? 'Send verification link'
    : 'Sign in'

  const link = cn('cursor-pointer rounded-sm border-0 bg-transparent p-1 text-sm text-fg-2 hover:text-fg', focusRing)

  return (
    <motion.main
      className="nx-ds fixed inset-0 z-40 overflow-y-auto bg-ink font-sans text-fg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <DataStorm mode="ambient" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgb(7_9_12/0.9),rgb(7_9_12/0.55)_60%,rgb(7_9_12/0.2))]" />

      <div className="relative flex min-h-full flex-col items-center justify-center gap-6 px-4 py-10">
        <div className="flex items-center gap-3">
          <NMark size={34} />
          <span className="font-display text-lg font-semibold tracking-[0.2em]">NIORYX</span>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          aria-labelledby="auth-title"
          className="w-full max-w-md rounded-xl border border-line-strong bg-surface-1/85 p-6 shadow-overlay backdrop-blur-md sm:p-8"
        >
          <h1 id="auth-title" className="m-0 font-display text-2xl font-semibold">{title}</h1>
          <p className="m-0 mt-2 mb-6 text-sm text-fg-3">{subtitle}</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate={false}>
            <Input
              label="Email address"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="name@company.com"
            />

            {(mode === 'login' || mode === 'register') && (
              <Input
                label="Password"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={mode === 'register' ? 12 : undefined}
                value={password}
                onChange={event => setPassword(event.target.value)}
                placeholder={mode === 'register' ? 'At least 12 characters' : 'Your password'}
                hint={mode === 'register' ? 'At least 12 characters. You will verify your email before signing in.' : undefined}
              />
            )}

            {mode === 'register' && (
              <Input
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                value={confirmPassword}
                onChange={event => setConfirmPassword(event.target.value)}
              />
            )}

            {error && (
              <p role="alert" className="m-0 rounded-md border border-danger/35 bg-danger/5 px-3 py-2 text-sm text-fg-2">{error}</p>
            )}
            {message && (
              <p role="status" className="m-0 rounded-md border border-risk-low/35 bg-risk-low/5 px-3 py-2 text-sm text-fg-2">{message}</p>
            )}

            <Button type="submit" variant="primary" loading={loading} className="w-full">
              {loading ? 'Working…' : submitLabel}
            </Button>
          </form>

          {mode === 'login' && <GoogleSignIn onLogin={onLogin} />}

          <div className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-1 border-t border-line pt-4">
            {mode === 'login' ? (
              <>
                <button type="button" onClick={() => switchMode('register')} className={link}>Create an account</button>
                <button type="button" onClick={() => switchMode('forgot')} className={link}>Forgot password?</button>
                <button type="button" onClick={() => switchMode('resend')} className={link}>Resend verification</button>
              </>
            ) : (
              <button type="button" onClick={() => switchMode('login')} className={link}>← Back to sign in</button>
            )}
          </div>
        </motion.section>

        {onClose && (
          <button type="button" onClick={onClose} className={link}>← Back to the dashboard</button>
        )}
        <span className="flex justify-center gap-4 text-xs">
          <a href="/privacy.html" className={link}>Privacy</a>
          <a href="/terms.html" className={link}>Terms</a>
        </span>
      </div>
    </motion.main>
  )
}
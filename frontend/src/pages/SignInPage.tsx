import { motion } from 'framer-motion'
import { useState } from 'react'
import GoogleSignIn from '../components/auth/GoogleSignIn'
import { NMark } from '../components/brand/NMark'
import { authLinkStyle } from './authStyles'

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

  const title = mode === 'register' ? 'CREATE ACCOUNT'
    : mode === 'forgot' ? 'RESET PASSWORD'
    : mode === 'resend' ? 'EMAIL VERIFICATION'
    : 'SECURE ACCESS / NX-001'

  const submitLabel = mode === 'register' ? 'CREATE SECURE ACCOUNT'
    : mode === 'forgot' ? 'REQUEST RESET LINK'
    : mode === 'resend' ? 'RESEND VERIFICATION'
    : 'SECURE SIGN IN'

  return (
    <motion.main
      className="intro-screen observer-intro nx-awakening"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7 }}
      style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '32px 20px', position: 'relative' }}
    >
      <div className="nx-awakening-grid" />
      <div className="nx-awakening-vignette" />
      <div className="nx-awakening-beam" />

      <div style={{ position: 'absolute', top: 28, left: 32, display: 'flex', alignItems: 'center', gap: 12 }}>
        <NMark size={42} animated />
        <span style={{ color: '#d8d5c9', fontSize: 11, letterSpacing: '2px' }}>
          AVYRNEX LABS / PROJECT 001
        </span>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        style={{
          position: 'relative', zIndex: 2, width: '100%', maxWidth: 430,
          padding: '42px 36px', background: 'rgba(12, 15, 18, 0.88)',
          border: '1px solid rgba(205, 185, 125, 0.24)', borderRadius: 12,
          boxShadow: '0 24px 90px rgba(0,0,0,0.42)', backdropFilter: 'blur(18px)',
        }}
      >
        <div style={{ color: '#cbb77c', fontSize: 10, letterSpacing: '3px', marginBottom: 14 }}>
          {title}
        </div>
        <h1 style={{ color: '#f2eee3', fontSize: 34, letterSpacing: '5px', margin: '0 0 8px' }}>
          NIORYX<span style={{ color: '#cbb77c' }}>.</span>
        </h1>
        <p style={{ color: '#999b9d', fontSize: 13, margin: '0 0 30px' }}>
          {mode === 'register' ? 'Create your secure intelligence workspace account.'
            : mode === 'forgot' ? 'Request a secure password-reset link.'
            : mode === 'resend' ? 'Request a new email-verification link.'
            : 'Sign in to your intelligence workspace.'}
        </p>

        <form onSubmit={handleSubmit}>
          <label style={{ display: 'block', color: '#c8c4b8', fontSize: 11, letterSpacing: '1px', marginBottom: 9 }}>
            EMAIL ADDRESS
          </label>
          <input
            type="email" autoComplete="username" required value={email}
            onChange={event => setEmail(event.target.value)} placeholder="name@company.com"
            style={{ width: '100%', boxSizing: 'border-box', padding: '14px 13px', marginBottom: 22,
              color: '#f3f0e8', background: '#111619', border: '1px solid #343a3b',
              borderRadius: 5, outlineColor: '#cbb77c' }}
          />

          {(mode === 'login' || mode === 'register') && <>
            <label style={{ display: 'block', color: '#c8c4b8', fontSize: 11, letterSpacing: '1px', marginBottom: 9 }}>
              PASSWORD
            </label>
            <input
              type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required minLength={mode === 'register' ? 12 : undefined} value={password}
              onChange={event => setPassword(event.target.value)}
              placeholder={mode === 'register' ? 'At least 12 characters' : 'Enter your password'}
              style={{ width: '100%', boxSizing: 'border-box', padding: '14px 13px', marginBottom: 20,
                color: '#f3f0e8', background: '#111619', border: '1px solid #343a3b',
                borderRadius: 5, outlineColor: '#cbb77c' }}
            />
          </>}

          {mode === 'register' && <>
            <label style={{ display: 'block', color: '#c8c4b8', fontSize: 11, letterSpacing: '1px', marginBottom: 9 }}>
              CONFIRM PASSWORD
            </label>
            <input
              type="password" autoComplete="new-password" required minLength={12}
              value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)}
              placeholder="Confirm your password"
              style={{ width: '100%', boxSizing: 'border-box', padding: '14px 13px', marginBottom: 20,
                color: '#f3f0e8', background: '#111619', border: '1px solid #343a3b',
                borderRadius: 5, outlineColor: '#cbb77c' }}
            />
            <p style={{ color: '#888e8f', fontSize: 11, marginTop: -8, marginBottom: 18 }}>
              Use at least 12 characters. Email verification is required before access.
            </p>
          </>}

          {error && <div role="alert" style={{ color: '#ff9b91', fontSize: 12, lineHeight: 1.5, marginBottom: 16 }}>{error}</div>}
          {message && <div role="status" style={{ color: '#b7f34a', fontSize: 12, lineHeight: 1.5, marginBottom: 16 }}>{message}</div>}

          <button type="submit" disabled={loading}
            style={{ width: '100%', padding: '15px', border: '1px solid #d0bd83',
              borderRadius: 5, background: loading ? '#817650' : '#cbb77c', color: '#111310',
              fontSize: 11, fontWeight: 700, letterSpacing: '2px', cursor: loading ? 'wait' : 'pointer' }}>
            {loading ? 'PROCESSING...' : submitLabel}
          </button>
        </form>

        {mode === 'login' && <GoogleSignIn onLogin={onLogin} />}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20, textAlign: 'center' }}>
          {mode === 'login' && <>
            <button type="button" onClick={() => switchMode('forgot')} style={authLinkStyle}>FORGOT PASSWORD?</button>
            <button type="button" onClick={() => switchMode('resend')} style={authLinkStyle}>RESEND EMAIL VERIFICATION</button>
            <button type="button" onClick={() => switchMode('register')} style={authLinkStyle}>CREATE AN ACCOUNT</button>
          </>}
          {mode !== 'login' && <button type="button" onClick={() => switchMode('login')} style={authLinkStyle}>← BACK TO SIGN IN</button>}
          {onClose && <button type="button" onClick={onClose} style={authLinkStyle}>← BACK TO LIVE DASHBOARD</button>}
        </div>

        <p style={{ color: '#777d7e', fontSize: 10, textAlign: 'center', margin: '24px 0 0', letterSpacing: '1px' }}>
          VERIFIED ACCOUNT ACCESS ONLY
        </p>
      </motion.section>
    </motion.main>
  )
}

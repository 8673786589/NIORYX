
import { useEffect, useRef, useState } from 'react'

// Minimal types for the parts of Google Identity Services used here.
type GoogleCredentialResponse = { credential: string }

type GoogleAccountsId = {
  initialize: (options: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
  }) => void
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } }
  }
}

export default function GoogleSignIn({ onLogin }: { onLogin: (token: string) => void }) {
  const buttonRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false

    const initialize = () => {
      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

      const googleId = window.google?.accounts?.id

      if (!clientId || !googleId || !buttonRef.current) {
        if (!cancelled) setError('Google sign-in is unavailable.')
        return
      }

      googleId.initialize({
        client_id: clientId,
        callback: async (response: GoogleCredentialResponse) => {
          if (cancelled) return
          setError('')
          setLoading(true)

          try {
            const result = await fetch('/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: response.credential }),
            })

            const payload = await result.json().catch(() => ({}))

            if (!result.ok || typeof payload.access_token !== 'string') {
              throw new Error(payload.detail || 'Google sign-in failed.')
            }

            const verify = await fetch('/auth/me', {
              headers: { Authorization: `Bearer ${payload.access_token}` },
            })

            if (!verify.ok) throw new Error('Unable to verify your NIORYX session.')

            onLogin(payload.access_token)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Google sign-in failed.')
          } finally {
            if (!cancelled) setLoading(false)
          }
        },
      })

      googleId.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        width: 350,
      })
    }

    const existing = document.getElementById('nioryx-google-script')

    if (window.google?.accounts?.id) {
      initialize()
    } else if (!existing) {
      const script = document.createElement('script')
      script.id = 'nioryx-google-script'
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = initialize
      script.onerror = () => setError('Unable to load Google sign-in.')
      document.head.appendChild(script)
    } else {
      existing.addEventListener('load', initialize)
    }

    return () => {
      cancelled = true
    }
  }, [onLogin])

  return (
    <div style={{ marginTop: 20, textAlign: 'center' }}>
      <div style={{ color: '#85898b', fontSize: 10, letterSpacing: '2px', marginBottom: 14 }}>
        OR CONTINUE WITH
      </div>
      <div ref={buttonRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 42 }} />
      {loading && <p style={{ color: '#cbb77c', fontSize: 12 }}>AUTHENTICATING...</p>}
      {error && <p role="alert" style={{ color: '#ff9b91', fontSize: 12 }}>{error}</p>}
    </div>
  )
}

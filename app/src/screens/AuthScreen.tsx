import { useState, type CSSProperties } from 'react'
import { useAuth } from '../contexts/AuthContext'

/* ═══════════════════════════════════════════════════════
   Auth Screen — Login / Sign Up
   Dark monochrome aesthetic matching the rest of the app.
   ═══════════════════════════════════════════════════════ */

export default function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [signupSuccess, setSignupSuccess] = useState(false)

  const handleSubmit = async () => {
    setError(null)
    if (!email || !password) {
      setError('Email and password are required.')
      return
    }
    if (mode === 'signup' && !displayName) {
      setError('Display name is required.')
      return
    }

    setLoading(true)
    if (mode === 'login') {
      const { error: e } = await signIn(email, password)
      if (e) setError(e)
    } else {
      const { error: e } = await signUp(email, password, displayName)
      if (e) {
        setError(e)
      } else {
        setSignupSuccess(true)
      }
    }
    setLoading(false)
  }

  if (signupSuccess) {
    return (
      <div style={container}>
        <div style={card}>
          <div style={{ fontSize: 36, textAlign: 'center', marginBottom: 16 }}>✓</div>
          <h2 style={{ ...title, textAlign: 'center' }}>Account Created</h2>
          <p style={{ color: '#888', fontSize: 14, textAlign: 'center', lineHeight: 1.6, marginBottom: 24 }}>
            Check your email to confirm your account, then come back and log in.
          </p>
          <button type="button" style={primaryBtn} onClick={() => { setSignupSuccess(false); setMode('login') }}>
            Back to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={container}>
      <div style={card}>
        {/* Logo / Brand */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, background: '#111',
            border: '1px solid #222', display: 'inline-flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 24, fontWeight: 700, color: '#FFF',
            marginBottom: 12,
          }}>X</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#FFF', margin: 0 }}>App X</h1>
          <p style={{ fontSize: 13, color: '#555', marginTop: 4 }}>Your performance operating system</p>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', marginBottom: 24, gap: 0, borderRadius: 10, overflow: 'hidden', border: '1px solid #1A1A1A' }}>
          <button type="button" onClick={() => { setMode('login'); setError(null) }} style={{
            ...tabBtn, background: mode === 'login' ? '#1A1A1A' : 'transparent',
            color: mode === 'login' ? '#FFF' : '#555',
          }}>Log In</button>
          <button type="button" onClick={() => { setMode('signup'); setError(null) }} style={{
            ...tabBtn, background: mode === 'signup' ? '#1A1A1A' : 'transparent',
            color: mode === 'signup' ? '#FFF' : '#555',
          }}>Sign Up</button>
        </div>

        {/* Form */}
        {mode === 'signup' && (
          <input
            type="text"
            placeholder="Display Name"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            style={inputStyle}
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={inputStyle}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          style={inputStyle}
        />

        {error && (
          <div style={{
            padding: '10px 14px', background: 'rgba(229,56,59,0.1)',
            border: '1px solid rgba(229,56,59,0.2)', borderRadius: 8,
            color: '#E5383B', fontSize: 13, marginBottom: 16,
          }}>{error}</div>
        )}

        <button type="button" onClick={handleSubmit} disabled={loading} style={{
          ...primaryBtn,
          opacity: loading ? 0.6 : 1,
          cursor: loading ? 'not-allowed' : 'pointer',
        }}>
          {loading ? 'Loading...' : mode === 'login' ? 'Log In' : 'Create Account'}
        </button>

        <p style={{ fontSize: 11, color: '#333', textAlign: 'center', marginTop: 20 }}>
          {mode === 'login'
            ? "Don't have an account? Tap Sign Up above."
            : 'Already have an account? Tap Log In above.'}
        </p>
      </div>
    </div>
  )
}

/* ── Styles ── */
const container: CSSProperties = {
  minHeight: '100vh', background: '#000', display: 'flex',
  alignItems: 'center', justifyContent: 'center', padding: 20,
  animation: 'pageFadeIn 0.4s ease-out',
}

const card: CSSProperties = {
  width: '100%', maxWidth: 380, background: '#0A0A0A',
  border: '1px solid #141414', borderRadius: 20, padding: '36px 28px',
}

const title: CSSProperties = {
  fontSize: 18, fontWeight: 600, color: '#FFF', margin: '0 0 8px',
}

const tabBtn: CSSProperties = {
  flex: 1, padding: '10px 0', border: 'none', cursor: 'pointer',
  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
  letterSpacing: 1, transition: 'all 0.15s',
}

const inputStyle: CSSProperties = {
  width: '100%', padding: '14px 16px', background: '#0C0C0C',
  border: '1px solid #1A1A1A', borderRadius: 10, color: '#FFF',
  fontSize: 14, outline: 'none', marginBottom: 12,
  boxSizing: 'border-box', transition: 'border-color 0.15s',
}

const primaryBtn: CSSProperties = {
  width: '100%', padding: '14px 0', background: '#FFF', color: '#000',
  border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600,
  cursor: 'pointer', transition: 'opacity 0.15s',
}

import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../services/supabase'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined

function edgeFunctionUrl(name: string): string {
  return `${SUPABASE_URL}/functions/v1/${name}`
}

export default function AuthWhoopCallbackScreen() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing')
  const [errorMsg, setErrorMsg] = useState<string>('')

  useEffect(() => {
    if (!user || !SUPABASE_URL) {
      setStatus('error')
      setErrorMsg('Not logged in or Supabase not configured')
      return
    }

    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const error = searchParams.get('error')

    if (error) {
      setStatus('error')
      setErrorMsg(error)
      return
    }

    if (!code || !state) {
      setStatus('error')
      setErrorMsg('Missing authorization code')
      return
    }

    ;(async () => {
      try {
        if (!supabase) {
          setStatus('error')
          setErrorMsg('Supabase not configured')
          return
        }
        const session = await supabase.auth.getSession()
        const token = session.data.session?.access_token
        if (!token) {
          setStatus('error')
          setErrorMsg('Session expired')
          return
        }

        const res = await fetch(edgeFunctionUrl('whoop-exchange'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
          },
          body: JSON.stringify({ code, state }),
        })

        const data = await res.json()

        if (!res.ok) {
          setStatus('error')
          setErrorMsg(data.error || `Request failed (${res.status})`)
          return
        }

        setStatus('success')

        const isNative = (window as any).Capacitor?.isNativePlatform?.()
        if (isNative) {
          window.location.href = `appx://settings?whoop=connected`
        } else {
          navigate('/settings?whoop=connected', { replace: true })
        }
      } catch (err) {
        setStatus('error')
        setErrorMsg(err instanceof Error ? err.message : 'Connection failed')
      }
    })()
  }, [user, searchParams, navigate])

  if (status === 'error') {
    return (
      <div style={{
        minHeight: '100vh', background: '#000', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: 24,
      }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
        <div style={{ fontSize: 16, fontWeight: 600, color: '#FFF', marginBottom: 8 }}>WHOOP Connection Failed</div>
        <div style={{ fontSize: 13, color: '#888', marginBottom: 24, textAlign: 'center' }}>{errorMsg}</div>
        <button
          type="button"
          onClick={() => navigate('/settings', { replace: true })}
          style={{
            padding: '12px 24px', background: '#E5383B', border: 'none', borderRadius: 10,
            color: '#FFF', fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}
        >
          Back to Settings
        </button>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#000', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: 24,
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: '50%',
        border: '3px solid #222', borderTopColor: '#E5383B',
        animation: 'spin 0.8s linear infinite',
        marginBottom: 16,
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <div style={{ fontSize: 16, fontWeight: 600, color: '#FFF', marginBottom: 4 }}>Connecting WHOOP</div>
      <div style={{ fontSize: 13, color: '#666' }}>Completing authorization...</div>
    </div>
  )
}

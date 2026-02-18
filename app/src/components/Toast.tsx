import { useState, useEffect, useCallback } from 'react'

/* ── Toast System ──
   Usage:
     import { useToast, ToastContainer } from '../components/Toast'
     
     function MyScreen() {
       const toast = useToast()
       return (
         <>
           <button onClick={() => toast.show('Saved!', 'success')}>Save</button>
           <ToastContainer toast={toast} />
         </>
       )
     }
*/

interface ToastState {
  message: string
  type: 'success' | 'error' | 'info'
  visible: boolean
  leaving: boolean
}

export function useToast() {
  const [state, setState] = useState<ToastState>({ message: '', type: 'success', visible: false, leaving: false })

  const show = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setState({ message, type, visible: true, leaving: false })
  }, [])

  useEffect(() => {
    if (!state.visible || state.leaving) return
    const t1 = setTimeout(() => setState(s => ({ ...s, leaving: true })), 2200)
    const t2 = setTimeout(() => setState(s => ({ ...s, visible: false, leaving: false })), 2600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [state.visible, state.leaving, state.message])

  return { state, show }
}

const COLORS = {
  success: { bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.3)', text: '#22C55E', icon: '✓' },
  error:   { bg: 'rgba(229,56,59,0.12)', border: 'rgba(229,56,59,0.3)', text: '#E5383B', icon: '✕' },
  info:    { bg: 'rgba(37,99,235,0.12)', border: 'rgba(37,99,235,0.3)', text: '#2563EB', icon: 'i' },
}

export function ToastContainer({ toast }: { toast: ReturnType<typeof useToast> }) {
  if (!toast.state.visible) return null
  const c = COLORS[toast.state.type]

  return (
    <div style={{
      position: 'fixed', bottom: 100, left: '50%', transform: 'translateX(-50%)',
      zIndex: 9999, pointerEvents: 'none',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '12px 20px', borderRadius: 14,
        background: c.bg, border: `1px solid ${c.border}`,
        backdropFilter: 'blur(12px)',
        animation: toast.state.leaving ? 'toastOut 0.4s ease forwards' : 'toastIn 0.3s ease-out',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      }}>
        <span style={{
          width: 22, height: 22, borderRadius: '50%',
          background: c.border, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 700, color: c.text, flexShrink: 0,
        }}>{c.icon}</span>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: c.text,
          whiteSpace: 'nowrap',
        }}>{toast.state.message}</span>
      </div>
    </div>
  )
}

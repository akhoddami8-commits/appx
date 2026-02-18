import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { supabase, isSupabaseAvailable } from '../services/supabase'
import type { User, Session } from '@supabase/supabase-js'

/* ═══════════════════════════════════════════════════════
   Auth Context
   Provides user session, sign-in, sign-up, sign-out.
   Falls back to "offline mode" if Supabase is not configured.
   ═══════════════════════════════════════════════════════ */

interface AuthContextValue {
  user: User | null
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  isOffline: boolean
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  signIn: async () => ({ error: 'Not initialized' }),
  signUp: async () => ({ error: 'Not initialized' }),
  signOut: async () => {},
  isOffline: true,
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const offline = !isSupabaseAvailable()

  /* On mount: check for existing session */
  useEffect(() => {
    if (offline || !supabase) {
      setLoading(false)
      return
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s)
      setUser(s?.user ?? null)
      setLoading(false)
    })

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setUser(s?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [offline])

  /* Sign in with email + password */
  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase not configured' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  /* Sign up with email + password, then create profile row */
  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    if (!supabase) return { error: 'Supabase not configured' }

    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return { error: error.message }

    // Create user_profiles row on first signup
    if (data.user) {
      await supabase.from('user_profiles').upsert({
        id: data.user.id,
        display_name: displayName,
        email,
        settings: {
          units: 'imperial',
          restTimerDuration: 90,
          notifications: {
            morningCheckIn: true,
            workoutReminders: true,
            recoveryAlerts: true,
            sleepReminders: true,
          },
          aiTone: 'balanced',
        },
      })
    }

    return { error: null }
  }, [])

  /* Sign out */
  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut, isOffline: offline }}>
      {children}
    </AuthContext.Provider>
  )
}

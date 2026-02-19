import { supabase } from './supabase'
import type { CalendarEvent } from '../store/slices/calendarSlice'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined

function edgeFunctionUrl(name: string): string {
  return `${SUPABASE_URL}/functions/v1/${name}`
}

function authHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  }
}

export async function connectGoogleCalendar(accessToken: string, native = false): Promise<{ url: string | null; error?: string }> {
  if (!supabase || !SUPABASE_URL) return { url: null, error: 'Supabase not configured' }
  try {
    const fnUrl = native
      ? `${edgeFunctionUrl('google-auth')}?native=1`
      : edgeFunctionUrl('google-auth')
    const res = await fetch(fnUrl, { headers: authHeaders(accessToken) })
    const data = await res.json()
    if (data.error) return { url: null, error: data.error }
    if (!data.url) return { url: null, error: `No URL returned (status ${res.status})` }
    return { url: data.url }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.warn('[Calendar] connectGoogleCalendar failed:', msg)
    return { url: null, error: msg }
  }
}

export async function fetchCalendarEvents(accessToken: string): Promise<CalendarEvent[]> {
  if (!supabase || !SUPABASE_URL) return []
  try {
    const res = await fetch(edgeFunctionUrl('google-calendar-events'), {
      headers: authHeaders(accessToken),
    })
    const data = await res.json()
    return data.events ?? []
  } catch (err) {
    console.warn('[Calendar] fetchCalendarEvents failed:', err)
    return []
  }
}

export async function disconnectGoogleCalendar(accessToken: string): Promise<boolean> {
  if (!supabase || !SUPABASE_URL) return false
  try {
    const res = await fetch(edgeFunctionUrl('google-disconnect'), {
      method: 'POST',
      headers: authHeaders(accessToken),
    })
    const data = await res.json()
    return !!data.ok
  } catch (err) {
    console.warn('[Calendar] disconnectGoogleCalendar failed:', err)
    return false
  }
}

export async function checkCalendarConnection(userId: string): Promise<boolean> {
  if (!supabase) return false
  try {
    const { data } = await supabase
      .from('device_connections')
      .select('id')
      .eq('user_id', userId)
      .eq('provider', 'google_calendar')
      .single()
    return !!data
  } catch {
    return false
  }
}

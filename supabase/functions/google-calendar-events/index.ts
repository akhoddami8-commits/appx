import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'
import { googleCalendarFetch, refreshGoogleToken } from '../_shared/google.ts'
import { getServiceClient, getUserIdFromAuth } from '../_shared/supabase.ts'

serve(async (req) => {
  if (req.method === 'OPTIONS') return corsResponse()

  try {
    const userId = getUserIdFromAuth(req)
    if (!userId) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = getServiceClient()

    const { data: conn } = await supabase
      .from('device_connections')
      .select('*')
      .eq('user_id', userId)
      .eq('provider', 'google_calendar')
      .single()

    if (!conn) {
      return new Response(JSON.stringify({ error: 'Google Calendar not connected' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let accessToken = conn.access_token
    const isExpired = conn.token_expires_at && new Date(conn.token_expires_at) < new Date()

    if (isExpired && conn.refresh_token) {
      const refreshed = await refreshGoogleToken(conn.refresh_token)
      accessToken = refreshed.access_token
      const newExpiry = new Date(Date.now() + refreshed.expires_in * 1000).toISOString()

      await supabase.from('device_connections').update({
        access_token: accessToken,
        token_expires_at: newExpiry,
      }).eq('id', conn.id)
    }

    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()

    const params = new URLSearchParams({
      timeMin: startOfDay,
      timeMax: endOfDay,
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '25',
    })

    const data = await googleCalendarFetch(
      `/calendars/primary/events?${params.toString()}`,
      accessToken,
    )

    const events = (data.items || [])
      .filter((e: any) => e.status !== 'cancelled')
      .map((e: any) => ({
        id: e.id,
        title: e.summary || '(No title)',
        description: e.description || null,
        location: e.location || null,
        start: e.start?.dateTime || e.start?.date || null,
        end: e.end?.dateTime || e.end?.date || null,
        allDay: !!e.start?.date,
        color: e.colorId || null,
        htmlLink: e.htmlLink || null,
      }))

    return new Response(JSON.stringify({ events }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('google-calendar-events error:', err)
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

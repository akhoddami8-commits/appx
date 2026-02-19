import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'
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
      .select('access_token')
      .eq('user_id', userId)
      .eq('provider', 'google_calendar')
      .single()

    if (conn?.access_token) {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${conn.access_token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }).catch(() => {})
    }

    await supabase
      .from('device_connections')
      .delete()
      .eq('user_id', userId)
      .eq('provider', 'google_calendar')

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

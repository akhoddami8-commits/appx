import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'
import { WHOOP_AUTH_URL, WHOOP_SCOPES, getWhoopConfig } from '../_shared/whoop.ts'
import { getUserIdFromAuth } from '../_shared/supabase.ts'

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

    const url = new URL(req.url)
    const native = url.searchParams.get('native') === '1'

    const { clientId, redirectUri } = getWhoopConfig()

    const state = btoa(JSON.stringify({ userId, ts: Date.now(), native }))

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: WHOOP_SCOPES,
      state,
    })

    const authUrl = `${WHOOP_AUTH_URL}?${params.toString()}`

    return new Response(JSON.stringify({ url: authUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

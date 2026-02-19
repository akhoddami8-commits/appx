import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'
import { exchangeCodeForTokens, WHOOP_SCOPES } from '../_shared/whoop.ts'
import { getServiceClient, getUserIdFromAuth } from '../_shared/supabase.ts'

/** Exchange OAuth code for tokens and store in device_connections. Called by the app's /auth/whoop/callback page. */
serve(async (req) => {
  if (req.method === 'OPTIONS') return corsResponse()

  try {
    const userId = getUserIdFromAuth(req)
    if (!userId) {
      return jsonResponse({ error: 'Unauthorized' }, 401)
    }

    let body: { code?: string; state?: string }
    try {
      body = await req.json()
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400)
    }

    const { code, state } = body
    if (!code || !state) {
      return jsonResponse({ error: 'Missing code or state' }, 400)
    }

    let parsedState: { userId?: string; native?: boolean }
    try {
      parsedState = JSON.parse(atob(state))
    } catch {
      return jsonResponse({ error: 'Invalid state' }, 400)
    }

    if (parsedState.userId !== userId) {
      return jsonResponse({ error: 'State user mismatch' }, 403)
    }

    const tokens = await exchangeCodeForTokens(code)

    let providerUserId = ''
    try {
      const profileRes = await fetch('https://api.prod.whoop.com/developer/v1/user/profile/basic', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      })
      if (profileRes.ok) {
        const profile = await profileRes.json()
        providerUserId = String(profile.user_id ?? '')
      }
    } catch {
      // Continue without profile
    }

    const supabase = getServiceClient()
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

    await supabase.from('device_connections').upsert({
      user_id: userId,
      provider: 'whoop',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      token_expires_at: expiresAt,
      provider_user_id: providerUserId,
      scopes: WHOOP_SCOPES.split(' '),
      connected_at: new Date().toISOString(),
    }, { onConflict: 'user_id,provider' })

    return jsonResponse({ ok: true })
  } catch (err) {
    console.error('whoop-exchange error:', err)
    return jsonResponse({ error: (err as Error).message }, 500)
  }
})

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

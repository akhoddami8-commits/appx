import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { exchangeCodeForTokens, WHOOP_SCOPES } from '../_shared/whoop.ts'
import { getServiceClient } from '../_shared/supabase.ts'

serve(async (req) => {
  let native = false

  try {
    const url = new URL(req.url)
    const code = url.searchParams.get('code')
    const stateRaw = url.searchParams.get('state')
    const error = url.searchParams.get('error')

    let userId = ''

    if (stateRaw) {
      try {
        const state = JSON.parse(atob(stateRaw))
        userId = state.userId
        native = !!state.native
      } catch {
        return redirectToApp('error=invalid_state', native)
      }
    }

    if (error) {
      return redirectToApp(`error=${encodeURIComponent(error)}`, native)
    }

    if (!code || !userId) {
      return redirectToApp('error=missing_code', native)
    }

    const tokens = await exchangeCodeForTokens(code)

    // Profile fetch is optional — don't block connection if it fails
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
      // Profile fetch failed — continue without it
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

    return redirectToApp('whoop=connected', native)
  } catch (err) {
    console.error('whoop-callback error:', err)
    return redirectToApp(`error=${encodeURIComponent((err as Error).message)}`, native)
  }
})

function redirectToApp(query: string, native: boolean) {
  if (native) {
    return new Response(null, {
      status: 302,
      headers: { ...corsHeaders, Location: `appx://settings?${query}` },
    })
  }
  const appUrl = Deno.env.get('APP_URL') || 'https://appx-app.vercel.app'
  return new Response(null, {
    status: 302,
    headers: { ...corsHeaders, Location: `${appUrl}/settings?${query}` },
  })
}

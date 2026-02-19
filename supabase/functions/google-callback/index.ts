import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { exchangeGoogleCode, GOOGLE_SCOPES } from '../_shared/google.ts'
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

    const tokens = await exchangeGoogleCode(code)

    const supabase = getServiceClient()
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

    await supabase.from('device_connections').upsert({
      user_id: userId,
      provider: 'google_calendar',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      token_expires_at: expiresAt,
      scopes: [GOOGLE_SCOPES],
      connected_at: new Date().toISOString(),
    }, { onConflict: 'user_id,provider' })

    return redirectToApp('google_calendar=connected', native)
  } catch (err) {
    console.error('google-callback error:', err)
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

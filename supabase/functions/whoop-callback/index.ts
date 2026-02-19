import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { exchangeCodeForTokens, whoopFetch, WHOOP_SCOPES } from '../_shared/whoop.ts'
import { getServiceClient } from '../_shared/supabase.ts'

serve(async (req) => {
  try {
    const url = new URL(req.url)
    const code = url.searchParams.get('code')
    const stateRaw = url.searchParams.get('state')
    const error = url.searchParams.get('error')

    if (error) {
      return redirectToApp(`error=${encodeURIComponent(error)}`)
    }

    if (!code || !stateRaw) {
      return redirectToApp('error=missing_code')
    }

    let userId: string
    try {
      const state = JSON.parse(atob(stateRaw))
      userId = state.userId
    } catch {
      return redirectToApp('error=invalid_state')
    }

    const tokens = await exchangeCodeForTokens(code)

    const profile = await whoopFetch('/v2/user/profile/basic', tokens.access_token)

    const supabase = getServiceClient()
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

    await supabase.from('device_connections').upsert({
      user_id: userId,
      provider: 'whoop',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      token_expires_at: expiresAt,
      provider_user_id: String(profile.user_id),
      scopes: WHOOP_SCOPES.split(' '),
      connected_at: new Date().toISOString(),
    }, { onConflict: 'user_id,provider' })

    return redirectToApp('whoop=connected')
  } catch (err) {
    console.error('whoop-callback error:', err)
    return redirectToApp(`error=${encodeURIComponent((err as Error).message)}`)
  }
})

function redirectToApp(query: string) {
  const appUrl = Deno.env.get('APP_URL') || 'https://app-x-complete-package.vercel.app'
  return new Response(null, {
    status: 302,
    headers: {
      ...corsHeaders,
      Location: `${appUrl}/settings?${query}`,
    },
  })
}

const WHOOP_API_BASE = 'https://api.prod.whoop.com'

export const WHOOP_AUTH_URL = `${WHOOP_API_BASE}/oauth/oauth2/auth`
export const WHOOP_TOKEN_URL = `${WHOOP_API_BASE}/oauth/oauth2/token`
export const WHOOP_API = `${WHOOP_API_BASE}/developer/v1`

export const WHOOP_SCOPES = [
  'read:recovery',
  'read:cycles',
  'read:workout',
  'read:sleep',
  'read:profile',
  'read:body_measurement',
].join(' ')

export function getWhoopConfig() {
  return {
    clientId: Deno.env.get('WHOOP_CLIENT_ID')!,
    clientSecret: Deno.env.get('WHOOP_CLIENT_SECRET')!,
    redirectUri: Deno.env.get('WHOOP_REDIRECT_URI')!,
  }
}

export async function exchangeCodeForTokens(code: string) {
  const { clientId, clientSecret, redirectUri } = getWhoopConfig()

  const res = await fetch(WHOOP_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Token exchange failed: ${res.status} ${text}`)
  }

  return res.json() as Promise<{
    access_token: string
    refresh_token: string
    expires_in: number
    token_type: string
  }>
}

export async function refreshAccessToken(refreshToken: string) {
  const { clientId, clientSecret } = getWhoopConfig()

  const res = await fetch(WHOOP_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })

  if (!res.ok) {
    throw new Error(`Token refresh failed: ${res.status}`)
  }

  return res.json() as Promise<{
    access_token: string
    refresh_token: string
    expires_in: number
  }>
}

export async function whoopFetch(endpoint: string, accessToken: string) {
  const res = await fetch(`${WHOOP_API_BASE}${endpoint}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    throw new Error(`Whoop API ${endpoint}: ${res.status}`)
  }
  return res.json()
}

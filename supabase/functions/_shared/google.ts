const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_CALENDAR_API = 'https://www.googleapis.com/calendar/v3'

export { GOOGLE_AUTH_URL, GOOGLE_TOKEN_URL, GOOGLE_CALENDAR_API }

export const GOOGLE_SCOPES = 'https://www.googleapis.com/auth/calendar.readonly'

export function getGoogleConfig() {
  return {
    clientId: Deno.env.get('GOOGLE_CLIENT_ID')!,
    clientSecret: Deno.env.get('GOOGLE_CLIENT_SECRET')!,
    redirectUri: Deno.env.get('GOOGLE_REDIRECT_URI')!,
  }
}

export async function exchangeGoogleCode(code: string) {
  const { clientId, clientSecret, redirectUri } = getGoogleConfig()

  const res = await fetch(GOOGLE_TOKEN_URL, {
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
    throw new Error(`Google token exchange failed: ${res.status} ${text}`)
  }

  return res.json() as Promise<{
    access_token: string
    refresh_token: string
    expires_in: number
    token_type: string
    scope: string
  }>
}

export async function refreshGoogleToken(refreshToken: string) {
  const { clientId, clientSecret } = getGoogleConfig()

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })

  if (!res.ok) throw new Error(`Google token refresh failed: ${res.status}`)

  return res.json() as Promise<{
    access_token: string
    expires_in: number
    token_type: string
  }>
}

export async function googleCalendarFetch(endpoint: string, accessToken: string) {
  const res = await fetch(`${GOOGLE_CALENDAR_API}${endpoint}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`Google Calendar API ${endpoint}: ${res.status}`)
  return res.json()
}

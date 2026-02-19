import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'
import { refreshAccessToken, whoopFetch } from '../_shared/whoop.ts'
import { getServiceClient, getUserIdFromAuth } from '../_shared/supabase.ts'

serve(async (req) => {
  if (req.method === 'OPTIONS') return corsResponse()

  try {
    const userId = getUserIdFromAuth(req)
    if (!userId) {
      return jsonResponse({ error: 'Unauthorized' }, 401)
    }

    const supabase = getServiceClient()

    const { data: conn } = await supabase
      .from('device_connections')
      .select('*')
      .eq('user_id', userId)
      .eq('provider', 'whoop')
      .single()

    if (!conn) {
      return jsonResponse({ error: 'Whoop not connected' }, 404)
    }

    let accessToken = conn.access_token
    const expiresAt = new Date(conn.token_expires_at).getTime()

    if (Date.now() > expiresAt - 60_000) {
      try {
        const refreshed = await refreshAccessToken(conn.refresh_token)
        accessToken = refreshed.access_token
        const newExpiry = new Date(Date.now() + refreshed.expires_in * 1000).toISOString()

        await supabase.from('device_connections').update({
          access_token: refreshed.access_token,
          refresh_token: refreshed.refresh_token,
          token_expires_at: newExpiry,
        }).eq('user_id', userId).eq('provider', 'whoop')
      } catch (err) {
        console.error('Token refresh failed:', err)
        return jsonResponse({ error: 'Token refresh failed — reconnect Whoop' }, 401)
      }
    }

    const today = new Date().toISOString().split('T')[0]

    const [cycles, recoveries, sleeps, workouts, bodyMeasurements] = await Promise.all([
      whoopFetch('/v2/cycle?limit=7', accessToken).catch(() => ({ records: [] })),
      whoopFetch('/v2/recovery?limit=7', accessToken).catch(() => ({ records: [] })),
      whoopFetch('/v2/activity/sleep?limit=7', accessToken).catch(() => ({ records: [] })),
      whoopFetch('/v2/activity/workout?limit=10', accessToken).catch(() => ({ records: [] })),
      whoopFetch('/v2/user/measurement/body', accessToken).catch(() => null),
    ])

    const metrics: Array<{
      id: string; source: string; metric: string
      value: number; unit: string; timestamp: string; confidence: number
    }> = []

    // --- Process Recovery ---
    for (const rec of (recoveries.records || [])) {
      if (rec.score_state !== 'SCORED' || !rec.score) continue
      const ts = rec.updated_at || rec.created_at
      const date = ts.split('T')[0]

      metrics.push(
        { id: `whoop-recovery-${rec.cycle_id}`, source: 'whoop', metric: 'recovery_score', value: rec.score.recovery_score, unit: '%', timestamp: ts, confidence: 100 },
        { id: `whoop-hrv-${rec.cycle_id}`, source: 'whoop', metric: 'heart_rate_variability', value: Math.round(rec.score.hrv_rmssd_milli * 10) / 10, unit: 'ms', timestamp: ts, confidence: 100 },
        { id: `whoop-rhr-${rec.cycle_id}`, source: 'whoop', metric: 'resting_heart_rate', value: rec.score.resting_heart_rate, unit: 'bpm', timestamp: ts, confidence: 100 },
      )

      if (rec.score.spo2_percentage) {
        metrics.push({ id: `whoop-spo2-${rec.cycle_id}`, source: 'whoop', metric: 'blood_oxygen', value: rec.score.spo2_percentage, unit: '%', timestamp: ts, confidence: 100 })
      }

      if (rec.score.skin_temp_celsius) {
        metrics.push({ id: `whoop-temp-${rec.cycle_id}`, source: 'whoop', metric: 'skin_temperature', value: rec.score.skin_temp_celsius, unit: '°C', timestamp: ts, confidence: 100 })
      }

      await upsertSync(supabase, userId, 'recovery', date, rec)
    }

    // --- Process Cycles (Strain) ---
    for (const cycle of (cycles.records || [])) {
      if (cycle.score_state !== 'SCORED' || !cycle.score) continue
      const ts = cycle.updated_at || cycle.start
      const date = ts.split('T')[0]

      metrics.push(
        { id: `whoop-strain-${cycle.id}`, source: 'whoop', metric: 'strain', value: Math.round(cycle.score.strain * 10) / 10, unit: '', timestamp: ts, confidence: 100 },
        { id: `whoop-hr-avg-${cycle.id}`, source: 'whoop', metric: 'heart_rate', value: cycle.score.average_heart_rate, unit: 'bpm', timestamp: ts, confidence: 100 },
        { id: `whoop-cal-${cycle.id}`, source: 'whoop', metric: 'calories_total', value: Math.round(cycle.score.kilojoule / 4.184), unit: 'kcal', timestamp: ts, confidence: 100 },
      )

      await upsertSync(supabase, userId, 'cycle', date, cycle)
    }

    // --- Process Sleep ---
    for (const sleep of (sleeps.records || [])) {
      if (sleep.score_state !== 'SCORED' || !sleep.score) continue
      const ts = sleep.updated_at || sleep.start
      const date = ts.split('T')[0]

      metrics.push(
        { id: `whoop-sleep-${sleep.id}`, source: 'whoop', metric: 'sleep_score', value: sleep.score.sleep_performance_percentage, unit: '%', timestamp: ts, confidence: 100 },
        { id: `whoop-resp-${sleep.id}`, source: 'whoop', metric: 'respiratory_rate', value: Math.round(sleep.score.respiratory_rate * 10) / 10, unit: 'breaths/min', timestamp: ts, confidence: 100 },
      )

      await upsertSync(supabase, userId, 'sleep', date, sleep)
    }

    // --- Process Workouts ---
    for (const wo of (workouts.records || [])) {
      if (wo.score_state !== 'SCORED' || !wo.score) continue
      const ts = wo.updated_at || wo.start
      const date = ts.split('T')[0]

      await upsertSync(supabase, userId, 'workout', `${date}-${wo.id}`, wo)
    }

    // --- Body Measurements ---
    if (bodyMeasurements) {
      await upsertSync(supabase, userId, 'body', today, bodyMeasurements)
    }

    // Update last_synced_at
    await supabase.from('device_connections').update({
      last_synced_at: new Date().toISOString(),
    }).eq('user_id', userId).eq('provider', 'whoop')

    return jsonResponse({ ok: true, metricsCount: metrics.length, metrics })
  } catch (err) {
    console.error('whoop-sync error:', err)
    return jsonResponse({ error: (err as Error).message }, 500)
  }
})

async function upsertSync(
  supabase: ReturnType<typeof getServiceClient>,
  userId: string,
  syncType: string,
  date: string,
  data: unknown,
) {
  await supabase.from('wearable_syncs').upsert({
    user_id: userId,
    provider: 'whoop',
    sync_type: syncType,
    date,
    data,
  }, { onConflict: 'user_id,provider,sync_type,date' })
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

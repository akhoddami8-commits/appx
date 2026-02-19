import { supabase } from './supabase'
import type {
  Workout, WorkoutTemplate, NutritionDay,
  RecoveryScore, SleepSession, SleepDebt, HRVTrendPoint, PerfectDayState,
  MorningCheckIn, UserProfile, UserSettings,
  ConnectedDevice, NormalizedDataPoint,
} from '../types'
import type { Mission } from '../store/slices/missionSlice'

/* ═══════════════════════════════════════════════════════
   Sync Layer — Supabase ↔ Redux
   All functions are fire-and-forget with graceful error
   handling. If Supabase fails, the app keeps working.
   ═══════════════════════════════════════════════════════ */

/* ── Load All User Data ── */
export interface UserData {
  profile?: { userProfile: UserProfile; userSettings: UserSettings }
  templates?: WorkoutTemplate[]
  recentWorkouts?: Workout[]
  activeWorkout?: Workout
  nutrition?: NutritionDay
  recovery?: RecoveryScore
  sleep?: SleepSession
  sleepDebt?: SleepDebt
  hrvTrend?: HRVTrendPoint[]
  perfectDay?: PerfectDayState
  mission?: Mission | null
  checkIn?: MorningCheckIn
  devices?: ConnectedDevice[]
  metrics?: NormalizedDataPoint[]
}

export async function loadUserData(userId: string): Promise<UserData> {
  if (!supabase) return {}

  const today = new Date().toISOString().split('T')[0]
  const result: UserData = {}

  try {
    // Fetch everything in parallel
    const [
      profileRes,
      templatesRes,
      workoutsRes,
      activeWorkoutRes,
      nutritionRes,
      recoveryRes,
      sleepRes,
      missionRes,
      checkInRes,
      devicesRes,
    ] = await Promise.all([
      supabase.from('user_profiles').select('*').eq('id', userId).single(),
      supabase.from('workout_templates').select('*').eq('user_id', userId),
      supabase.from('workouts').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
      supabase.from('workouts').select('*').eq('user_id', userId).eq('status', 'active').order('started_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('nutrition_days').select('*').eq('user_id', userId).eq('date', today).single(),
      supabase.from('recovery_scores').select('*').eq('user_id', userId).eq('date', today).single(),
      supabase.from('sleep_sessions').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1).single(),
      supabase.from('missions').select('*').eq('user_id', userId).limit(1).single(),
      supabase.from('morning_checkins').select('*').eq('user_id', userId).eq('date', today).single(),
      supabase.from('connected_devices').select('*').eq('user_id', userId),
    ])

    // Profile + Settings
    if (profileRes.data) {
      result.profile = {
        userProfile: {
          id: profileRes.data.id,
          displayName: profileRes.data.display_name,
          email: profileRes.data.email,
          avatarUrl: profileRes.data.avatar_url,
        },
        userSettings: profileRes.data.settings as UserSettings,
      }
    }

    // Templates
    if (templatesRes.data && templatesRes.data.length > 0) {
      result.templates = templatesRes.data.map(row => ({
        id: row.id,
        name: row.name,
        estimatedDuration: row.estimated_duration,
        lastPerformed: row.last_performed,
        exercises: row.exercises as WorkoutTemplate['exercises'],
      }))
    }

    // Recent Workouts (exclude active so we don't duplicate)
    if (workoutsRes.data && workoutsRes.data.length > 0) {
      const activeIds = new Set(activeWorkoutRes.data ? [(activeWorkoutRes.data as any).id] : [])
      result.recentWorkouts = workoutsRes.data
        .filter((row: any) => row.status !== 'active' && !activeIds.has(row.id))
        .map((row: any) => ({
        id: row.id,
        name: row.name,
        type: row.type,
        status: row.status,
        startedAt: row.started_at,
        completedAt: row.completed_at,
        duration: row.duration,
        exercises: row.exercises as Workout['exercises'],
        strainAdded: row.strain_added,
        caloriesBurned: row.calories_burned,
        heartRateAvg: row.heart_rate_avg,
        heartRatePeak: row.heart_rate_peak,
        aiSummary: row.ai_summary,
        prAchieved: row.pr_achieved as Workout['prAchieved'],
        feeling: row.feeling,
        notes: row.notes,
        templateId: row.template_id,
      } as Workout))
    }

    // Active (in-progress) Workout
    if (activeWorkoutRes.data) {
      const row = activeWorkoutRes.data as any
      const startedAt = row.started_at
      const isStale = startedAt && (Date.now() - new Date(startedAt).getTime() > 24 * 60 * 60 * 1000)
      if (!isStale) {
        result.activeWorkout = {
          id: row.id,
          name: row.name,
          type: row.type,
          status: 'active',
          startedAt: row.started_at,
          completedAt: row.completed_at,
          duration: row.duration,
          exercises: row.exercises as Workout['exercises'],
          strainAdded: row.strain_added,
          caloriesBurned: row.calories_burned,
          heartRateAvg: row.heart_rate_avg,
          heartRatePeak: row.heart_rate_peak,
          aiSummary: row.ai_summary,
          prAchieved: (row.pr_achieved as Workout['prAchieved']) ?? [],
          feeling: row.feeling,
          notes: row.notes,
          templateId: row.template_id,
        } as Workout
      }
    }

    // Nutrition
    if (nutritionRes.data) {
      result.nutrition = nutritionRes.data.data as NutritionDay
    }

    // Recovery
    if (recoveryRes.data) {
      result.recovery = recoveryRes.data.data as RecoveryScore
    }

    // Sleep
    if (sleepRes.data) {
      result.sleep = sleepRes.data.data as SleepSession
    }

    // Mission — skip the old mock mission if it was saved
    if (missionRes.data) {
      const m = missionRes.data.data as Mission
      if (m && m.id !== 'mission-1') {
        result.mission = m
      } else {
        result.mission = null
      }
    }

    // Morning Check-In
    if (checkInRes.data) {
      result.checkIn = checkInRes.data.data as MorningCheckIn
    }

    // Devices
    if (devicesRes.data && devicesRes.data.length > 0) {
      result.devices = devicesRes.data.map(row => row.data as ConnectedDevice)
    }

  } catch (err) {
    console.warn('[Sync] loadUserData failed:', err)
  }

  return result
}

/* ── Save Functions ── */

/** Load best (weight, reps) per exercise from user's completed workouts for PR detection */
export async function loadExerciseBests(userId: string): Promise<Map<string, { weight: number; reps: number }>> {
  if (!supabase) return new Map()
  try {
    const { data } = await supabase
      .from('workouts')
      .select('exercises')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(100)
    const bests = new Map<string, { weight: number; reps: number }>()
    for (const row of data ?? []) {
      const exercises = (row as any).exercises ?? []
      for (const ex of exercises) {
        const eid = ex?.exerciseId ?? ex?.exercise?.id
        if (!eid) continue
        for (const set of ex.sets ?? []) {
          if (!set?.completed || set.weight == null || set.reps == null) continue
          const prev = bests.get(eid)
          const w = Number(set.weight)
          const r = Number(set.reps)
          if (!prev || w > prev.weight || (w === prev.weight && r > prev.reps)) {
            bests.set(eid, { weight: w, reps: r })
          }
        }
      }
    }
    return bests
  } catch (err) {
    console.warn('[Sync] loadExerciseBests failed:', err)
    return new Map()
  }
}

export async function saveWorkout(userId: string, workout: Workout) {
  if (!supabase) return
  try {
    await supabase.from('workouts').upsert({
      id: workout.id,
      user_id: userId,
      name: workout.name,
      type: workout.type,
      status: workout.status,
      started_at: workout.startedAt,
      completed_at: workout.completedAt,
      duration: workout.duration,
      exercises: workout.exercises,
      strain_added: workout.strainAdded,
      calories_burned: workout.caloriesBurned,
      heart_rate_avg: workout.heartRateAvg,
      heart_rate_peak: workout.heartRatePeak,
      ai_summary: workout.aiSummary,
      pr_achieved: workout.prAchieved,
      feeling: workout.feeling,
      notes: workout.notes,
      template_id: workout.templateId,
    })
  } catch (err) {
    console.warn('[Sync] saveWorkout failed:', err)
  }
}

export async function saveTemplate(userId: string, template: WorkoutTemplate) {
  if (!supabase) return
  try {
    await supabase.from('workout_templates').upsert({
      id: template.id,
      user_id: userId,
      name: template.name,
      estimated_duration: template.estimatedDuration,
      last_performed: template.lastPerformed,
      exercises: template.exercises,
    })
  } catch (err) {
    console.warn('[Sync] saveTemplate failed:', err)
  }
}

export async function saveNutrition(userId: string, day: NutritionDay) {
  if (!supabase) return
  try {
    await supabase.from('nutrition_days').upsert(
      {
        date: day.date,
        user_id: userId,
        data: day,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'date,user_id' },
    )
  } catch (err) {
    console.warn('[Sync] saveNutrition failed:', err)
  }
}

export async function saveRecovery(userId: string, recovery: RecoveryScore) {
  if (!supabase) return
  try {
    await supabase.from('recovery_scores').upsert({
      date: recovery.date,
      user_id: userId,
      data: recovery,
    })
  } catch (err) {
    console.warn('[Sync] saveRecovery failed:', err)
  }
}

export async function saveSleep(userId: string, sleep: SleepSession) {
  if (!supabase) return
  try {
    await supabase.from('sleep_sessions').upsert({
      id: sleep.id,
      user_id: userId,
      date: sleep.date,
      data: sleep,
    })
  } catch (err) {
    console.warn('[Sync] saveSleep failed:', err)
  }
}

export async function saveMission(userId: string, mission: Mission) {
  if (!supabase) return
  try {
    await supabase.from('missions').upsert({
      id: mission.id,
      user_id: userId,
      data: mission,
    })
  } catch (err) {
    console.warn('[Sync] saveMission failed:', err)
  }
}

export async function saveCheckIn(userId: string, checkIn: MorningCheckIn) {
  if (!supabase) return
  try {
    await supabase.from('morning_checkins').upsert({
      date: checkIn.date,
      user_id: userId,
      data: checkIn,
    })
  } catch (err) {
    console.warn('[Sync] saveCheckIn failed:', err)
  }
}

export async function saveProfile(userId: string, profile: UserProfile, settings: UserSettings) {
  if (!supabase) return
  try {
    await supabase.from('user_profiles').upsert({
      id: userId,
      display_name: profile.displayName,
      email: profile.email,
      avatar_url: profile.avatarUrl,
      settings,
    })
  } catch (err) {
    console.warn('[Sync] saveProfile failed:', err)
  }
}

export async function savePerfectDay(userId: string, perfectDay: PerfectDayState) {
  if (!supabase) return
  try {
    await supabase.from('perfect_day_history').upsert({
      date: perfectDay.date,
      user_id: userId,
      data: perfectDay,
    })
  } catch (err) {
    console.warn('[Sync] savePerfectDay failed:', err)
  }
}

/* ── Programs ── */

export async function saveProgram(userId: string, program: any) {
  if (!supabase) return
  try {
    await supabase.from('programs').upsert({
      id: program.id,
      user_id: userId,
      data: program,
    })
  } catch (err) {
    console.warn('[Sync] saveProgram failed:', err)
  }
}

export async function loadPrograms(userId: string): Promise<any[] | null> {
  if (!supabase) return null
  try {
    const { data } = await supabase.from('programs').select('*').eq('user_id', userId)
    if (!data || data.length === 0) return null
    return data.map((row: any) => ({ ...row.data, user_id: row.user_id || userId }))
  } catch (err) {
    console.warn('[Sync] loadPrograms failed:', err)
    return null
  }
}

/* ═══════════════════════════════════════════════════════
   Wearable Integration
   ═══════════════════════════════════════════════════════ */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined

function edgeFunctionUrl(name: string): string {
  return `${SUPABASE_URL}/functions/v1/${name}`
}

function authHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  }
}

/** Initiate Whoop OAuth — returns the authorization URL to redirect to */
export async function connectWhoop(accessToken: string, native = false): Promise<{ url: string | null; error?: string }> {
  if (!supabase || !SUPABASE_URL) return { url: null, error: 'Supabase not configured' }
  try {
    const fnUrl = native
      ? `${edgeFunctionUrl('whoop-auth')}?native=1`
      : edgeFunctionUrl('whoop-auth')
    const res = await fetch(fnUrl, {
      headers: authHeaders(accessToken),
    })
    const data = await res.json()
    if (data.error) return { url: null, error: data.error }
    if (!data.url) return { url: null, error: `No URL returned (status ${res.status})` }
    return { url: data.url }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.warn('[Sync] connectWhoop failed:', msg)
    return { url: null, error: msg }
  }
}

/** Trigger a full sync of Whoop data — returns normalized metrics */
export async function syncWhoop(accessToken: string): Promise<NormalizedDataPoint[] | null> {
  if (!supabase || !SUPABASE_URL) return null
  try {
    const res = await fetch(edgeFunctionUrl('whoop-sync'), {
      method: 'POST',
      headers: authHeaders(accessToken),
    })
    const data = await res.json()
    if (data.metrics) {
      return data.metrics as NormalizedDataPoint[]
    }
    return null
  } catch (err) {
    console.warn('[Sync] syncWhoop failed:', err)
    return null
  }
}

/** Disconnect Whoop — revokes token and deletes stored data */
export async function disconnectWhoop(accessToken: string): Promise<boolean> {
  if (!supabase || !SUPABASE_URL) return false
  try {
    const res = await fetch(edgeFunctionUrl('whoop-disconnect'), {
      method: 'POST',
      headers: authHeaders(accessToken),
    })
    const data = await res.json()
    return !!data.ok
  } catch (err) {
    console.warn('[Sync] disconnectWhoop failed:', err)
    return false
  }
}

/** Check if a wearable provider is connected */
export async function checkWearableConnection(userId: string, provider: string): Promise<boolean> {
  if (!supabase) return false
  try {
    const { data } = await supabase
      .from('device_connections')
      .select('id')
      .eq('user_id', userId)
      .eq('provider', provider)
      .single()
    return !!data
  } catch {
    return false
  }
}

/** Convert Whoop metrics to RecoveryScore and SleepSession for Redux */
export function applyWhoopMetricsToRecovery(
  metrics: NormalizedDataPoint[],
  dispatch: (action: any) => void,
  recoveryWebhookReceived: (payload: RecoveryScore) => any,
  hydrateRecovery: (payload: Partial<{ lastSleep: SleepSession }>) => any,
) {
  if (!metrics.length) return
  const getMetric = (m: string) => {
    const pts = metrics.filter(x => x.metric === m).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    return pts[0]?.value
  }
  const today = new Date().toISOString().split('T')[0]
  const recoveryOverall = getMetric('recovery_score')
  const hrv = getMetric('heart_rate_variability')
  const rhr = getMetric('resting_heart_rate')
  const strain = getMetric('strain')
  const sleepScore = getMetric('sleep_score')
  const respiratoryRate = getMetric('respiratory_rate')
  if (recoveryOverall != null || hrv != null || rhr != null || strain != null || sleepScore != null) {
    const status: 'green' | 'yellow' | 'red' = (recoveryOverall ?? 0) >= 67 ? 'green' : (recoveryOverall ?? 0) >= 34 ? 'yellow' : 'red'
    const recommendation = status === 'green' ? 'Green recovery — go hard today.' : status === 'yellow' ? 'Yellow recovery — moderate intensity.' : 'Red recovery — consider active rest.'
    dispatch(recoveryWebhookReceived({
      date: today,
      overall: Math.round(recoveryOverall ?? 0),
      hrv: hrv ?? 0,
      restingHR: Math.round(rhr ?? 0),
      sleepQuality: Math.round(sleepScore ?? 0),
      previousDayStrain: Math.round((strain ?? 0) * 10) / 10,
      status,
      recommendation,
    }))
  }
  if (sleepScore != null) {
    dispatch(hydrateRecovery({
      lastSleep: {
        id: `whoop-sleep-${today}`,
        date: today,
        bedtime: '',
        wakeTime: '',
        totalDuration: 0,
        sleepScore: Math.round(sleepScore),
        stages: [],
        hrvAvg: hrv ?? 0,
        restingHR: Math.round(rhr ?? 0),
        respiratoryRate: Math.round((respiratoryRate ?? 0) * 10) / 10,
        sleepEfficiency: 0,
        aiAnalysis: '',
      },
    }))
  }
}

/** Load wearable sync data (metrics stored from last sync) */
export async function loadWearableData(userId: string): Promise<NormalizedDataPoint[]> {
  if (!supabase) return []
  try {
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]

    const { data } = await supabase
      .from('wearable_syncs')
      .select('*')
      .eq('user_id', userId)
      .gte('date', weekAgo)
      .order('date', { ascending: false })

    if (!data || data.length === 0) return []

    // Extract the most recent metrics from the latest sync entries
    const metrics: NormalizedDataPoint[] = []
    const seen = new Set<string>()

    for (const row of data) {
      const rawData = row.data as Record<string, any>
      if (!rawData?.score) continue

      if (row.sync_type === 'recovery' && rawData.score) {
        addMetric(metrics, seen, 'whoop', 'recovery_score', rawData.score.recovery_score, '%', row.date)
        addMetric(metrics, seen, 'whoop', 'heart_rate_variability', Math.round(rawData.score.hrv_rmssd_milli * 10) / 10, 'ms', row.date)
        addMetric(metrics, seen, 'whoop', 'resting_heart_rate', rawData.score.resting_heart_rate, 'bpm', row.date)
        if (rawData.score.spo2_percentage) {
          addMetric(metrics, seen, 'whoop', 'blood_oxygen', rawData.score.spo2_percentage, '%', row.date)
        }
        if (rawData.score.skin_temp_celsius) {
          addMetric(metrics, seen, 'whoop', 'skin_temperature', rawData.score.skin_temp_celsius, '°C', row.date)
        }
      }

      if (row.sync_type === 'cycle' && rawData.score) {
        addMetric(metrics, seen, 'whoop', 'strain', Math.round(rawData.score.strain * 10) / 10, '', row.date)
        addMetric(metrics, seen, 'whoop', 'heart_rate', rawData.score.average_heart_rate, 'bpm', row.date)
        addMetric(metrics, seen, 'whoop', 'calories_total', Math.round(rawData.score.kilojoule / 4.184), 'kcal', row.date)
      }

      if (row.sync_type === 'sleep' && rawData.score) {
        addMetric(metrics, seen, 'whoop', 'sleep_score', rawData.score.sleep_performance_percentage, '%', row.date)
        addMetric(metrics, seen, 'whoop', 'respiratory_rate', Math.round(rawData.score.respiratory_rate * 10) / 10, 'breaths/min', row.date)
      }
    }

    return metrics
  } catch (err) {
    console.warn('[Sync] loadWearableData failed:', err)
    return []
  }
}

function addMetric(
  metrics: NormalizedDataPoint[], seen: Set<string>,
  source: string, metric: string, value: number, unit: string, date: string,
) {
  const key = `${source}-${metric}`
  if (seen.has(key) || value == null) return
  seen.add(key)
  metrics.push({
    id: `${key}-${date}`,
    source: source as any,
    metric: metric as any,
    value,
    unit,
    timestamp: `${date}T00:00:00Z`,
    confidence: 100,
  })
}

/* ═══════════════════════════════════════════════════════
   Community Sync
   ═══════════════════════════════════════════════════════ */

export interface CommunityData {
  groups: Array<{
    id: string; name: string; icon_emoji: string; invite_code: string
    created_by: string; created_at: string
    members: Array<{
      user_id: string; display_name: string; wearable_device: string; role: string
    }>
  }>
  challenges: Array<{
    id: string; group_id: string; name: string; description: string
    icon_emoji: string; metric: string; aggregation: string
    start_date: string; end_date: string
    participants: Array<{
      user_id: string; current_value: number; daily_average: number
    }>
  }>
  activityFeed: Array<{
    id: string; group_id: string; user_id: string
    action_type: string; action_text: string; created_at: string
  }>
  messages: Array<{
    id: string; group_id: string; user_id: string
    text: string; type: string; created_at: string
  }>
}

export async function loadCommunityData(userId: string): Promise<CommunityData | null> {
  if (!supabase) return null
  try {
    const { data: memberships } = await supabase
      .from('group_members').select('group_id').eq('user_id', userId)
    if (!memberships || memberships.length === 0) {
      return { groups: [], challenges: [], activityFeed: [], messages: [] }
    }

    const groupIds = memberships.map(m => m.group_id)

    const { data: groups } = await supabase
      .from('groups').select('*').in('id', groupIds)

    const { data: allMembers } = await supabase
      .from('group_members').select('*').in('group_id', groupIds)

    const { data: challenges } = await supabase
      .from('challenges').select('*').in('group_id', groupIds)

    const challengeIds = (challenges || []).map(c => c.id)
    const { data: participants } = challengeIds.length > 0
      ? await supabase.from('challenge_participants').select('*').in('challenge_id', challengeIds)
      : { data: [] }

    const { data: feed } = await supabase
      .from('activity_feed').select('*').in('group_id', groupIds).order('created_at', { ascending: false }).limit(50)

    const { data: msgs } = await supabase
      .from('group_messages').select('*').in('group_id', groupIds).order('created_at', { ascending: true }).limit(200)

    return {
      groups: (groups || []).map(g => ({
        ...g,
        members: (allMembers || []).filter(m => m.group_id === g.id),
      })),
      challenges: (challenges || []).map(c => ({
        ...c,
        participants: (participants || []).filter(p => p.challenge_id === c.id),
      })),
      activityFeed: feed || [],
      messages: msgs || [],
    }
  } catch (err) {
    console.warn('[Sync] loadCommunityData failed:', err)
    return null
  }
}

export async function createGroupInDB(userId: string, name: string, emoji: string, displayName: string, wearableDevice: string) {
  if (!supabase) return null
  try {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase()
    const { data: group, error } = await supabase
      .from('groups').insert({ name, icon_emoji: emoji, invite_code: code, created_by: userId }).select().single()
    if (error || !group) throw error || new Error('No group returned')

    await supabase.from('group_members').insert({
      group_id: group.id, user_id: userId, display_name: displayName,
      wearable_device: wearableDevice, role: 'admin',
    })
    return group
  } catch (err) {
    console.warn('[Sync] createGroup failed:', err)
    return null
  }
}

export async function joinGroupByCode(userId: string, code: string, displayName: string, wearableDevice: string) {
  if (!supabase) return null
  try {
    const { data: group } = await supabase
      .from('groups').select('*').eq('invite_code', code.toUpperCase()).single()
    if (!group) return null

    await supabase.from('group_members').upsert({
      group_id: group.id, user_id: userId, display_name: displayName,
      wearable_device: wearableDevice, role: 'member',
    })
    return group
  } catch (err) {
    console.warn('[Sync] joinGroup failed:', err)
    return null
  }
}

export async function sendGroupMessage(userId: string, groupId: string, text: string, _userName: string) {
  if (!supabase) return null
  try {
    const { data } = await supabase
      .from('group_messages').insert({ group_id: groupId, user_id: userId, text, type: 'message' }).select().single()
    return data
  } catch (err) {
    console.warn('[Sync] sendMessage failed:', err)
    return null
  }
}

export async function createChallengeInDB(
  userId: string, groupId: string, name: string, description: string,
  iconEmoji: string, metric: string, aggregation: string, startDate: string, endDate: string,
) {
  if (!supabase) return null
  try {
    const { data: challenge, error } = await supabase
      .from('challenges').insert({
        group_id: groupId, name, description, icon_emoji: iconEmoji,
        metric, aggregation, start_date: startDate, end_date: endDate, created_by: userId,
      }).select().single()
    if (error || !challenge) throw error || new Error('No challenge returned')

    // Add all group members as participants
    const { data: members } = await supabase.from('group_members').select('user_id').eq('group_id', groupId)
    if (members && members.length > 0) {
      await supabase.from('challenge_participants').insert(
        members.map(m => ({ challenge_id: challenge.id, user_id: m.user_id }))
      )
    }
    return challenge
  } catch (err) {
    console.warn('[Sync] createChallenge failed:', err)
    return null
  }
}

export async function postActivityFeed(userId: string, groupId: string, actionType: string, actionText: string) {
  if (!supabase) return
  try {
    await supabase.from('activity_feed').insert({ group_id: groupId, user_id: userId, action_type: actionType, action_text: actionText })
  } catch (err) {
    console.warn('[Sync] postActivityFeed failed:', err)
  }
}

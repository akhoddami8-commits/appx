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

    // Recent Workouts
    if (workoutsRes.data && workoutsRes.data.length > 0) {
      result.recentWorkouts = workoutsRes.data.map(row => ({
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
    await supabase.from('nutrition_days').upsert({
      date: day.date,
      user_id: userId,
      data: day,
    })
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
    return data.map(row => row.data)
  } catch (err) {
    console.warn('[Sync] loadPrograms failed:', err)
    return null
  }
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

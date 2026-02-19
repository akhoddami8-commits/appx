import { useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useAppSelector, useAppDispatch } from '../store'
import { isSupabaseAvailable } from '../services/supabase'
import {
  loadUserData,
  saveWorkout,
  saveProfile,
  saveMission,
  saveCheckIn,
  savePerfectDay,
  saveTemplate,
  saveRecovery,
  saveSleep,
  loadCommunityData,
  saveProgram,
  loadPrograms,
  postActivityFeed,
  loadWearableData,
  checkWearableConnection,
  applyWhoopMetricsToRecovery,
} from '../services/sync'
import { checkCalendarConnection, fetchCalendarEvents } from '../services/calendar'
import { setCalendarConnected, setCalendarEvents } from '../store/slices/calendarSlice'
import { hydrateWorkout } from '../store/slices/workoutSlice'
import { hydratePrograms } from '../store/slices/programSlice'
import { hydrateRecovery, bumpBodyScore, recoveryWebhookReceived } from '../store/slices/recoverySlice'
import { hydrateNutrition } from '../store/slices/nutritionSlice'
import { hydrateMission, updateMissionProgress } from '../store/slices/missionSlice'
import { hydrateUI, setHydrated, setUserId } from '../store/slices/uiSlice'
import { hydrateWearable, syncComplete } from '../store/slices/wearableSlice'
import { hydrateCommunity } from '../store/slices/communitySlice'
import type { Group, GroupMember, Challenge, ChallengeParticipant, ActivityItem, ChatMessage } from '../store/slices/communitySlice'

/* ═══════════════════════════════════════════════════════
   useSync — Hydrate Redux on login, persist on changes.
   
   - On login: loads all user data from Supabase and
     dispatches hydrate actions to each slice.
   - On state changes: saves the changed data back to
     Supabase with a 1s debounce.
   - No-ops if Supabase is not configured.
   - Uses JSON snapshot comparison to avoid redundant saves.
   ═══════════════════════════════════════════════════════ */

/** Compare JSON snapshots to skip saves when data hasn't actually changed */
function useStableJSON<T>(value: T): string {
  try { return JSON.stringify(value) } catch { return '' }
}

export function useSync() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const hydratedRef = useRef(false)

  // Selectors for watching changes
  const lastCompletedWorkout = useAppSelector(s => s.workout.lastCompletedWorkout)
  const nutritionToday = useAppSelector(s => s.nutrition.today)
  const userProfile = useAppSelector(s => s.ui.userProfile)
  const userSettings = useAppSelector(s => s.ui.userSettings)
  const activeMission = useAppSelector(s => s.mission.active)
  const morningCheckIn = useAppSelector(s => s.ui.morningCheckIn)
  const perfectDay = useAppSelector(s => s.recovery.perfectDay)
  const templates = useAppSelector(s => s.workout.templates)
  const recovery = useAppSelector(s => s.recovery.recovery)
  const lastSleep = useAppSelector(s => s.recovery.lastSleep)
  const programs = useAppSelector(s => s.program.programs)
  const customSplit = useAppSelector(s => s.workout.customSplit)
  const dayAssignments = useAppSelector(s => s.workout.dayAssignments)
  const groups = useAppSelector(s => s.community.groups)

  // Stable JSON keys — effects only fire when actual data changes
  const nutritionKey = useStableJSON(nutritionToday)
  const profileKey = useStableJSON(userProfile) + useStableJSON(userSettings)
  const missionKey = useStableJSON(activeMission)
  const checkInKey = useStableJSON(morningCheckIn)
  const perfectDayKey = useStableJSON(perfectDay)
  const templatesKey = useStableJSON(templates)
  const recoveryKey = useStableJSON(recovery)
  const sleepKey = useStableJSON(lastSleep)
  const programsKey = useStableJSON(programs)
  const splitKey = useStableJSON(customSplit) + useStableJSON(dayAssignments)

  /* ── Clear userId and reset hydrated on logout ── */
  useEffect(() => {
    if (!user) {
      dispatch(setUserId(null))
      hydratedRef.current = false
      return
    }
  }, [user, dispatch])

  /* ── Hydrate on login ── */
  useEffect(() => {
    if (!user || hydratedRef.current) return
    hydratedRef.current = true

    if (!isSupabaseAvailable()) {
      dispatch(setHydrated())
      return
    }

    dispatch(setUserId(user.id))

    loadUserData(user.id).then(data => {
      if (!data) return

      // Workout
      if (data.templates || data.recentWorkouts || data.activeWorkout) {
        dispatch(hydrateWorkout({
          templates: data.templates,
          recentWorkouts: data.recentWorkouts,
          activeWorkout: data.activeWorkout,
        }))
      }

      // Recovery
      if (data.recovery || data.sleep || data.perfectDay) {
        dispatch(hydrateRecovery({
          recovery: data.recovery,
          lastSleep: data.sleep,
          perfectDay: data.perfectDay,
        }))
      }

      // Nutrition
      if (data.nutrition) {
        dispatch(hydrateNutrition({ today: data.nutrition }))
      }

      // Mission
      if (data.mission !== undefined) {
        dispatch(hydrateMission({ active: data.mission }))
      }

      // UI (profile + settings + check-in)
      if (data.profile || data.checkIn) {
        dispatch(hydrateUI({
          userProfile: data.profile?.userProfile,
          userSettings: data.profile?.userSettings,
          morningCheckIn: data.checkIn,
        }))
      }

      // Wearable
      if (data.devices) {
        dispatch(hydrateWearable({ devices: data.devices }))
      }

      // Day assignments / custom split from profile settings
      if (data.profile?.userSettings) {
        const s = data.profile.userSettings as any
        if (s.customSplit || s.dayAssignments) {
          dispatch(hydrateWorkout({
            ...(s.customSplit ? { customSplit: s.customSplit } : {}),
            ...(s.dayAssignments ? { dayAssignments: s.dayAssignments } : {}),
          }))
        }
      }

      dispatch(setHydrated())
    })

    // Load programs from Supabase and hydrate Redux
    loadPrograms(user.id).then(progs => {
      dispatch(hydratePrograms(progs ?? []))
    })

    // Load wearable data if any provider is connected
    loadWearableData(user.id).then(metrics => {
      if (metrics.length > 0) {
        dispatch(hydrateWearable({ metrics }))
        applyWhoopMetricsToRecovery(metrics, dispatch, recoveryWebhookReceived, hydrateRecovery)
      }
    })

    // Check for connected wearable devices and hydrate device list
    checkWearableConnection(user.id, 'whoop').then(connected => {
      if (connected) {
        dispatch(hydrateWearable({
          devices: [{
            id: 'whoop-4', source: 'whoop', deviceName: 'WHOOP 4.0',
            connectedAt: new Date().toISOString(),
            lastSyncAt: new Date().toISOString(),
            status: 'connected',
          }],
        }))
      }
    })

    // Auto-sync Apple Health if running in native Capacitor shell
    try {
      if ((window as any).Capacitor?.isNativePlatform?.()) {
        import('../services/healthkit').then(async ({ syncHealthKitToSupabase }) => {
          const { supabase: sb } = await import('../services/supabase')
          const metrics = await syncHealthKitToSupabase(user.id, sb)
          if (metrics.length > 0) {
            dispatch(syncComplete(metrics))
            dispatch(hydrateWearable({
              devices: [{
                id: 'apple-health', source: 'apple_watch', deviceName: 'Apple Watch',
                connectedAt: new Date().toISOString(),
                lastSyncAt: new Date().toISOString(),
                status: 'connected',
              }],
            }))
          }
        }).catch(() => {})
      }
    } catch {
      // Not in native context
    }

    // Google Calendar — check connection and fetch today's events
    checkCalendarConnection(user.id).then(async (connected) => {
      dispatch(setCalendarConnected(connected))
      if (connected) {
        try {
          const { supabase: sb } = await import('../services/supabase')
          if (!sb) return
          const session = await sb.auth.getSession()
          const token = session.data.session?.access_token
          if (!token) return
          const events = await fetchCalendarEvents(token)
          dispatch(setCalendarEvents(events))
        } catch {}
      }
    })

    // Community data (loaded separately)
    loadCommunityData(user.id).then(cd => {
      if (!cd) return
      const groups: Group[] = cd.groups.map(g => ({
        id: g.id,
        name: g.name,
        iconEmoji: g.icon_emoji,
        inviteCode: g.invite_code,
        createdAt: g.created_at,
        members: g.members.map((m): GroupMember => ({
          id: m.user_id,
          displayName: m.display_name,
          wearableDevice: m.wearable_device,
          isYou: m.user_id === user.id,
          isActive: true,
          dayScore: 0, bodyScore: 0, convRate: 0, protein: 0, streak: 0, sevenDayAvg: 0,
          sleep: { score: 0, duration: '—', cycles: 0 },
          hrv: { value: 0, avg: 0, trend: '—' },
          rhr: { value: 0, avg: 0, trend: '—' },
          strain: { value: 0, target: 15 },
          vo2max: { value: 0, label: '—', percentile: '—' },
          calories: { total: 0, active: 0, bmr: 0 },
          lastWorkout: null,
          nutrition: { calories: 0, protein: 0, carbs: 0, fat: 0, mealsLogged: 0, dayScore: 0 },
        })),
      }))
      const challenges: Challenge[] = cd.challenges.map(c => {
        const g = cd.groups.find(gr => gr.id === c.group_id)
        return {
          id: c.id,
          groupId: c.group_id,
          groupName: g?.name ?? '',
          name: c.name,
          description: c.description,
          iconEmoji: c.icon_emoji,
          metric: c.metric,
          aggregation: c.aggregation,
          startDate: c.start_date,
          endDate: c.end_date,
          participants: c.participants.map((p): ChallengeParticipant => {
            const member = g?.members.find(m => m.user_id === p.user_id)
            return {
              userId: p.user_id,
              displayName: member?.display_name ?? 'Unknown',
              wearableDevice: member?.wearable_device ?? '',
              currentValue: Number(p.current_value),
              dailyAverage: Number(p.daily_average),
            }
          }),
        }
      })
      const activityFeed: ActivityItem[] = cd.activityFeed.map(a => {
        const g = cd.groups.find(gr => gr.id === a.group_id)
        const member = g?.members.find(m => m.user_id === a.user_id)
        return {
          id: a.id,
          groupId: a.group_id,
          userId: a.user_id,
          userName: member?.display_name ?? 'Unknown',
          wearableDevice: member?.wearable_device ?? '',
          actionType: a.action_type,
          actionText: a.action_text,
          createdAt: a.created_at,
        }
      })
      const messages: ChatMessage[] = cd.messages.map(m => {
        const g = cd.groups.find(gr => gr.id === m.group_id)
        const member = g?.members.find(mb => mb.user_id === m.user_id)
        return {
          id: m.id,
          groupId: m.group_id,
          userId: m.user_id,
          userName: member?.display_name ?? '',
          text: m.text,
          type: m.type as 'message' | 'system',
          createdAt: m.created_at,
        }
      })
      dispatch(hydrateCommunity({ groups, challenges, activityFeed, messages }))
    })
  }, [user, dispatch])

  /* ── Persist: completed workout ── */
  const saveTimerWorkout = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !lastCompletedWorkout) return
    clearTimeout(saveTimerWorkout.current)
    saveTimerWorkout.current = setTimeout(() => {
      saveWorkout(user.id, lastCompletedWorkout)
    }, 1000)
  }, [user, lastCompletedWorkout])

  /* ── Persist: nutrition handled by listener middleware in store (immediate save on logMeal, removeMeal, addWater, toggleSupplement, etc.) ── */

  /* ── Persist: profile + settings ── */
  const saveTimerProfile = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current) return
    clearTimeout(saveTimerProfile.current)
    saveTimerProfile.current = setTimeout(() => {
      saveProfile(user.id, userProfile, userSettings)
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profileKey])

  /* ── Persist: mission ── */
  const saveTimerMission = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current || !activeMission) return
    clearTimeout(saveTimerMission.current)
    saveTimerMission.current = setTimeout(() => {
      saveMission(user.id, activeMission)
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, missionKey])

  /* ── Persist: morning check-in ── */
  const saveTimerCheckIn = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current) return
    clearTimeout(saveTimerCheckIn.current)
    saveTimerCheckIn.current = setTimeout(() => {
      saveCheckIn(user.id, morningCheckIn)
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, checkInKey])

  /* ── Persist: perfect day ── */
  const saveTimerPD = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current) return
    clearTimeout(saveTimerPD.current)
    saveTimerPD.current = setTimeout(() => {
      savePerfectDay(user.id, perfectDay)
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, perfectDayKey])

  /* ── Persist: workout templates ── */
  const saveTimerTemplates = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current || templates.length === 0) return
    clearTimeout(saveTimerTemplates.current)
    saveTimerTemplates.current = setTimeout(() => {
      for (const tpl of templates) {
        saveTemplate(user.id, tpl)
      }
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, templatesKey])

  /* ── Persist: recovery scores ── */
  const saveTimerRecovery = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current || !recovery.date) return
    clearTimeout(saveTimerRecovery.current)
    saveTimerRecovery.current = setTimeout(() => {
      saveRecovery(user.id, recovery)
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, recoveryKey])

  /* ── Persist: sleep sessions ── */
  const saveTimerSleep = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current || !lastSleep.id) return
    clearTimeout(saveTimerSleep.current)
    saveTimerSleep.current = setTimeout(() => {
      saveSleep(user.id, lastSleep)
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, sleepKey])

  /* ── Persist: programs ── */
  const saveTimerPrograms = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current || programs.length === 0) return
    clearTimeout(saveTimerPrograms.current)
    saveTimerPrograms.current = setTimeout(() => {
      for (const prog of programs) {
        saveProgram(user.id, prog)
      }
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, programsKey])

  /* ── Persist: custom split + day assignments (stored in profile settings) ── */
  const saveTimerSplit = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !hydratedRef.current) return
    clearTimeout(saveTimerSplit.current)
    saveTimerSplit.current = setTimeout(() => {
      const mergedSettings = { ...userSettings, customSplit, dayAssignments } as any
      saveProfile(user.id, userProfile, mergedSettings)
    }, 2000)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, splitKey])

  /* ── Check-in impact on body score ── */
  const checkInCompletedRef = useRef(false)
  useEffect(() => {
    if (!hydratedRef.current || !morningCheckIn.isCompleted) return
    if (checkInCompletedRef.current) return
    checkInCompletedRef.current = true
    const feelingBonus = morningCheckIn.feeling === 'fresh' ? 5
      : morningCheckIn.feeling === 'okay' ? 3
      : morningCheckIn.feeling === 'wrecked' ? -2
      : 1
    dispatch(bumpBodyScore(feelingBonus + 2))
  }, [morningCheckIn.isCompleted, morningCheckIn.feeling, dispatch])

  /* ── Recalc mission progress when data changes ── */
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)
  const missionActive = useAppSelector(s => s.mission.active)
  useEffect(() => {
    if (!missionActive || !hydratedRef.current) return
    const oneWeekAgo = Date.now() - 7 * 86400000
    const weekWorkouts = recentWorkouts.filter(w => w.completedAt && new Date(w.completedAt).getTime() > oneWeekAgo)
    const avgProtein = nutritionToday.protein?.current ?? 0
    const avgCalories = nutritionToday.caloriesEaten ?? 0
    const sleepScore = lastSleep.sleepScore ?? 0
    dispatch(updateMissionProgress({
      workoutsThisWeek: weekWorkouts.length,
      avgProtein, avgCalories, sleepScore,
    }))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentWorkouts.length, nutritionKey, sleepKey, missionActive?.id])

  /* ── Post activity feed when workout completes ── */
  const prevWorkoutRef = useRef<string | null>(null)
  useEffect(() => {
    if (!user || !isSupabaseAvailable() || !lastCompletedWorkout) return
    if (prevWorkoutRef.current === lastCompletedWorkout.id) return
    prevWorkoutRef.current = lastCompletedWorkout.id
    const durationMin = Math.round((lastCompletedWorkout.duration || 0) / 60)
    const score = Math.round(lastCompletedWorkout.strainAdded * 1.2)
    const text = `logged a ${durationMin}-min ${lastCompletedWorkout.name} and earned +${score} Day Score`
    for (const g of groups) {
      if (g.members.some(m => m.id === user.id)) {
        postActivityFeed(user.id, g.id, 'workout', text)
      }
    }
  }, [user, lastCompletedWorkout, groups])
}

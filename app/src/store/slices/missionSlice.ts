import { createSlice, PayloadAction } from '@reduxjs/toolkit'

/* ═══ Types ═══ */
export type SubGoalStatus = 'on_track' | 'behind' | 'ahead' | 'missed'
export type MissionCategory = 'nutrition' | 'cardio' | 'strength' | 'sleep'

export interface SubGoal {
  id: string
  category: MissionCategory
  name: string
  current: number
  target: number
  unit: string
  pillLabel: string        // e.g. "Deficit ✓", "Cardio 2/5h"
  status: SubGoalStatus
  detail: string           // e.g. "This week avg"
}

export interface WeightEntry {
  date: string
  value: number
}

export interface TrainingPhase {
  name: string
  weeks: string         // e.g. "1–5"
  color: string
  status: 'done' | 'current' | 'upcoming'
}

export interface WeekRow {
  name: string
  value: string
  target: string
  unit: string
  status: 'on_track' | 'behind' | 'ahead' | 'planned'
}

export interface WeekCard {
  label: string          // "This Week", "Last Week", "Next Week"
  badge: 'current' | 'completed' | 'upcoming'
  rows: WeekRow[]
}

export interface Mission {
  id: string
  name: string
  description: string
  startDate: string
  targetDate: string
  totalWeeks: number
  currentWeek: number
  progress: number         // 0-100
  startValue?: number
  currentValue?: number
  targetValue?: number
  rateLabel?: string       // e.g. "0.9 lb/wk"
  weightTrend?: WeightEntry[]
  projectedTrend?: WeightEntry[]
  subGoals: SubGoal[]
  aiGamePlan: string
  aiAdjustment?: { title: string; detail: string }
  // ── Race mission fields ──
  type?: 'general' | 'race'
  raceType?: string
  raceDistance?: string
  goalTime?: string
  phases?: TrainingPhase[]
  currentPhase?: string
  aiCoach?: string
  weekCards?: WeekCard[]
}

interface MissionState {
  active: Mission | null
}

const initialState: MissionState = {
  active: null,
}

const missionSlice = createSlice({
  name: 'mission',
  initialState,
  reducers: {
    setMission(state, action: PayloadAction<Mission>) {
      state.active = action.payload
    },
    clearMission(state) {
      state.active = null
    },

    updateMissionProgress(state, action: PayloadAction<{
      workoutsThisWeek: number
      avgProtein: number
      avgCalories: number
      sleepScore: number
      currentWeight?: number
    }>) {
      if (!state.active) return
      const { workoutsThisWeek, avgProtein, avgCalories, sleepScore, currentWeight } = action.payload
      for (const sg of state.active.subGoals) {
        switch (sg.category) {
          case 'strength':
            sg.current = workoutsThisWeek
            break
          case 'cardio':
            sg.current = workoutsThisWeek
            break
          case 'nutrition':
            if (sg.unit === 'g' || sg.name.toLowerCase().includes('protein')) {
              sg.current = avgProtein
            } else {
              sg.current = avgCalories
            }
            break
          case 'sleep':
            sg.current = sleepScore
            break
        }
        const pct = sg.target > 0 ? sg.current / sg.target : 0
        sg.status = pct >= 1 ? 'ahead' : pct >= 0.7 ? 'on_track' : 'behind'
        sg.pillLabel = `${Math.round(sg.current)}/${sg.target}${sg.unit}`
      }
      if (currentWeight !== undefined && state.active.startValue && state.active.targetValue) {
        state.active.currentValue = currentWeight
        const totalDelta = Math.abs(state.active.targetValue - state.active.startValue)
        const currentDelta = Math.abs(currentWeight - state.active.startValue)
        state.active.progress = totalDelta > 0 ? Math.min(100, Math.round((currentDelta / totalDelta) * 100)) : 0
      } else {
        const sgPcts = state.active.subGoals.map(sg => sg.target > 0 ? Math.min(1, sg.current / sg.target) : 0)
        state.active.progress = sgPcts.length > 0 ? Math.round((sgPcts.reduce((a, b) => a + b, 0) / sgPcts.length) * 100) : 0
      }
      const weeksElapsed = Math.max(1, state.active.currentWeek)
      const weeksSinceStart = Math.ceil(
        (Date.now() - new Date(state.active.startDate).getTime()) / (7 * 86400000)
      )
      state.active.currentWeek = Math.min(state.active.totalWeeks, Math.max(1, weeksSinceStart))
      if (state.active.currentWeek !== weeksElapsed) { /* week updated */ }
    },

    /** Hydrate from Supabase data */
    hydrateMission(state, action: PayloadAction<{ active?: Mission | null }>) {
      if (action.payload.active !== undefined) state.active = action.payload.active
    },
  },
})

export const { setMission, clearMission, updateMissionProgress, hydrateMission } = missionSlice.actions
export default missionSlice.reducer

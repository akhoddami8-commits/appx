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

    /** Hydrate from Supabase data */
    hydrateMission(state, action: PayloadAction<{ active?: Mission | null }>) {
      if (action.payload.active !== undefined) state.active = action.payload.active
    },
  },
})

export const { setMission, clearMission, hydrateMission } = missionSlice.actions
export default missionSlice.reducer

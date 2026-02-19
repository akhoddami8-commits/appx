import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { RecoveryScore, SleepSession, SleepDebt, HRVTrendPoint, PerfectDayState } from '../../types'
import type { SyncStatus } from '../../services/dataCache'

interface RecoveryState {
  recovery: RecoveryScore
  lastSleep: SleepSession
  sleepDebt: SleepDebt
  hrvTrend: HRVTrendPoint[]
  perfectDay: PerfectDayState
  /** Body Score — energy battery. Morning peak, decays through day. Micro-habits bump +1, +2. */
  bodyScore: number
  // Sync tracking for instant feedback
  syncStatus: {
    recovery: SyncStatus
    sleep: SyncStatus
  }
  lastSyncAt: {
    recovery: string
    sleep: string
  }
  // Optimistic strain tracking — updates locally before server confirms
  pendingStrainDelta: number
}

const today = new Date().toISOString().split('T')[0]
const now = new Date().toISOString()

const emptyPerfectDay: PerfectDayState = {
  date: today,
  nutrition: { current: 0, target: 100, percentage: 0, isClosed: false, label: 'Nutrition' },
  recovery: { current: 0, target: 100, percentage: 0, isClosed: false, label: 'Sleep' },
  strain: { current: 0, target: 100, percentage: 0, isClosed: false, label: 'Strain' },
  isPerfectDay: false,
  streak: 0,
}

const initialState: RecoveryState = {
  recovery: { date: today, overall: 0, hrv: 0, restingHR: 0, sleepQuality: 0, previousDayStrain: 0, status: 'yellow', recommendation: 'Complete your first workout to get recovery insights.' },
  lastSleep: { id: '', date: today, bedtime: '', wakeTime: '', totalDuration: 0, sleepScore: 0, stages: [], hrvAvg: 0, restingHR: 0, respiratoryRate: 0, sleepEfficiency: 0, aiAnalysis: '' },
  sleepDebt: { currentHours: 0, trending: 'stable', estimatedClearDate: '' },
  hrvTrend: [],
  perfectDay: emptyPerfectDay,
  bodyScore: 0,
  syncStatus: {
    recovery: 'fresh',
    sleep: 'fresh',
  },
  lastSyncAt: {
    recovery: now,
    sleep: now,
  },
  pendingStrainDelta: 0,
}

const recoverySlice = createSlice({
  name: 'recovery',
  initialState,
  reducers: {
    addStrain(state, action: PayloadAction<number>) {
      state.pendingStrainDelta += action.payload
      state.perfectDay.strain.current = Math.min(state.perfectDay.strain.current + action.payload, 100)
      state.perfectDay.strain.percentage = state.perfectDay.strain.current
      state.perfectDay.strain.isClosed = state.perfectDay.strain.current >= state.perfectDay.strain.target
      state.recovery.previousDayStrain = Math.min(21, (state.recovery.previousDayStrain || 0) + action.payload)
      updatePerfectDay(state.perfectDay)
    },
    reconcileStrain(state, action: PayloadAction<number>) {
      // Server confirmed strain — reconcile with optimistic value
      const serverStrain = action.payload
      state.perfectDay.strain.current = Math.min(serverStrain, 100)
      state.perfectDay.strain.percentage = state.perfectDay.strain.current
      state.perfectDay.strain.isClosed = state.perfectDay.strain.current >= state.perfectDay.strain.target
      state.pendingStrainDelta = 0
      updatePerfectDay(state.perfectDay)
    },
    updateNutritionRing(state, action: PayloadAction<number>) {
      state.perfectDay.nutrition.current = Math.min(action.payload, 100)
      state.perfectDay.nutrition.percentage = state.perfectDay.nutrition.current
      state.perfectDay.nutrition.isClosed = state.perfectDay.nutrition.current >= 100
      updatePerfectDay(state.perfectDay)
    },
    updateRecoveryRing(state, action: PayloadAction<number>) {
      state.perfectDay.recovery.current = Math.min(action.payload, 100)
      state.perfectDay.recovery.percentage = state.perfectDay.recovery.current
      state.perfectDay.recovery.isClosed = state.perfectDay.recovery.current >= 80
      updatePerfectDay(state.perfectDay)
    },
    // Webhook-driven: sleep scored by WHOOP → instantly update cache
    sleepWebhookReceived(state, action: PayloadAction<SleepSession>) {
      state.lastSleep = action.payload
      state.syncStatus.sleep = 'fresh'
      state.lastSyncAt.sleep = new Date().toISOString()
    },
    // Webhook-driven: recovery scored by WHOOP → instantly update
    recoveryWebhookReceived(state, action: PayloadAction<RecoveryScore>) {
      state.recovery = action.payload
      state.syncStatus.recovery = 'fresh'
      state.lastSyncAt.recovery = new Date().toISOString()
      const pct = action.payload.overall
      state.perfectDay.recovery.current = Math.min(pct, 100)
      state.perfectDay.recovery.percentage = state.perfectDay.recovery.current
      state.perfectDay.recovery.isClosed = pct >= 80
      updatePerfectDay(state.perfectDay)
      // Rebase body score from rings when recovery syncs (e.g. morning)
      state.bodyScore = Math.round(
        (state.perfectDay.nutrition.percentage + state.perfectDay.recovery.percentage + state.perfectDay.strain.percentage) / 3
      )
    },
    markRecoveryStale(state) {
      state.syncStatus.recovery = 'stale'
    },
    markSleepStale(state) {
      state.syncStatus.sleep = 'stale'
    },
    /** Micro-habit bump: +1 or +2 when user drinks water, eats well, etc. */
    bumpBodyScore(state, action: PayloadAction<number>) {
      state.bodyScore = Math.min(100, Math.max(0, state.bodyScore + action.payload))
    },
    /** Rebase body score from rings (e.g. after recovery sync). For now keeps it in sync; decay logic later. */
    syncBodyScoreFromRings(state) {
      const avg = (state.perfectDay.nutrition.percentage + state.perfectDay.recovery.percentage + state.perfectDay.strain.percentage) / 3
      state.bodyScore = Math.round(avg)
    },

    /** Hydrate from Supabase data */
    hydrateRecovery(state, action: PayloadAction<Partial<RecoveryState>>) {
      if (action.payload.recovery) state.recovery = action.payload.recovery
      if (action.payload.lastSleep) state.lastSleep = action.payload.lastSleep
      if (action.payload.sleepDebt) state.sleepDebt = action.payload.sleepDebt
      if (action.payload.hrvTrend) state.hrvTrend = action.payload.hrvTrend
      if (action.payload.perfectDay) state.perfectDay = action.payload.perfectDay
      if (action.payload.bodyScore !== undefined) state.bodyScore = action.payload.bodyScore
    },
  },
})

function updatePerfectDay(pd: PerfectDayState) {
  const closed = [pd.nutrition.isClosed, pd.recovery.isClosed, pd.strain.isClosed].filter(Boolean).length
  pd.isPerfectDay = closed === 3
  if (pd.isPerfectDay) pd.streak += 1
}

export const {
  addStrain, reconcileStrain, updateNutritionRing, updateRecoveryRing,
  sleepWebhookReceived, recoveryWebhookReceived, markRecoveryStale, markSleepStale,
  bumpBodyScore, syncBodyScoreFromRings, hydrateRecovery,
} = recoverySlice.actions
export default recoverySlice.reducer

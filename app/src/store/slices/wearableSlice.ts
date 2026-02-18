import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { ConnectedDevice, NormalizedDataPoint } from '../../types'
import type { SyncStatus } from '../../services/dataCache'

interface WearableState {
  devices: ConnectedDevice[]
  metrics: NormalizedDataPoint[]
  isSyncing: boolean
  syncStatus: SyncStatus
  lastSyncAt: string
  lastWebhookAt: string | null
  bleConnected: boolean  // Bluetooth LE for live HR during workouts
  liveHR: number | null  // Real-time HR from BLE (null = no live data)
}

const initialState: WearableState = {
  devices: [],
  metrics: [],
  isSyncing: false,
  syncStatus: 'fresh',
  lastSyncAt: new Date().toISOString(),
  lastWebhookAt: new Date().toISOString(),
  bleConnected: false,
  liveHR: null,
}

const wearableSlice = createSlice({
  name: 'wearable',
  initialState,
  reducers: {
    startSync(state) {
      state.isSyncing = true
      state.syncStatus = 'syncing'
    },
    syncComplete(state, action: PayloadAction<NormalizedDataPoint[]>) {
      state.metrics = action.payload
      state.isSyncing = false
      state.syncStatus = 'fresh'
      state.lastSyncAt = new Date().toISOString()
    },
    syncFailed(state) {
      state.isSyncing = false
      state.syncStatus = 'error'
    },
    markStale(state) {
      state.syncStatus = 'stale'
    },
    markOffline(state) {
      state.syncStatus = 'offline'
    },
    webhookReceived(state, action: PayloadAction<{ metrics: NormalizedDataPoint[] }>) {
      // Webhook-driven update — instant, no user action needed
      state.metrics = action.payload.metrics
      state.syncStatus = 'fresh'
      state.lastSyncAt = new Date().toISOString()
      state.lastWebhookAt = new Date().toISOString()
    },
    updateLiveHR(state, action: PayloadAction<number | null>) {
      state.liveHR = action.payload
    },
    setBLEConnected(state, action: PayloadAction<boolean>) {
      state.bleConnected = action.payload
    },
    updateMetric(state, action: PayloadAction<{ metric: string; value: number }>) {
      const existing = state.metrics.find(m => m.metric === action.payload.metric)
      if (existing) {
        existing.value = action.payload.value
        existing.timestamp = new Date().toISOString()
      }
    },

    /** Hydrate from Supabase data */
    hydrateWearable(state, action: PayloadAction<{
      devices?: ConnectedDevice[]
      metrics?: NormalizedDataPoint[]
    }>) {
      if (action.payload.devices) state.devices = action.payload.devices
      if (action.payload.metrics) state.metrics = action.payload.metrics
    },
  },
})

export const {
  startSync, syncComplete, syncFailed, markStale, markOffline,
  webhookReceived, updateLiveHR, setBLEConnected, updateMetric, hydrateWearable,
} = wearableSlice.actions
export default wearableSlice.reducer

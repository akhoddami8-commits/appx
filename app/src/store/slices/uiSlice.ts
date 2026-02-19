import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { MorningCheckIn, UserProfile, UserSettings, CheckInFeeling, CheckInTime } from '../../types'

interface UIState {
  morningCheckIn: MorningCheckIn
  showCheckInModal: boolean
  userProfile: UserProfile
  userSettings: UserSettings
  isDegenMode: boolean
  hydrated: boolean
  /** Supabase auth user id - set on login for nutrition/workout persistence */
  userId: string | null
}

const today = new Date().toISOString().split('T')[0]

const initialState: UIState = {
  morningCheckIn: {
    id: `ci-${today}`, date: today, confirmWorkout: null,
    preferredTime: null, feeling: null, isCompleted: false,
  },
  showCheckInModal: false,
  userProfile: { id: '', displayName: '', email: '' },
  userSettings: {
    units: 'imperial', restTimerDuration: 120,
    notifications: { morningCheckIn: true, workoutReminders: true, recoveryAlerts: true, sleepReminders: true },
    aiTone: 'balanced',
  },
  isDegenMode: false,
  hydrated: false,
  userId: null,
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openCheckInModal(state) {
      state.showCheckInModal = true
    },
    closeCheckInModal(state) {
      state.showCheckInModal = false
    },
    confirmWorkout(state, action: PayloadAction<boolean>) {
      state.morningCheckIn.confirmWorkout = action.payload
    },
    setPreferredTime(state, action: PayloadAction<CheckInTime>) {
      state.morningCheckIn.preferredTime = action.payload
    },
    setFeeling(state, action: PayloadAction<CheckInFeeling>) {
      state.morningCheckIn.feeling = action.payload
    },
    completeCheckIn(state) {
      state.morningCheckIn.isCompleted = true
      state.morningCheckIn.completedAt = new Date().toISOString()
      state.showCheckInModal = false
      // Recovery impact is handled in useSync via a listener on morningCheckIn changes
    },
    updateDisplayName(state, action: PayloadAction<string>) {
      state.userProfile.displayName = action.payload
    },
    updateUnits(state, action: PayloadAction<'imperial' | 'metric'>) {
      state.userSettings.units = action.payload
    },
    updateRestTimer(state, action: PayloadAction<number>) {
      state.userSettings.restTimerDuration = action.payload
    },
    updateAITone(state, action: PayloadAction<'supportive' | 'brutally_honest' | 'balanced'>) {
      state.userSettings.aiTone = action.payload
    },
    toggleNotification(state, action: PayloadAction<keyof UserSettings['notifications']>) {
      state.userSettings.notifications[action.payload] = !state.userSettings.notifications[action.payload]
    },
    toggleDegenMode(state) {
      state.isDegenMode = !state.isDegenMode
    },

    setHydrated(state) {
      state.hydrated = true
    },
    setUserId(state, action: PayloadAction<string | null>) {
      state.userId = action.payload
    },
    /** Hydrate from Supabase data */
    hydrateUI(state, action: PayloadAction<{
      userProfile?: UserProfile
      userSettings?: UserSettings
      morningCheckIn?: MorningCheckIn
    }>) {
      if (action.payload.userProfile) state.userProfile = action.payload.userProfile
      if (action.payload.userSettings) state.userSettings = action.payload.userSettings
      if (action.payload.morningCheckIn) state.morningCheckIn = action.payload.morningCheckIn
    },
  },
})

export const {
  openCheckInModal, closeCheckInModal, confirmWorkout, setPreferredTime,
  setFeeling, completeCheckIn, updateDisplayName, updateUnits,
  updateRestTimer, updateAITone, toggleNotification, toggleDegenMode, hydrateUI, setHydrated, setUserId,
} = uiSlice.actions
export default uiSlice.reducer

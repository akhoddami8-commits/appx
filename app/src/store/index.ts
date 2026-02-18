import { configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux'
import workoutReducer from './slices/workoutSlice'
import recoveryReducer from './slices/recoverySlice'
import nutritionReducer from './slices/nutritionSlice'
import wearableReducer from './slices/wearableSlice'
import uiReducer from './slices/uiSlice'
import missionReducer from './slices/missionSlice'
import programReducer from './slices/programSlice'
import communityReducer from './slices/communitySlice'

export const store = configureStore({
  reducer: {
    workout: workoutReducer,
    recovery: recoveryReducer,
    nutrition: nutritionReducer,
    wearable: wearableReducer,
    ui: uiReducer,
    mission: missionReducer,
    program: programReducer,
    community: communityReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

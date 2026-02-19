import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit'
import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux'
import workoutReducer, {
  finishWorkout, startWorkoutFromTemplate, startWorkoutDirect, startEmptyWorkout,
  logSet, addExerciseToWorkout, addSetToExercise, removeSetFromExercise,
  updateCompletedSetWeight, updateCompletedSetReps, cancelWorkout,
} from './slices/workoutSlice'
import recoveryReducer from './slices/recoverySlice'
import nutritionReducer, { logMeal, removeMeal, addWater, toggleSupplement, addSupplement, removeSupplement, toggleFasting } from './slices/nutritionSlice'
import wearableReducer from './slices/wearableSlice'
import uiReducer from './slices/uiSlice'
import missionReducer from './slices/missionSlice'
import programReducer, {
  createProgram,
  createProgramFromTemplate,
  addExerciseToDay,
  removeExerciseFromDay,
  reorderExercises,
  updateDayName,
  updateExerciseConfig,
  updateSetConfig,
  addSetToExercise as addSetToProgramExercise,
  removeSetFromExercise as removeSetFromProgramExercise,
  toggleSuperset,
  updateProgram,
} from './slices/programSlice'
import communityReducer from './slices/communitySlice'
import calendarReducer from './slices/calendarSlice'
import { saveNutrition, saveWorkout, saveProgram } from '../services/sync'
import type { Workout } from '../types'

const nutritionPersistListener = createListenerMiddleware()
const nutritionActionTypes: Set<string> = new Set([
  logMeal.type, removeMeal.type, addWater.type, toggleSupplement.type,
  addSupplement.type, removeSupplement.type, toggleFasting.type,
])
nutritionPersistListener.startListening({
  predicate: (action) => nutritionActionTypes.has(action.type),
  effect: async (_action, listenerApi) => {
    const state = listenerApi.getState() as { nutrition: { today: import('../types').NutritionDay }; ui: { userId: string | null } }
    const userId = state.ui.userId
    if (!userId) return
    await saveNutrition(userId, state.nutrition.today)
  },
})

const workoutActionTypes: Set<string> = new Set([
  finishWorkout.type, startWorkoutFromTemplate.type, startWorkoutDirect.type, startEmptyWorkout.type,
  logSet.type, addExerciseToWorkout.type, addSetToExercise.type, removeSetFromExercise.type,
  updateCompletedSetWeight.type, updateCompletedSetReps.type, cancelWorkout.type,
])
const workoutPersistListener = createListenerMiddleware()
workoutPersistListener.startListening({
  predicate: (action) => workoutActionTypes.has(action.type),
  effect: async (_action, listenerApi) => {
    const state = listenerApi.getState() as {
      workout: { activeWorkout: Workout | null; lastCompletedWorkout: Workout | null; elapsedSeconds: number }
      ui: { userId: string | null }
    }
    const userId = state.ui.userId
    if (!userId) return
    const w = state.workout.activeWorkout ?? state.workout.lastCompletedWorkout
    if (!w) return
    const toSave: Workout = {
      ...w,
      duration: w.status === 'completed' ? w.duration : state.workout.elapsedSeconds,
    }
    await saveWorkout(userId, toSave)
  },
})

const programActionTypes: Set<string> = new Set([
  createProgram.type, createProgramFromTemplate.type,
  addExerciseToDay.type, removeExerciseFromDay.type, reorderExercises.type,
  updateDayName.type, updateExerciseConfig.type, updateSetConfig.type,
  addSetToProgramExercise.type, removeSetFromProgramExercise.type, toggleSuperset.type, updateProgram.type,
])
const programPersistListener = createListenerMiddleware()
programPersistListener.startListening({
  predicate: (action) => programActionTypes.has(action.type),
  effect: async (action, listenerApi) => {
    const state = listenerApi.getState() as {
      program: { programs: any[] }
      ui: { userId: string | null }
    }
    const userId = state.ui.userId
    if (!userId) return
    let programToSave: any = null
    if (action.type === createProgram.type || action.type === createProgramFromTemplate.type) {
      const programs = state.program.programs
      programToSave = programs[programs.length - 1]
    } else {
      const payload = action.payload as any
      const programId = payload?.programId
      if (programId) {
        programToSave = state.program.programs.find(p => p.id === programId)
      }
    }
    if (programToSave) {
      await saveProgram(userId, { ...programToSave, user_id: userId })
    }
  },
})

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
    calendar: calendarReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .prepend(nutritionPersistListener.middleware)
      .prepend(workoutPersistListener.middleware)
      .prepend(programPersistListener.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

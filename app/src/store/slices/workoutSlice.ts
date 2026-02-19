import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { Workout, WorkoutTemplate, WorkoutExercise, Exercise, PersonalRecord } from '../../types'
import { EXERCISE_LIBRARY } from '../../data/exerciseLibrary'
import { chatCompletion, isAIAvailable } from '../../services/ai'
import { loadExerciseBests } from '../../services/sync'

const exerciseLib: Exercise[] = EXERCISE_LIBRARY.map(e => ({
  id: e.id,
  name: e.name,
  category: e.category,
  muscleGroups: [...e.primary_muscles, ...e.secondary_muscles],
  equipment: e.equipment,
}))

interface WorkoutState {
  activeWorkout: Workout | null
  templates: WorkoutTemplate[]
  recentWorkouts: Workout[]
  exercises: Exercise[]
  currentExerciseIndex: number
  currentSetIndex: number
  restTimerActive: boolean
  restTimerSeconds: number
  elapsedSeconds: number
  lastCompletedWorkout: Workout | null
  /** Custom weekly split: user-defined labels for each day (up to 7) */
  customSplit: string[]
  /** Maps day index (0–6) to a programDayId from a program */
  dayAssignments: Record<number, { programId: string; programDayId: string; dayName: string }>
}

const initialState: WorkoutState = {
  activeWorkout: null,
  templates: [],
  recentWorkouts: [],
  exercises: exerciseLib,
  currentExerciseIndex: 0,
  currentSetIndex: 0,
  restTimerActive: false,
  restTimerSeconds: 0,
  elapsedSeconds: 0,
  lastCompletedWorkout: null,
  customSplit: [],
  dayAssignments: {},
}

let setCounter = 100

/** Real strain from volume (sets × reps × weight), normalized. No random. */
function computeStrainFromSet(weight: number, reps: number, bodyScore = 70): number {
  const volume = weight * reps
  const baseStrain = 0.2 + Math.min(0.6, volume / 2500)
  const fitnessFactor = 1 + (100 - Math.max(20, bodyScore)) / 200
  return Math.min(1.2, baseStrain * fitnessFactor)
}

const workoutSlice = createSlice({
  name: 'workout',
  initialState,
  reducers: {
    startWorkoutFromTemplate(state, action: PayloadAction<string>) {
      const tpl = state.templates.find(t => t.id === action.payload)
      if (!tpl) return
      state.activeWorkout = {
        id: `w-${Date.now()}`,
        name: tpl.name,
        type: 'strength',
        status: 'active',
        startedAt: new Date().toISOString(),
        exercises: tpl.exercises.map((e: WorkoutExercise) => ({
          ...e,
          sets: e.sets.map(s => ({ ...s, completed: false })),
        })),
        strainAdded: 0,
        caloriesBurned: 0,
        prAchieved: [],
        templateId: tpl.id,
      }
      state.currentExerciseIndex = 0
      state.currentSetIndex = 0
      state.elapsedSeconds = 0
      state.lastCompletedWorkout = null
    },

    startWorkoutDirect(state, action: PayloadAction<{ name: string; exercises: WorkoutExercise[] }>) {
      state.activeWorkout = {
        id: `w-${Date.now()}`,
        name: action.payload.name,
        type: 'strength',
        status: 'active',
        startedAt: new Date().toISOString(),
        exercises: action.payload.exercises.map((e: WorkoutExercise) => ({
          ...e,
          sets: e.sets.map(s => ({ ...s, completed: false })),
        })),
        strainAdded: 0,
        caloriesBurned: 0,
        prAchieved: [],
      }
      state.currentExerciseIndex = 0
      state.currentSetIndex = 0
      state.elapsedSeconds = 0
      state.lastCompletedWorkout = null
    },

    startEmptyWorkout(state) {
      state.activeWorkout = {
        id: `w-${Date.now()}`,
        name: 'Quick Workout',
        type: 'strength',
        status: 'active',
        startedAt: new Date().toISOString(),
        exercises: [],
        strainAdded: 0,
        caloriesBurned: 0,
        prAchieved: [],
      }
      state.currentExerciseIndex = 0
      state.currentSetIndex = 0
      state.elapsedSeconds = 0
      state.lastCompletedWorkout = null
    },

    logSet(state, action: PayloadAction<{ weight: number; reps: number; rpe?: number; strainDelta?: number }>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[state.currentExerciseIndex]
      if (!ex) return
      const set = ex.sets[state.currentSetIndex]
      if (!set) return
      set.weight = action.payload.weight
      set.reps = action.payload.reps
      if (action.payload.rpe) set.rpe = action.payload.rpe
      set.completed = true
      // Update workout calories & strain incrementally
      state.activeWorkout.caloriesBurned += Math.round(action.payload.weight * action.payload.reps * 0.05)
      const strainDelta = action.payload.strainDelta ?? computeStrainFromSet(action.payload.weight, action.payload.reps)
      state.activeWorkout.strainAdded = Math.min(
        state.activeWorkout.strainAdded + strainDelta,
        21
      )
      // Activate rest timer
      state.restTimerActive = true
      state.restTimerSeconds = ex.restBetweenSets
      // Advance to next set
      if (state.currentSetIndex < ex.sets.length - 1) {
        state.currentSetIndex += 1
      }
    },

    dismissRestTimer(state) {
      state.restTimerActive = false
      state.restTimerSeconds = 0
    },

    tickRestTimer(state) {
      if (state.restTimerSeconds > 0) {
        state.restTimerSeconds -= 1
      }
      if (state.restTimerSeconds <= 0) {
        state.restTimerActive = false
      }
    },

    tickElapsed(state) {
      state.elapsedSeconds += 1
    },

    nextExercise(state) {
      if (!state.activeWorkout) return
      if (state.currentExerciseIndex < state.activeWorkout.exercises.length - 1) {
        state.currentExerciseIndex += 1
        state.currentSetIndex = 0
        state.restTimerActive = false
      }
    },

    prevExercise(state) {
      if (state.currentExerciseIndex > 0) {
        state.currentExerciseIndex -= 1
        state.currentSetIndex = 0
        state.restTimerActive = false
      }
    },

    updateSetWeight(state, action: PayloadAction<number>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[state.currentExerciseIndex]
      if (!ex) return
      const set = ex.sets[state.currentSetIndex]
      if (set && !set.completed) set.weight = action.payload
    },

    updateSetReps(state, action: PayloadAction<number>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[state.currentExerciseIndex]
      if (!ex) return
      const set = ex.sets[state.currentSetIndex]
      if (set && !set.completed) set.reps = action.payload
    },

    addExerciseToWorkout(state, action: PayloadAction<string>) {
      if (!state.activeWorkout) return
      const exercise = state.exercises.find(e => e.id === action.payload)
      if (!exercise) return
      const newEx: WorkoutExercise = {
        id: `we-${Date.now()}`,
        exerciseId: exercise.id,
        exercise,
        order: state.activeWorkout.exercises.length + 1,
        restBetweenSets: 120,
        sets: [1, 2, 3].map(n => ({
          id: `s-${++setCounter}`,
          setNumber: n,
          type: 'working' as const,
          weight: 0,
          weightUnit: 'lbs' as const,
          reps: 8,
          completed: false,
        })),
      }
      state.activeWorkout.exercises.push(newEx)
    },

    finishWorkout(state, action: PayloadAction<{ prAchieved?: PersonalRecord[] } | undefined>) {
      if (!state.activeWorkout) return
      state.activeWorkout.status = 'completed'
      state.activeWorkout.completedAt = new Date().toISOString()
      state.activeWorkout.duration = state.elapsedSeconds
      state.activeWorkout.prAchieved = action.payload?.prAchieved ?? []
      state.activeWorkout.aiSummary = generateAISummary(state.activeWorkout)
      state.lastCompletedWorkout = { ...state.activeWorkout }
      state.recentWorkouts.unshift({ ...state.activeWorkout })
      state.activeWorkout = null
      state.currentExerciseIndex = 0
      state.currentSetIndex = 0
      state.restTimerActive = false
      state.elapsedSeconds = 0
    },

    cancelWorkout(state) {
      state.activeWorkout = null
      state.currentExerciseIndex = 0
      state.currentSetIndex = 0
      state.restTimerActive = false
      state.elapsedSeconds = 0
    },

    /** Update AI summary on the last completed workout (called async after GPT-4o responds) */
    updateLastWorkoutAISummary(state, action: PayloadAction<string>) {
      if (state.lastCompletedWorkout) {
        state.lastCompletedWorkout.aiSummary = action.payload
      }
      if (state.recentWorkouts.length > 0) {
        state.recentWorkouts[0].aiSummary = action.payload
      }
    },

    setActiveExercise(state, action: PayloadAction<number>) {
      if (!state.activeWorkout) return
      if (action.payload >= 0 && action.payload < state.activeWorkout.exercises.length) {
        state.currentExerciseIndex = action.payload
        // Find the first uncompleted set, or the last set if all done
        const ex = state.activeWorkout.exercises[action.payload]
        const nextSet = ex.sets.findIndex(s => !s.completed)
        state.currentSetIndex = nextSet >= 0 ? nextSet : ex.sets.length - 1
        state.restTimerActive = false
      }
    },

    redoSet(state, action: PayloadAction<{ exerciseIndex: number; setIndex: number }>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload.exerciseIndex]
      if (!ex) return
      const set = ex.sets[action.payload.setIndex]
      if (!set) return
      // Uncomplete the set so it can be re-done
      set.completed = false
      // Move the cursor to this set
      state.currentExerciseIndex = action.payload.exerciseIndex
      state.currentSetIndex = action.payload.setIndex
    },

    removeExerciseFromWorkout(state, action: PayloadAction<number>) {
      if (!state.activeWorkout) return
      const idx = action.payload
      if (idx < 0 || idx >= state.activeWorkout.exercises.length) return
      state.activeWorkout.exercises.splice(idx, 1)
      // Re-order remaining exercises
      state.activeWorkout.exercises.forEach((e, i) => { e.order = i + 1 })
      // Adjust cursor if needed
      if (state.currentExerciseIndex >= state.activeWorkout.exercises.length) {
        state.currentExerciseIndex = Math.max(0, state.activeWorkout.exercises.length - 1)
      }
      state.currentSetIndex = 0
    },

    addSetToExercise(state, action: PayloadAction<number>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload]
      if (!ex) return
      const lastSet = ex.sets.filter(s => s.type !== 'dropset').pop()
      const nonDropCount = ex.sets.filter(s => s.type !== 'dropset').length
      ex.sets.push({
        id: `s-${++setCounter}`,
        setNumber: ex.sets.length + 1,
        type: nonDropCount < 2 ? 'warmup' : 'working',
        weight: lastSet?.weight || 0,
        weightUnit: 'lbs',
        reps: lastSet?.reps || 8,
        completed: false,
      })
      // Renumber
      ex.sets.forEach((s, i) => { s.setNumber = i + 1 })
    },

    removeSetFromExercise(state, action: PayloadAction<{ exerciseIndex: number; setIndex: number }>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload.exerciseIndex]
      if (!ex || ex.sets.length <= 1) return // keep at least 1 set
      ex.sets.splice(action.payload.setIndex, 1)
      ex.sets.forEach((s, i) => { s.setNumber = i + 1 })
      if (state.currentSetIndex >= ex.sets.length) {
        state.currentSetIndex = ex.sets.length - 1
      }
    },

    updateCompletedSetWeight(state, action: PayloadAction<{ exerciseIndex: number; setIndex: number; weight: number }>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload.exerciseIndex]
      if (!ex) return
      const set = ex.sets[action.payload.setIndex]
      if (set) set.weight = action.payload.weight
    },

    updateCompletedSetReps(state, action: PayloadAction<{ exerciseIndex: number; setIndex: number; reps: number }>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload.exerciseIndex]
      if (!ex) return
      const set = ex.sets[action.payload.setIndex]
      if (set) set.reps = action.payload.reps
    },

    updateSetType(state, action: PayloadAction<{ exerciseIndex: number; setIndex: number; type: 'warmup' | 'working' | 'dropset' | 'failure' }>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload.exerciseIndex]
      if (!ex) return
      const set = ex.sets[action.payload.setIndex]
      if (set) set.type = action.payload.type
    },

    reorderExercise(state, action: PayloadAction<{ from: number; to: number }>) {
      if (!state.activeWorkout) return
      const { from, to } = action.payload
      if (from < 0 || to < 0 || from >= state.activeWorkout.exercises.length || to >= state.activeWorkout.exercises.length) return
      const [moved] = state.activeWorkout.exercises.splice(from, 1)
      state.activeWorkout.exercises.splice(to, 0, moved)
      state.activeWorkout.exercises.forEach((e, i) => { e.order = i + 1 })
      // Keep cursor following the active exercise
      if (state.currentExerciseIndex === from) {
        state.currentExerciseIndex = to
      } else if (from < state.currentExerciseIndex && to >= state.currentExerciseIndex) {
        state.currentExerciseIndex -= 1
      } else if (from > state.currentExerciseIndex && to <= state.currentExerciseIndex) {
        state.currentExerciseIndex += 1
      }
    },

    linkExercises(state, action: PayloadAction<{ indexA: number; indexB: number }>) {
      if (!state.activeWorkout) return
      const { indexA, indexB } = action.payload
      const a = state.activeWorkout.exercises[indexA]
      const b = state.activeWorkout.exercises[indexB]
      if (!a || !b) return
      // Give both the same order value (use the smaller one)
      const sharedOrder = Math.min(a.order, b.order)
      a.order = sharedOrder
      b.order = sharedOrder
    },

    unlinkExercise(state, action: PayloadAction<number>) {
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload]
      if (!ex) return
      // Give this exercise a unique order so it's no longer grouped
      const maxOrder = Math.max(...state.activeWorkout.exercises.map(e => e.order))
      ex.order = maxOrder + 1
    },

    addDropSet(state, action: PayloadAction<{ exerciseIndex: number; afterSetIndex: number }>) {
      // Insert a drop set right after the specified set
      if (!state.activeWorkout) return
      const ex = state.activeWorkout.exercises[action.payload.exerciseIndex]
      if (!ex) return
      const parentSet = ex.sets[action.payload.afterSetIndex]
      if (!parentSet) return
      const dropWeight = Math.round(parentSet.weight * 0.7)
      const insertAt = action.payload.afterSetIndex + 1
      // Find how many consecutive drop sets already follow this parent
      let insertPos = insertAt
      while (insertPos < ex.sets.length && ex.sets[insertPos].type === 'dropset') {
        insertPos++
      }
      ex.sets.splice(insertPos, 0, {
        id: `s-${++setCounter}`,
        setNumber: insertPos + 1,
        type: 'dropset',
        weight: dropWeight,
        weightUnit: 'lbs',
        reps: parentSet.reps + 2,
        completed: false,
      })
      // Renumber all sets
      ex.sets.forEach((s, i) => { s.setNumber = i + 1 })
      // Point cursor at the new drop set
      state.currentExerciseIndex = action.payload.exerciseIndex
      state.currentSetIndex = insertPos
    },

    /** Update custom weekly split */
    updateCustomSplit(state, action: PayloadAction<{ dayIndex: number; label: string }>) {
      while (state.customSplit.length < 7) state.customSplit.push('')
      state.customSplit[action.payload.dayIndex] = action.payload.label
    },
    setCustomSplit(state, action: PayloadAction<string[]>) {
      state.customSplit = action.payload
    },
    /** Assign a program workout to a day slot */
    assignWorkoutToDay(state, action: PayloadAction<{
      dayIndex: number; programId: string; programDayId: string; dayName: string; label: string
    }>) {
      const { dayIndex, programId, programDayId, dayName, label } = action.payload
      while (state.customSplit.length < 7) state.customSplit.push('')
      state.customSplit[dayIndex] = label
      state.dayAssignments[dayIndex] = { programId, programDayId, dayName }
    },
    /** Clear a day assignment */
    clearDayAssignment(state, action: PayloadAction<number>) {
      delete state.dayAssignments[action.payload]
    },

    /** Hydrate from Supabase data */
    hydrateWorkout(state, action: PayloadAction<{
      templates?: WorkoutTemplate[]
      recentWorkouts?: Workout[]
      activeWorkout?: Workout
      exercises?: Exercise[]
      customSplit?: string[]
      dayAssignments?: Record<number, { programId: string; programDayId: string; dayName: string }>
    }>) {
      if (action.payload.templates) state.templates = action.payload.templates
      if (action.payload.recentWorkouts) state.recentWorkouts = action.payload.recentWorkouts
      if (action.payload.activeWorkout) {
        state.activeWorkout = action.payload.activeWorkout
        state.elapsedSeconds = action.payload.activeWorkout.duration ?? 0
        const firstIncomplete = findFirstIncompleteSet(action.payload.activeWorkout)
        if (firstIncomplete) {
          state.currentExerciseIndex = firstIncomplete.exIndex
          state.currentSetIndex = firstIncomplete.setIndex
        }
      }
      if (action.payload.exercises) state.exercises = action.payload.exercises
      if (action.payload.customSplit) state.customSplit = action.payload.customSplit
      if (action.payload.dayAssignments) state.dayAssignments = action.payload.dayAssignments
    },
  },
})

function findFirstIncompleteSet(workout: Workout): { exIndex: number; setIndex: number } | null {
  for (let ei = 0; ei < workout.exercises.length; ei++) {
    const ex = workout.exercises[ei]
    const si = ex.sets.findIndex(s => !s.completed)
    if (si >= 0) return { exIndex: ei, setIndex: si }
  }
  const last = workout.exercises[workout.exercises.length - 1]
  return last ? { exIndex: workout.exercises.length - 1, setIndex: last.sets.length - 1 } : null
}

function generateAISummary(workout: Workout): string {
  const totalSets = workout.exercises.reduce((sum, e) => sum + e.sets.filter(s => s.completed).length, 0)
  const totalVolume = workout.exercises.reduce(
    (sum, e) => sum + e.sets.filter(s => s.completed).reduce((v, s) => v + s.weight * s.reps, 0), 0
  )
  return `${totalSets} sets completed. Total volume: ${totalVolume.toLocaleString()} lbs. Strain added: ${workout.strainAdded.toFixed(1)}. ${workout.prAchieved.length > 0 ? `New PR on ${workout.prAchieved[0].exerciseName}!` : 'Consistent session — keep stacking.'}`
}

export const {
  startWorkoutFromTemplate, startWorkoutDirect, startEmptyWorkout, logSet, dismissRestTimer,
  tickRestTimer, tickElapsed, nextExercise, prevExercise, updateSetWeight,
  updateSetReps, addExerciseToWorkout, finishWorkout, cancelWorkout,
  setActiveExercise, redoSet, addDropSet, removeExerciseFromWorkout,
  addSetToExercise, removeSetFromExercise, updateCompletedSetWeight,
  updateCompletedSetReps, reorderExercise, updateSetType,
  linkExercises, unlinkExercise, updateLastWorkoutAISummary, hydrateWorkout,
  updateCustomSplit, setCustomSplit,
  assignWorkoutToDay, clearDayAssignment,
} = workoutSlice.actions

/** Async thunk: compute PRs from history, then finish workout */
export function finishWorkoutThunk() {
  return async (dispatch: any, getState: any) => {
    const state = getState()
    const workout = state.workout.activeWorkout
    const userId = state.ui.userId
    if (!workout) return
    let prAchieved: PersonalRecord[] = []
    if (userId) {
      const bests = await loadExerciseBests(userId)
      for (const ex of workout.exercises) {
        const eid = ex.exerciseId
        const prev = bests.get(eid)
        for (const set of ex.sets) {
          if (!set.completed || set.weight == null || set.reps == null) continue
          const w = Number(set.weight)
          const r = Number(set.reps)
          const isPR = !prev || w > prev.weight || (w === prev.weight && r > prev.reps)
          if (isPR && prev) {
            prAchieved.push({
              id: `pr-${Date.now()}-${eid}`,
              exerciseId: eid,
              exerciseName: ex.exercise.name,
              type: 'weight',
              value: w,
              previousValue: prev.weight,
              achievedAt: new Date().toISOString(),
            })
            break
          } else if (isPR && !prev) {
            prAchieved.push({
              id: `pr-${Date.now()}-${eid}`,
              exerciseId: eid,
              exerciseName: ex.exercise.name,
              type: 'weight',
              value: w,
              previousValue: 0,
              achievedAt: new Date().toISOString(),
            })
            break
          }
        }
      }
    }
    dispatch(finishWorkout({ prAchieved }))
  }
}

/** Async thunk: fetches AI summary for the last completed workout */
export function fetchAISummary() {
  return (dispatch: any, getState: any) => {
    if (!isAIAvailable()) return
    const workout = getState().workout.lastCompletedWorkout as Workout | null
    if (!workout) return

    const exerciseDetails = workout.exercises.map(e => {
      const completedSets = e.sets.filter(s => s.completed)
      return `${e.exercise.name}: ${completedSets.map(s => `${s.weight}lbs × ${s.reps}`).join(', ')}`
    }).join('\n')

    const prs = workout.prAchieved.map(p => `${p.exerciseName}: ${p.value}`).join(', ')

    const ctx = [
      `Workout: ${workout.name}`,
      `Duration: ${Math.round((workout.duration || 0) / 60)} minutes`,
      `Exercises:\n${exerciseDetails}`,
      `Strain: ${workout.strainAdded.toFixed(1)}`,
      prs ? `PRs achieved: ${prs}` : 'No PRs this session',
    ].join('\n')

    chatCompletion(
      'You are a strength coach. Summarize this workout in 2-3 concise sentences. Highlight PRs, total volume trends, and give one recovery or next-session tip. Be specific with numbers.',
      ctx,
      { maxTokens: 150, temperature: 0.7 },
    ).then(text => {
      if (text) dispatch(updateLastWorkoutAISummary(text))
    })
  }
}

export default workoutSlice.reducer

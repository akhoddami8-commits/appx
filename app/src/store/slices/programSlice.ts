import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { saveProgram as saveProgramToSupabase } from '../../services/sync'
import type {
  Program,
  ProgramDay,
  ProgramDayExercise,
  SetConfig,
  ProgramExercise,
  MuscleActivation,
  MuscleGroup,
} from '../../types/program'
import { PROGRAM_TEMPLATES } from '../../data/exerciseLibrary'

// ─── State ──────────────────────────────────────────────────

interface ProgramState {
  programs: Program[]
  activeProgram: Program | null
  editingDay: ProgramDay | null
  editingExercise: ProgramDayExercise | null
}

const initialState: ProgramState = {
  programs: [],
  activeProgram: null,
  editingDay: null,
  editingExercise: null,
}

// ─── ID Helpers ─────────────────────────────────────────────

let idCounter = Date.now()
function uid(prefix: string): string {
  return `${prefix}-${(idCounter++).toString(36)}`
}

function nowISO(): string {
  return new Date().toISOString()
}

// ─── Default set config factory ─────────────────────────────

function defaultSetsConfig(): SetConfig[] {
  return [
    { set_num: 1, type: 'S', weight: 0, reps: 10, rpe: null },
    { set_num: 2, type: 'S', weight: 0, reps: 10, rpe: null },
    { set_num: 3, type: 'S', weight: 0, reps: 10, rpe: null },
  ]
}

// ─── Internal helpers to find nested entities ───────────────

function findProgram(state: ProgramState, programId: string): Program | undefined {
  return state.programs.find((p) => p.id === programId)
}

function findDay(program: Program, dayId: string): ProgramDay | undefined {
  return program.days.find((d) => d.id === dayId)
}

function findExerciseEntry(day: ProgramDay, exerciseEntryId: string): ProgramDayExercise | undefined {
  return day.exercises.find((e) => e.id === exerciseEntryId)
}

// ─── Slice ──────────────────────────────────────────────────

const programSlice = createSlice({
  name: 'program',
  initialState,
  reducers: {
    createProgram(
      state,
      action: PayloadAction<{
        name: string
        rotation_days: number
        goal: Program['goal']
        level: Program['level']
      }>
    ) {
      const { name, rotation_days, goal, level } = action.payload
      const programId = uid('prog')
      const now = nowISO()

      const days: ProgramDay[] = Array.from({ length: rotation_days }, (_, i) => ({
        id: uid('day'),
        program_id: programId,
        day_number: i + 1,
        name: `Day ${i + 1}`,
        focus: '',
        exercises: [],
      }))

      const program: Program = {
        id: programId,
        user_id: '',
        name,
        rotation_days,
        goal,
        level,
        is_active: false,
        current_week: 1,
        total_weeks: 8,
        days,
        created_at: now,
        updated_at: now,
      }

      state.programs.push(program)
    },

    createProgramFromTemplate(state, action: PayloadAction<string>) {
      const template = PROGRAM_TEMPLATES.find((t) => t.id === action.payload)
      if (!template) return

      const programId = uid('prog')
      const now = nowISO()

      const days: ProgramDay[] = template.day_configs.map((dc) => ({
        id: uid('day'),
        program_id: programId,
        day_number: dc.day_number,
        name: dc.name,
        focus: dc.focus,
        exercises: [],
      }))

      const program: Program = {
        id: programId,
        user_id: '',
        name: template.name,
        rotation_days: template.rotation_days,
        goal: template.goal,
        level: template.level,
        is_active: false,
        current_week: 1,
        total_weeks: 8,
        days,
        created_at: now,
        updated_at: now,
      }

      state.programs.push(program)
    },

    deleteProgram(state, action: PayloadAction<string>) {
      state.programs = state.programs.filter((p) => p.id !== action.payload)
      if (state.activeProgram?.id === action.payload) {
        state.activeProgram = null
      }
    },

    setActiveProgram(state, action: PayloadAction<string>) {
      state.programs.forEach((p) => {
        p.is_active = p.id === action.payload
      })
      state.activeProgram = state.programs.find((p) => p.id === action.payload) ?? null
    },

    updateProgramWeek(state, action: PayloadAction<{ programId: string; week: number }>) {
      const program = findProgram(state, action.payload.programId)
      if (program) {
        program.current_week = action.payload.week
        program.updated_at = nowISO()
      }
    },

    setEditingDay(state, action: PayloadAction<ProgramDay | null>) {
      state.editingDay = action.payload
    },

    updateDayName(state, action: PayloadAction<{ programId: string; dayId: string; name: string }>) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (day) {
        day.name = action.payload.name
        program.updated_at = nowISO()
      }
    },

    addExerciseToDay(
      state,
      action: PayloadAction<{ programId: string; dayId: string; exercise: ProgramExercise }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return

      const entry: ProgramDayExercise = {
        id: uid('de'),
        program_day_id: day.id,
        exercise_id: action.payload.exercise.id,
        exercise: action.payload.exercise,
        order_index: day.exercises.length,
        superset_group: null,
        sets_config: defaultSetsConfig(),
        rest_seconds: 90,
        tempo: '2-0-2-0',
        notes: '',
      }

      day.exercises.push(entry)
      program.updated_at = nowISO()
    },

    removeExerciseFromDay(
      state,
      action: PayloadAction<{ programId: string; dayId: string; exerciseEntryId: string }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return

      day.exercises = day.exercises.filter((e) => e.id !== action.payload.exerciseEntryId)
      day.exercises.forEach((e, i) => {
        e.order_index = i
      })
      program.updated_at = nowISO()
    },

    reorderExercises(
      state,
      action: PayloadAction<{ programId: string; dayId: string; exerciseIds: string[] }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return

      const ordered: ProgramDayExercise[] = []
      action.payload.exerciseIds.forEach((id, index) => {
        const entry = day.exercises.find((e) => e.id === id)
        if (entry) {
          entry.order_index = index
          ordered.push(entry)
        }
      })
      day.exercises = ordered
      program.updated_at = nowISO()
    },

    updateExerciseConfig(
      state,
      action: PayloadAction<{
        programId: string
        dayId: string
        exerciseEntryId: string
        updates: Partial<ProgramDayExercise>
      }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return
      const entry = findExerciseEntry(day, action.payload.exerciseEntryId)
      if (!entry) return

      Object.assign(entry, action.payload.updates)
      program.updated_at = nowISO()
    },

    updateSetConfig(
      state,
      action: PayloadAction<{
        programId: string
        dayId: string
        exerciseEntryId: string
        sets_config: SetConfig[]
      }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return
      const entry = findExerciseEntry(day, action.payload.exerciseEntryId)
      if (!entry) return

      entry.sets_config = action.payload.sets_config
      program.updated_at = nowISO()
    },

    addSetToExercise(
      state,
      action: PayloadAction<{ programId: string; dayId: string; exerciseEntryId: string }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return
      const entry = findExerciseEntry(day, action.payload.exerciseEntryId)
      if (!entry) return

      const lastSet = entry.sets_config[entry.sets_config.length - 1]
      const newSet: SetConfig = lastSet
        ? { ...lastSet, set_num: lastSet.set_num + 1 }
        : { set_num: 1, type: 'S', weight: 0, reps: 10, rpe: null }

      entry.sets_config.push(newSet)
      program.updated_at = nowISO()
    },

    removeSetFromExercise(
      state,
      action: PayloadAction<{
        programId: string
        dayId: string
        exerciseEntryId: string
        setIndex: number
      }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return
      const entry = findExerciseEntry(day, action.payload.exerciseEntryId)
      if (!entry || entry.sets_config.length <= 1) return

      entry.sets_config.splice(action.payload.setIndex, 1)
      entry.sets_config.forEach((s, i) => {
        s.set_num = i + 1
      })
      program.updated_at = nowISO()
    },

    toggleSuperset(
      state,
      action: PayloadAction<{ programId: string; dayId: string; exerciseEntryId: string }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      const day = findDay(program, action.payload.dayId)
      if (!day) return

      const entryIndex = day.exercises.findIndex((e) => e.id === action.payload.exerciseEntryId)
      if (entryIndex === -1 || entryIndex >= day.exercises.length - 1) return

      const current = day.exercises[entryIndex]
      const next = day.exercises[entryIndex + 1]

      if (current.superset_group !== null && current.superset_group === next.superset_group) {
        current.superset_group = null
        next.superset_group = null
      } else {
        const groupId = current.superset_group ?? Date.now()
        current.superset_group = groupId
        next.superset_group = groupId
      }
      program.updated_at = nowISO()
    },

    setEditingExercise(state, action: PayloadAction<ProgramDayExercise | null>) {
      state.editingExercise = action.payload
    },

    updateProgram(
      state,
      action: PayloadAction<{ programId: string; updates: Partial<Pick<Program, 'name' | 'goal' | 'level' | 'total_weeks' | 'rotation_days'>> }>
    ) {
      const program = findProgram(state, action.payload.programId)
      if (!program) return
      Object.assign(program, action.payload.updates)
      program.updated_at = nowISO()
    },

    hydratePrograms(state, action: PayloadAction<Program[]>) {
      state.programs = action.payload
      state.activeProgram = action.payload.find((p) => p.is_active) ?? null
    },
  },
})

export const {
  createProgram,
  createProgramFromTemplate,
  deleteProgram,
  setActiveProgram,
  updateProgram,
  updateProgramWeek,
  setEditingDay,
  updateDayName,
  addExerciseToDay,
  removeExerciseFromDay,
  reorderExercises,
  updateExerciseConfig,
  updateSetConfig,
  addSetToExercise,
  removeSetFromExercise,
  toggleSuperset,
  setEditingExercise,
  hydratePrograms,
} = programSlice.actions

/** Thunk: save a program to Supabase (for explicit Save button) */
export function saveProgramThunk(programId: string) {
  return (_dispatch: any, getState: any) => {
    const state = getState()
    const program = state.program.programs.find((p: Program) => p.id === programId)
    const userId = state.ui.userId
    if (!program || !userId) return
    saveProgramToSupabase(userId, { ...program, user_id: userId })
  }
}

export default programSlice.reducer

// ─── Pure Helper Functions ──────────────────────────────────

export function getHeatLevel(score: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (score <= 0) return 0
  if (score <= 4) return 1
  if (score <= 8) return 2
  if (score <= 14) return 3
  if (score <= 20) return 4
  return 5
}

export function calculateMuscleActivation(exercises: ProgramDayExercise[]): MuscleActivation[] {
  const activationMap = new Map<MuscleGroup, { score: number; sets: number }>()

  for (const ex of exercises) {
    for (const set of ex.sets_config) {
      const multiplier = set.type === 'W' ? 0.5 : 1.0

      for (const muscle of ex.exercise.primary_muscles) {
        const current = activationMap.get(muscle) ?? { score: 0, sets: 0 }
        current.score += 1.0 * multiplier
        current.sets += 1
        activationMap.set(muscle, current)
      }

      for (const muscle of ex.exercise.secondary_muscles) {
        const current = activationMap.get(muscle) ?? { score: 0, sets: 0 }
        current.score += 0.5 * multiplier
        current.sets += 1
        activationMap.set(muscle, current)
      }
    }
  }

  const result: MuscleActivation[] = []
  activationMap.forEach((value, muscle) => {
    result.push({
      muscle,
      score: Math.round(value.score * 100) / 100,
      sets: value.sets,
      heatLevel: getHeatLevel(value.score),
    })
  })

  return result.sort((a, b) => b.score - a.score)
}

function parseTempoSum(tempo: string): number {
  const parts = tempo.split('-').map(Number)
  return parts.reduce((sum, n) => sum + (isNaN(n) ? 0 : n), 0)
}

export function calculateDayVolume(exercises: ProgramDayExercise[]): {
  totalSets: number
  totalReps: number
  estimatedTonnage: number
  estimatedDuration: number
  exerciseCount: number
} {
  let totalSets = 0
  let totalReps = 0
  let estimatedTonnage = 0
  let estimatedDuration = 0

  for (const ex of exercises) {
    const setsCount = ex.sets_config.length
    const tempoSum = parseTempoSum(ex.tempo)

    for (const set of ex.sets_config) {
      totalSets += 1
      totalReps += set.reps
      estimatedTonnage += set.weight * set.reps
    }

    estimatedDuration += setsCount * (tempoSum + ex.rest_seconds)
  }

  return {
    totalSets,
    totalReps,
    estimatedTonnage: Math.round(estimatedTonnage),
    estimatedDuration: Math.round(estimatedDuration),
    exerciseCount: exercises.length,
  }
}

// Program types for Workout Builder

export type ProgramGoal = 'hypertrophy' | 'strength' | 'endurance' | 'powerlifting' | 'general'
export type ProgramLevel = 'beginner' | 'intermediate' | 'advanced'
export type SetConfigType = 'W' | 'S' | 'F' // Warm-up, Straight/working, Failure
export type MovementPattern = 'pull' | 'push' | 'hinge' | 'squat' | 'carry' | 'rotate' | 'isolation'
export type EquipmentType = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight' | 'kettlebell' | 'band' | 'other'
export type ExerciseCategory = 'compound' | 'isolation'

// Muscle groups that map to the SVG heatmap regions
export type MuscleGroup =
  | 'chest' | 'front_delts' | 'side_delts' | 'rear_delts'
  | 'traps' | 'lats' | 'upper_back' | 'lower_back'
  | 'biceps' | 'triceps' | 'forearms'
  | 'abs' | 'obliques'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves'
  | 'neck' | 'hip_flexors'

export interface SetConfig {
  set_num: number
  type: SetConfigType
  weight: number
  reps: number
  rpe: number | null
}

export interface ProgramExercise {
  id: string
  name: string
  category: ExerciseCategory
  movement_pattern: MovementPattern
  equipment: EquipmentType
  primary_muscles: MuscleGroup[]
  secondary_muscles: MuscleGroup[]
  is_custom: boolean
  emoji: string // display icon
}

export interface ProgramDayExercise {
  id: string
  program_day_id: string
  exercise_id: string
  exercise: ProgramExercise
  order_index: number
  superset_group: number | null
  sets_config: SetConfig[]
  rest_seconds: number
  tempo: string // e.g. "3-1-2-0"
  notes: string
}

export interface ProgramDay {
  id: string
  program_id: string
  day_number: number
  name: string
  focus: string
  exercises: ProgramDayExercise[]
}

export interface Program {
  id: string
  user_id: string
  name: string
  rotation_days: number
  goal: ProgramGoal
  level: ProgramLevel
  is_active: boolean
  current_week: number
  total_weeks: number
  days: ProgramDay[]
  created_at: string
  updated_at: string
}

// Heatmap calculation types
export interface MuscleActivation {
  muscle: MuscleGroup
  score: number
  sets: number
  heatLevel: 0 | 1 | 2 | 3 | 4 | 5
}

// Template type for pre-built programs
export interface ProgramTemplate {
  id: string
  name: string
  emoji: string
  rotation_days: number
  goal: ProgramGoal
  level: ProgramLevel
  day_configs: { day_number: number; name: string; focus: string }[]
}

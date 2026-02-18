/* ===== App X — Phase 1 Type Definitions ===== */

// ── Wearable ──
export type WearableSource = 'whoop' | 'oura' | 'apple_watch' | 'garmin' | 'fitbit'
export type MetricType =
  | 'heart_rate'
  | 'heart_rate_variability'
  | 'resting_heart_rate'
  | 'blood_oxygen'
  | 'skin_temperature'
  | 'respiratory_rate'
  | 'steps'
  | 'calories_active'
  | 'calories_total'
  | 'strain'
  | 'recovery_score'
  | 'sleep_score'
  | 'readiness_score'

export interface ConnectedDevice {
  id: string
  source: WearableSource
  deviceName: string
  connectedAt: string
  lastSyncAt: string
  status: 'connected' | 'disconnected' | 'syncing'
}

export interface NormalizedDataPoint {
  id: string
  source: WearableSource
  metric: MetricType
  value: number
  unit: string
  timestamp: string
  confidence: number
}

// ── Perfect Day Rings ──
export interface RingState {
  current: number
  target: number
  percentage: number
  isClosed: boolean
  label: string
}

export interface PerfectDayState {
  date: string
  nutrition: RingState
  recovery: RingState
  strain: RingState
  isPerfectDay: boolean
  streak: number
}

// ── Workout & Training ──
export type WorkoutType = 'strength' | 'cardio' | 'hiit' | 'flexibility' | 'sport' | 'custom'
export type WorkoutStatus = 'planned' | 'active' | 'completed' | 'cancelled'
export type SetType = 'warmup' | 'working' | 'dropset' | 'failure'

export interface Exercise {
  id: string
  name: string
  category: string
  muscleGroups: string[]
  equipment: string
}

export interface ExerciseSet {
  id: string
  setNumber: number
  type: SetType
  weight: number
  weightUnit: 'lbs' | 'kg'
  reps: number
  rpe?: number
  completed: boolean
  heartRateAvg?: number
  restDuration?: number
}

export interface WorkoutExercise {
  id: string
  exerciseId: string
  exercise: Exercise
  order: number
  sets: ExerciseSet[]
  restBetweenSets: number
  aiSuggestion?: string
}

export interface Workout {
  id: string
  name: string
  type: WorkoutType
  status: WorkoutStatus
  startedAt?: string
  completedAt?: string
  duration?: number
  exercises: WorkoutExercise[]
  strainAdded: number
  caloriesBurned: number
  heartRateAvg?: number
  heartRatePeak?: number
  aiSummary?: string
  prAchieved: PersonalRecord[]
  feeling?: 1 | 2 | 3 | 4 | 5
  notes?: string
  templateId?: string
}

export interface WorkoutTemplate {
  id: string
  name: string
  exercises: WorkoutExercise[]
  lastPerformed?: string
  estimatedDuration: number
}

export interface PersonalRecord {
  id: string
  exerciseId: string
  exerciseName: string
  type: 'weight' | 'reps' | 'volume'
  value: number
  previousValue: number
  achievedAt: string
}

// ── Sleep & Recovery ──
export type SleepStage = 'awake' | 'light' | 'deep' | 'rem'

export interface SleepStageEntry {
  stage: SleepStage
  startTime: string
  duration: number // minutes
}

export interface SleepSession {
  id: string
  date: string
  bedtime: string
  wakeTime: string
  totalDuration: number
  sleepScore: number
  stages: SleepStageEntry[]
  hrvAvg: number
  restingHR: number
  respiratoryRate: number
  sleepEfficiency: number
  aiAnalysis: string
}

export interface RecoveryScore {
  date: string
  overall: number
  hrv: number
  restingHR: number
  sleepQuality: number
  previousDayStrain: number
  status: 'green' | 'yellow' | 'red'
  recommendation: string
}

export interface SleepDebt {
  currentHours: number
  trending: 'up' | 'down' | 'stable'
  estimatedClearDate: string
}

// ── Nutrition ──
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout'

export interface Macros {
  protein: number
  carbs: number
  fat: number
  fiber?: number
  sugar?: number
}

export interface MealItem {
  name: string
  calories: number
  macros: Macros
  quantity?: string  // e.g. "1 cup", "200g"
}

export interface MealMicros {
  fiber?: number      // g
  sugar?: number      // g
  sodium?: number     // mg
  potassium?: number  // mg
  calcium?: number    // mg
  iron?: number       // mg
  vitaminA?: number   // mcg
  vitaminC?: number   // mg
  vitaminD?: number   // mcg
  omega3?: number     // g
}

export interface Meal {
  id: string
  type: MealType
  time: string  // "07:30"
  name: string  // e.g. "Oatmeal with Banana"
  items: MealItem[]
  totalCalories: number
  macros: Macros
  micros?: MealMicros
  photo?: string  // base64 or URL
  aiAnalyzed?: boolean
}

export interface Supplement {
  id: string
  name: string
  dosage: string       // e.g. "5g", "2000 IU"
  taken: boolean
  takenAt?: string     // time string
  color: string        // accent color for the ring
  icon: string         // emoji or short label
}

export interface FastingWindow {
  protocol: string      // "16:8", "18:6", "OMAD"
  fastStartHour: number // 24h format, e.g. 20 = 8pm
  fastEndHour: number   // e.g. 12 = noon
  isCurrentlyEating: boolean
}

export interface MicroNutrient {
  id: string
  name: string
  current: number
  target: number
  unit: string   // "g", "mg", "mcg"
  color: string
}

export interface PreFuelSuggestion {
  workoutName: string
  workoutTime: string  // "2:00 PM"
  carbsNeeded: number
  proteinNeeded: number
  waterNeeded: number  // liters
  alerts: { message: string; priority: 'high' | 'medium' | 'low' }[]
  aiInsight: string
}

export interface NutritionDay {
  date: string
  caloriesEaten: number
  caloriesBurned: number
  caloriesTarget: number
  protein: { current: number; target: number }
  carbs: { current: number; target: number }
  fat: { current: number; target: number }
  waterIntake: number
  waterTarget: number
  ringPercentage: number
  meals: Meal[]
  supplements: Supplement[]
  fastingWindow: FastingWindow
  microNutrients: MicroNutrient[]
  preFuel?: PreFuelSuggestion
  goalTag: 'cutting' | 'bulking' | 'maintenance'
}

// ── Morning Check-In ──
export type CheckInFeeling = 'fresh' | 'okay' | 'tired' | 'wrecked'
export type CheckInTime = 'morning' | 'afternoon' | 'evening'

export interface MorningCheckIn {
  id: string
  date: string
  completedAt?: string
  confirmWorkout: boolean | null
  preferredTime: CheckInTime | null
  feeling: CheckInFeeling | null
  isCompleted: boolean
}

// ── Settings ──
export interface UserProfile {
  id: string
  displayName: string
  email: string
  avatarUrl?: string
}

export interface UserSettings {
  units: 'imperial' | 'metric'
  restTimerDuration: number
  notifications: {
    morningCheckIn: boolean
    workoutReminders: boolean
    recoveryAlerts: boolean
    sleepReminders: boolean
  }
  aiTone: 'supportive' | 'brutally_honest' | 'balanced'
}

// ── Disciplines & Multi-Sport Training ──
export type Discipline = 'strength' | 'running' | 'cycling' | 'swimming' | 'hiking' | 'yoga' | 'other'

export interface DisciplineProfile {
  id: Discipline
  label: string
  icon: string
  color: string
  goal: string
  goalMetric?: string // e.g. "5K", "FTP", "1RM"
  lastSession?: string // ISO date
  totalSessions: number
  weeklyFrequency: number // target sessions per week
  preferences: DisciplinePreferences
}

export interface DisciplinePreferences {
  // Strength
  focus?: 'hypertrophy' | 'strength' | 'endurance' | 'power' | 'general'
  // Running
  shoes?: string
  terrain?: 'road' | 'trail' | 'track' | 'treadmill'
  // Cycling
  bikeType?: 'road' | 'mountain' | 'indoor' | 'gravel'
  ftpWatts?: number
  // General
  timeLimit?: number // minutes
  partnerName?: string
  musicPlaylist?: string
  warmupDuration?: number
  cooldownDuration?: number
}

export interface RecentDisciplineSession {
  id: string
  discipline: Discipline
  name: string
  date: string
  duration: number // minutes
  strain: number
  calories: number
  // Discipline-specific
  distance?: number // km
  avgPace?: string // "4:05/km"
  avgWatts?: number
  avgHR?: number
  peakHR?: number
  zones?: { zone: number; minutes: number }[]
}

// ── HR Zones ──
export interface HRZone {
  zone: number
  name: string
  minBpm: number
  maxBpm: number
  color: string
}

// ── UI State ──
export type ActiveTab = 'home' | 'train' | 'fuel' | 'social'

export interface HRVTrendPoint {
  date: string
  value: number
}

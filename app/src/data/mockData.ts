import type {
  Exercise,
  WorkoutTemplate,
  Workout,
  SleepSession,
  RecoveryScore,
  MetricType,
  NutritionDay,
  Meal,
  Supplement,
  FastingWindow,
  MicroNutrient,
  PreFuelSuggestion,
  PerfectDayState,
  MorningCheckIn,
  ConnectedDevice,
  NormalizedDataPoint,
  UserProfile,
  UserSettings,
  HRVTrendPoint,
  SleepDebt,
  DisciplineProfile,
  RecentDisciplineSession,
  HRZone,
} from '../types'

// ── Exercises ──
export const exercises: Exercise[] = [
  { id: 'ex1', name: 'Squat', category: 'Legs', muscleGroups: ['Quads', 'Glutes', 'Hamstrings'], equipment: 'Barbell' },
  { id: 'ex2', name: 'Deadlift', category: 'Legs', muscleGroups: ['Hamstrings', 'Glutes', 'Back'], equipment: 'Barbell' },
  { id: 'ex3', name: 'Leg Press', category: 'Legs', muscleGroups: ['Quads', 'Glutes'], equipment: 'Machine' },
  { id: 'ex4', name: 'Bench Press', category: 'Chest', muscleGroups: ['Chest', 'Triceps', 'Shoulders'], equipment: 'Barbell' },
  { id: 'ex5', name: 'Overhead Press', category: 'Shoulders', muscleGroups: ['Shoulders', 'Triceps'], equipment: 'Barbell' },
  { id: 'ex6', name: 'Barbell Row', category: 'Back', muscleGroups: ['Back', 'Biceps'], equipment: 'Barbell' },
  { id: 'ex7', name: 'Pull-Up', category: 'Back', muscleGroups: ['Back', 'Biceps'], equipment: 'Bodyweight' },
  { id: 'ex8', name: 'Dumbbell Curl', category: 'Arms', muscleGroups: ['Biceps'], equipment: 'Dumbbell' },
  { id: 'ex9', name: 'Tricep Pushdown', category: 'Arms', muscleGroups: ['Triceps'], equipment: 'Cable' },
  { id: 'ex10', name: 'Leg Curl', category: 'Legs', muscleGroups: ['Hamstrings'], equipment: 'Machine' },
  { id: 'ex11', name: 'Calf Raise', category: 'Legs', muscleGroups: ['Calves'], equipment: 'Machine' },
  { id: 'ex12', name: 'Incline Bench', category: 'Chest', muscleGroups: ['Chest', 'Shoulders'], equipment: 'Barbell' },
]

// ── Templates ──
export const templates: WorkoutTemplate[] = [
  {
    id: 'tpl1',
    name: 'Heavy Leg Day',
    estimatedDuration: 45,
    lastPerformed: '2026-02-08',
    exercises: [
      {
        id: 'we1', exerciseId: 'ex1', exercise: exercises[0], order: 1, restBetweenSets: 180,
        sets: [
          { id: 's1', setNumber: 1, type: 'warmup', weight: 135, weightUnit: 'lbs', reps: 12, completed: false },
          { id: 's2', setNumber: 2, type: 'warmup', weight: 155, weightUnit: 'lbs', reps: 10, completed: false },
          { id: 's3', setNumber: 3, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's4', setNumber: 4, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
        ],
      },
      {
        id: 'we2', exerciseId: 'ex2', exercise: exercises[1], order: 2, restBetweenSets: 180,
        sets: [
          { id: 's5', setNumber: 1, type: 'warmup', weight: 225, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's6', setNumber: 2, type: 'working', weight: 315, weightUnit: 'lbs', reps: 5, completed: false },
          { id: 's7', setNumber: 3, type: 'working', weight: 315, weightUnit: 'lbs', reps: 5, completed: false },
        ],
      },
      {
        id: 'we3', exerciseId: 'ex3', exercise: exercises[2], order: 3, restBetweenSets: 120,
        sets: [
          { id: 's8', setNumber: 1, type: 'warmup', weight: 315, weightUnit: 'lbs', reps: 12, completed: false },
          { id: 's9', setNumber: 2, type: 'working', weight: 405, weightUnit: 'lbs', reps: 10, completed: false },
          { id: 's10', setNumber: 3, type: 'working', weight: 405, weightUnit: 'lbs', reps: 10, completed: false },
        ],
      },
    ],
  },
  {
    id: 'tpl2',
    name: 'Upper Push',
    estimatedDuration: 50,
    lastPerformed: '2026-02-06',
    exercises: [
      {
        id: 'we4', exerciseId: 'ex4', exercise: exercises[3], order: 1, restBetweenSets: 150,
        sets: [
          { id: 's11', setNumber: 1, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's12', setNumber: 2, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's13', setNumber: 3, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's14', setNumber: 4, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
        ],
      },
      {
        id: 'we5', exerciseId: 'ex5', exercise: exercises[4], order: 2, restBetweenSets: 120,
        sets: [
          { id: 's15', setNumber: 1, type: 'working', weight: 115, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's16', setNumber: 2, type: 'working', weight: 115, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's17', setNumber: 3, type: 'working', weight: 115, weightUnit: 'lbs', reps: 8, completed: false },
        ],
      },
      {
        id: 'we6', exerciseId: 'ex12', exercise: exercises[11], order: 3, restBetweenSets: 120,
        sets: [
          { id: 's18', setNumber: 1, type: 'working', weight: 155, weightUnit: 'lbs', reps: 10, completed: false },
          { id: 's19', setNumber: 2, type: 'working', weight: 155, weightUnit: 'lbs', reps: 10, completed: false },
          { id: 's20', setNumber: 3, type: 'working', weight: 155, weightUnit: 'lbs', reps: 10, completed: false },
        ],
      },
    ],
  },
  {
    id: 'tpl3',
    name: 'Upper Pull',
    estimatedDuration: 45,
    lastPerformed: '2026-02-04',
    exercises: [
      {
        id: 'we7', exerciseId: 'ex6', exercise: exercises[5], order: 1, restBetweenSets: 150,
        sets: [
          { id: 's21', setNumber: 1, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's22', setNumber: 2, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
          { id: 's23', setNumber: 3, type: 'working', weight: 185, weightUnit: 'lbs', reps: 8, completed: false },
        ],
      },
      {
        id: 'we8', exerciseId: 'ex7', exercise: exercises[6], order: 2, restBetweenSets: 120,
        sets: [
          { id: 's24', setNumber: 1, type: 'working', weight: 0, weightUnit: 'lbs', reps: 10, completed: false },
          { id: 's25', setNumber: 2, type: 'working', weight: 0, weightUnit: 'lbs', reps: 10, completed: false },
          { id: 's26', setNumber: 3, type: 'working', weight: 0, weightUnit: 'lbs', reps: 10, completed: false },
        ],
      },
      {
        id: 'we9', exerciseId: 'ex8', exercise: exercises[7], order: 3, restBetweenSets: 90,
        sets: [
          { id: 's27', setNumber: 1, type: 'working', weight: 35, weightUnit: 'lbs', reps: 12, completed: false },
          { id: 's28', setNumber: 2, type: 'working', weight: 35, weightUnit: 'lbs', reps: 12, completed: false },
          { id: 's29', setNumber: 3, type: 'working', weight: 35, weightUnit: 'lbs', reps: 12, completed: false },
        ],
      },
    ],
  },
]

// ── Recent Workouts (completed) ──
export const recentWorkouts: Workout[] = [
  {
    id: 'w1', name: 'Heavy Leg Day', type: 'strength', status: 'completed',
    startedAt: '2026-02-08T07:00:00', completedAt: '2026-02-08T07:48:00', duration: 48,
    exercises: templates[0].exercises.map(e => ({
      ...e, sets: e.sets.map(s => ({ ...s, completed: true })),
    })),
    strainAdded: 8.2, caloriesBurned: 420, heartRateAvg: 142, heartRatePeak: 172,
    aiSummary: 'Strong session. Squat volume up 4% vs last week. Deadlift form held steady at 315. Recovery was yellow but you pushed through cleanly.',
    prAchieved: [], feeling: 4, templateId: 'tpl1',
  },
  {
    id: 'w2', name: 'Upper Push', type: 'strength', status: 'completed',
    startedAt: '2026-02-06T16:30:00', completedAt: '2026-02-06T17:22:00', duration: 52,
    exercises: templates[1].exercises.map(e => ({
      ...e, sets: e.sets.map(s => ({ ...s, completed: true })),
    })),
    strainAdded: 6.1, caloriesBurned: 340, heartRateAvg: 128, heartRatePeak: 158,
    aiSummary: 'Bench press volume consistent. OHP felt lighter — your shoulder mobility is improving. Consider adding a 4th set next session.',
    prAchieved: [{ id: 'pr1', exerciseId: 'ex4', exerciseName: 'Bench Press', type: 'weight', value: 195, previousValue: 185, achievedAt: '2026-02-06T16:45:00' }],
    feeling: 5, templateId: 'tpl2',
  },
  {
    id: 'w3', name: 'Upper Pull', type: 'strength', status: 'completed',
    startedAt: '2026-02-04T07:15:00', completedAt: '2026-02-04T08:00:00', duration: 45,
    exercises: templates[2].exercises.map(e => ({
      ...e, sets: e.sets.map(s => ({ ...s, completed: true })),
    })),
    strainAdded: 5.8, caloriesBurned: 310, heartRateAvg: 125, heartRatePeak: 148,
    aiSummary: 'Pull-ups at 3×10 bodyweight is solid. Barbell rows looked clean. Curl volume up — keep it.',
    prAchieved: [], feeling: 4, templateId: 'tpl3',
  },
]

// ── Sleep ──
export const lastSleepSession: SleepSession = {
  id: 'sleep1',
  date: '2026-02-09',
  bedtime: '2026-02-08T23:15:00',
  wakeTime: '2026-02-09T06:27:00',
  totalDuration: 432,
  sleepScore: 82,
  stages: [
    { stage: 'light', startTime: '23:20', duration: 45 },
    { stage: 'deep', startTime: '00:05', duration: 55 },
    { stage: 'light', startTime: '01:00', duration: 30 },
    { stage: 'rem', startTime: '01:30', duration: 25 },
    { stage: 'light', startTime: '01:55', duration: 40 },
    { stage: 'deep', startTime: '02:35', duration: 50 },
    { stage: 'light', startTime: '03:25', duration: 25 },
    { stage: 'rem', startTime: '03:50', duration: 35 },
    { stage: 'awake', startTime: '04:25', duration: 8 },
    { stage: 'light', startTime: '04:33', duration: 30 },
    { stage: 'rem', startTime: '05:03', duration: 40 },
    { stage: 'light', startTime: '05:43', duration: 44 },
  ],
  hrvAvg: 45,
  restingHR: 52,
  respiratoryRate: 15.2,
  sleepEfficiency: 89,
  aiAnalysis: 'Deep sleep 22% below your average. You missed your magnesium ring yesterday — likely connected. HRV stable at 45ms. Consider an earlier bedtime tonight to clear your 2.3h sleep debt.',
}

export const sleepDebt: SleepDebt = {
  currentHours: 2.3,
  trending: 'down',
  estimatedClearDate: '2026-02-13',
}

export const hrvTrend: HRVTrendPoint[] = [
  { date: '2026-02-03', value: 42 },
  { date: '2026-02-04', value: 44 },
  { date: '2026-02-05', value: 41 },
  { date: '2026-02-06', value: 46 },
  { date: '2026-02-07', value: 48 },
  { date: '2026-02-08', value: 43 },
  { date: '2026-02-09', value: 45 },
]

// ── Recovery ──
export const todayRecovery: RecoveryScore = {
  date: '2026-02-09',
  overall: 78,
  hrv: 45,
  restingHR: 52,
  sleepQuality: 82,
  previousDayStrain: 8.2,
  status: 'yellow',
  recommendation: 'Recovery is moderate. Good for moderate-intensity training. Avoid a max-effort session today.',
}

// ── Nutrition (today) ──

export const todayMeals: Meal[] = [
  {
    id: 'meal-1', type: 'breakfast', time: '07:30',
    name: 'Oatmeal with Banana & Peanut Butter',
    items: [
      { name: 'Oatmeal', calories: 300, macros: { protein: 10, carbs: 54, fat: 5, fiber: 8 }, quantity: '1 cup' },
      { name: 'Banana', calories: 105, macros: { protein: 1, carbs: 27, fat: 0, fiber: 3 }, quantity: '1 medium' },
      { name: 'Peanut Butter', calories: 188, macros: { protein: 7, carbs: 6, fat: 16, fiber: 2 }, quantity: '2 tbsp' },
    ],
    totalCalories: 593, macros: { protein: 18, carbs: 87, fat: 21, fiber: 13 },
  },
  {
    id: 'meal-2', type: 'snack', time: '10:00',
    name: 'Protein Shake',
    items: [
      { name: 'Whey Protein', calories: 120, macros: { protein: 24, carbs: 3, fat: 1 }, quantity: '1 scoop' },
      { name: 'Almond Milk', calories: 30, macros: { protein: 1, carbs: 1, fat: 2.5 }, quantity: '1 cup' },
    ],
    totalCalories: 150, macros: { protein: 25, carbs: 4, fat: 3.5 },
  },
  {
    id: 'meal-3', type: 'lunch', time: '12:30',
    name: 'Chicken Rice Bowl',
    items: [
      { name: 'Grilled Chicken', calories: 280, macros: { protein: 52, carbs: 0, fat: 6 }, quantity: '200g' },
      { name: 'Brown Rice', calories: 215, macros: { protein: 5, carbs: 45, fat: 1.8, fiber: 3 }, quantity: '1 cup' },
      { name: 'Mixed Vegetables', calories: 80, macros: { protein: 3, carbs: 15, fat: 0.5, fiber: 5 }, quantity: '1 cup' },
      { name: 'Olive Oil', calories: 120, macros: { protein: 0, carbs: 0, fat: 14 }, quantity: '1 tbsp' },
    ],
    totalCalories: 695, macros: { protein: 60, carbs: 60, fat: 22.3, fiber: 8 },
  },
  {
    id: 'meal-4', type: 'pre_workout', time: '14:30',
    name: 'Pre-Workout Snack',
    items: [
      { name: 'Rice Cakes', calories: 70, macros: { protein: 1, carbs: 15, fat: 0.5 }, quantity: '2 cakes' },
      { name: 'Honey', calories: 64, macros: { protein: 0, carbs: 17, fat: 0 }, quantity: '1 tbsp' },
      { name: 'Greek Yogurt', calories: 100, macros: { protein: 17, carbs: 6, fat: 0.7 }, quantity: '170g' },
    ],
    totalCalories: 234, macros: { protein: 18, carbs: 38, fat: 1.2 },
  },
]

export const supplementStack: Supplement[] = [
  { id: 'supp-1', name: 'Creatine', dosage: '5g', taken: true, takenAt: '07:45', color: '#22C55E', icon: 'C' },
  { id: 'supp-2', name: 'Vitamin D', dosage: '2000 IU', taken: true, takenAt: '07:45', color: '#22C55E', icon: 'D' },
  { id: 'supp-3', name: 'Fish Oil', dosage: '1000mg', taken: false, color: '#22C55E', icon: 'O' },
  { id: 'supp-4', name: 'Magnesium', dosage: '400mg', taken: false, color: '#22C55E', icon: 'Mg' },
  { id: 'supp-5', name: 'Iron', dosage: '18mg', taken: true, takenAt: '12:30', color: '#22C55E', icon: 'Fe' },
  { id: 'supp-6', name: 'Zinc', dosage: '15mg', taken: false, color: '#22C55E', icon: 'Zn' },
]

export const defaultFastingWindow: FastingWindow = {
  protocol: '16:8',
  fastStartHour: 20,  // 8 PM
  fastEndHour: 12,     // 12 PM (noon)
  isCurrentlyEating: true,
}

export const microNutrients: MicroNutrient[] = [
  { id: 'fiber', name: 'Fiber', current: 21, target: 30, unit: 'g', color: '#22C55E' },
  { id: 'potassium', name: 'Potassium', current: 2800, target: 4700, unit: 'mg', color: '#22C55E' },
  { id: 'calcium', name: 'Calcium', current: 650, target: 1000, unit: 'mg', color: '#FFFFFF' },
  { id: 'vitc', name: 'Vitamin C', current: 45, target: 90, unit: 'mg', color: '#22C55E' },
  { id: 'vita', name: 'Vitamin A', current: 600, target: 900, unit: 'mcg', color: '#E5383B' },
  { id: 'omega3', name: 'Omega-3', current: 0.8, target: 1.6, unit: 'g', color: '#2563EB' },
]

export const preFuelSuggestion: PreFuelSuggestion = {
  workoutName: 'Heavy Leg Day',
  workoutTime: '3:00 PM',
  carbsNeeded: 80,
  proteinNeeded: 30,
  waterNeeded: 0.75,
  alerts: [
    { message: 'Heavy legs today. You need carbs — aim for 80g+ before session.', priority: 'high' },
    { message: 'Last time you skipped pre-workout carbs, your volume dropped 22%.', priority: 'medium' },
    { message: 'Hydration looks low — drink 750ml before 2 PM.', priority: 'medium' },
  ],
  aiInsight: 'Last leg day you had oatmeal + banana 90min before and performed 15% above average. Try that again today.',
}

export const todayNutrition: NutritionDay = {
  date: '2026-02-09',
  caloriesEaten: 1672,
  caloriesBurned: 2410,
  caloriesTarget: 2600,
  protein: { current: 121, target: 200 },
  carbs: { current: 189, target: 250 },
  fat: { current: 48, target: 70 },
  waterIntake: 2.1,
  waterTarget: 3.5,
  ringPercentage: 72,
  meals: todayMeals,
  supplements: supplementStack,
  fastingWindow: defaultFastingWindow,
  microNutrients,
  preFuel: preFuelSuggestion,
  goalTag: 'cutting',
}

// ── Perfect Day ──
export const todayPerfectDay: PerfectDayState = {
  date: '2026-02-09',
  nutrition: { current: 72, target: 100, percentage: 72, isClosed: false, label: 'Nutrition' },
  recovery: { current: 88, target: 100, percentage: 88, isClosed: true, label: 'Sleep' },
  strain: { current: 45, target: 100, percentage: 45, isClosed: false, label: 'Strain' },
  isPerfectDay: false,
  streak: 5,
}

// ── Morning Check-In ──
export const todayCheckIn: MorningCheckIn = {
  id: 'ci1',
  date: '2026-02-09',
  confirmWorkout: null,
  preferredTime: null,
  feeling: null,
  isCompleted: false,
}

// ── Wearable ──
export const connectedDevices: ConnectedDevice[] = [
  { id: 'dev1', source: 'whoop', deviceName: 'WHOOP 4.0', connectedAt: '2026-01-15', lastSyncAt: '2026-02-09T06:30:00', status: 'connected' },
]

export const latestMetrics: NormalizedDataPoint[] = [
  { id: 'm1', source: 'whoop', metric: 'heart_rate', value: 68, unit: 'bpm', timestamp: '2026-02-09T09:00:00', confidence: 0.95 },
  { id: 'm2', source: 'whoop', metric: 'heart_rate_variability', value: 45, unit: 'ms', timestamp: '2026-02-09T06:30:00', confidence: 0.92 },
  { id: 'm3', source: 'whoop', metric: 'resting_heart_rate', value: 52, unit: 'bpm', timestamp: '2026-02-09T06:30:00', confidence: 0.94 },
  { id: 'm4', source: 'whoop', metric: 'strain', value: 4.5, unit: '', timestamp: '2026-02-09T09:00:00', confidence: 0.9 },
  { id: 'm5', source: 'whoop', metric: 'recovery_score', value: 78, unit: '%', timestamp: '2026-02-09T06:30:00', confidence: 0.93 },
  { id: 'm6', source: 'whoop', metric: 'calories_total', value: 1240, unit: 'cal', timestamp: '2026-02-09T09:00:00', confidence: 0.88 },
  { id: 'm7', source: 'whoop', metric: 'steps' as MetricType, value: 4200, unit: '', timestamp: '2026-02-09T09:00:00', confidence: 0.85 },
  { id: 'm8', source: 'whoop', metric: 'blood_oxygen', value: 98, unit: '%', timestamp: '2026-02-09T06:30:00', confidence: 0.9 },
  { id: 'm9', source: 'whoop', metric: 'respiratory_rate', value: 15.2, unit: 'rpm', timestamp: '2026-02-09T06:30:00', confidence: 0.88 },
]

// ── Disciplines ──
export const disciplineProfiles: DisciplineProfile[] = [
  {
    id: 'strength', label: 'Strength', icon: '🏋️', color: '#E5383B',
    goal: '315 lb squat · 225 lb bench', goalMetric: '1RM',
    lastSession: '2026-02-08T07:48:00', totalSessions: 84, weeklyFrequency: 4,
    preferences: { focus: 'hypertrophy', timeLimit: 60 },
  },
  {
    id: 'running', label: 'Running', icon: '🏃', color: '#22C55E',
    goal: 'Sub 20min 5K', goalMetric: '5K',
    lastSession: '2026-02-07T06:30:00', totalSessions: 42, weeklyFrequency: 3,
    preferences: { shoes: 'Nike Vaporfly 3', terrain: 'road', timeLimit: 45 },
  },
  {
    id: 'cycling', label: 'Cycling', icon: '🚴', color: '#FFFFFF',
    goal: '190W for 2 hours', goalMetric: 'FTP',
    lastSession: '2026-02-05T16:00:00', totalSessions: 28, weeklyFrequency: 2,
    preferences: { bikeType: 'road', ftpWatts: 175, timeLimit: 120 },
  },
  {
    id: 'swimming', label: 'Swimming', icon: '🏊', color: '#2563EB',
    goal: '1500m under 22min', goalMetric: '1500m',
    lastSession: '2026-02-03T07:00:00', totalSessions: 15, weeklyFrequency: 1,
    preferences: { timeLimit: 45 },
  },
  {
    id: 'yoga', label: 'Yoga', icon: '🧘', color: '#2563EB',
    goal: 'Daily mobility · 20min', goalMetric: 'Consistency',
    lastSession: '2026-02-08T21:00:00', totalSessions: 60, weeklyFrequency: 5,
    preferences: { timeLimit: 20 },
  },
]

export const recentDisciplineSessions: RecentDisciplineSession[] = [
  {
    id: 'rs1', discipline: 'strength', name: 'Heavy Leg Day', date: '2026-02-08T07:00:00',
    duration: 48, strain: 8.2, calories: 420, avgHR: 142, peakHR: 172,
  },
  {
    id: 'rs2', discipline: 'running', name: 'Easy 5K', date: '2026-02-07T06:30:00',
    duration: 24, strain: 5.4, calories: 310, distance: 5.0, avgPace: '4:48/km', avgHR: 155, peakHR: 168,
    zones: [{ zone: 1, minutes: 2 }, { zone: 2, minutes: 8 }, { zone: 3, minutes: 10 }, { zone: 4, minutes: 4 }],
  },
  {
    id: 'rs3', discipline: 'strength', name: 'Upper Push', date: '2026-02-06T16:30:00',
    duration: 52, strain: 6.1, calories: 340, avgHR: 128, peakHR: 158,
  },
  {
    id: 'rs4', discipline: 'cycling', name: 'Endurance Ride', date: '2026-02-05T16:00:00',
    duration: 90, strain: 9.1, calories: 780, distance: 42.5, avgWatts: 168, avgHR: 148, peakHR: 175,
    zones: [{ zone: 1, minutes: 5 }, { zone: 2, minutes: 35 }, { zone: 3, minutes: 40 }, { zone: 4, minutes: 10 }],
  },
  {
    id: 'rs5', discipline: 'running', name: 'Tempo Run', date: '2026-02-04T06:30:00',
    duration: 32, strain: 7.8, calories: 390, distance: 7.2, avgPace: '4:26/km', avgHR: 165, peakHR: 182,
    zones: [{ zone: 2, minutes: 4 }, { zone: 3, minutes: 8 }, { zone: 4, minutes: 16 }, { zone: 5, minutes: 4 }],
  },
]

export const hrZones: HRZone[] = [
  { zone: 1, name: 'Recovery', minBpm: 100, maxBpm: 124, color: '#555555' },
  { zone: 2, name: 'Base', minBpm: 124, maxBpm: 148, color: '#22C55E' },
  { zone: 3, name: 'Tempo', minBpm: 148, maxBpm: 162, color: '#888888' },
  { zone: 4, name: 'Threshold', minBpm: 162, maxBpm: 176, color: '#FF6B2C' },
  { zone: 5, name: 'Max', minBpm: 176, maxBpm: 200, color: '#E5383B' },
]

// ── User ──
export const userProfile: UserProfile = {
  id: 'u1',
  displayName: 'Rali',
  email: 'rali@appx.io',
}

export const userSettings: UserSettings = {
  units: 'imperial',
  restTimerDuration: 120,
  notifications: { morningCheckIn: true, workoutReminders: true, recoveryAlerts: true, sleepReminders: true },
  aiTone: 'brutally_honest',
}

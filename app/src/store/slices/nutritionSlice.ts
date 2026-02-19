import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { NutritionDay, Meal, Supplement } from '../../types'

export interface ScanItem {
  name: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  servingSize: string
  servingMultiplier: number
}

interface ScanResults {
  items: ScanItem[]
  photoDataUrl?: string
}

interface NutritionState {
  today: NutritionDay
  scanResults: ScanResults | null
}

const emptyNutritionDay: NutritionDay = {
  date: new Date().toISOString().split('T')[0],
  caloriesEaten: 0,
  caloriesBurned: 0,
  caloriesTarget: 2400,
  protein: { current: 0, target: 150 },
  carbs: { current: 0, target: 250 },
  fat: { current: 0, target: 70 },
  waterIntake: 0,
  waterTarget: 8,
  ringPercentage: 0,
  meals: [],
  supplements: [
    { id: 'supp-1', name: 'Creatine', dosage: '5g', taken: false, color: '#22C55E', icon: 'C' },
    { id: 'supp-2', name: 'Vitamin D', dosage: '2000 IU', taken: false, color: '#FBBF24', icon: 'D' },
    { id: 'supp-3', name: 'Fish Oil', dosage: '1000mg', taken: false, color: '#06B6D4', icon: 'O' },
    { id: 'supp-4', name: 'Magnesium', dosage: '400mg', taken: false, color: '#8B5CF6', icon: 'Mg' },
    { id: 'supp-5', name: 'Iron', dosage: '18mg', taken: false, color: '#EF4444', icon: 'Fe' },
    { id: 'supp-6', name: 'Zinc', dosage: '15mg', taken: false, color: '#F59E0B', icon: 'Zn' },
  ],
  fastingWindow: { protocol: '16:8', fastStartHour: 20, fastEndHour: 12, isCurrentlyEating: true },
  microNutrients: [
    { id: 'fiber', name: 'Fiber', current: 0, target: 30, unit: 'g', color: '#22C55E' },
    { id: 'potassium', name: 'Potassium', current: 0, target: 3500, unit: 'mg', color: '#F59E0B' },
    { id: 'calcium', name: 'Calcium', current: 0, target: 1000, unit: 'mg', color: '#3B82F6' },
    { id: 'vitc', name: 'Vitamin C', current: 0, target: 90, unit: 'mg', color: '#F97316' },
    { id: 'vita', name: 'Vitamin A', current: 0, target: 900, unit: 'mcg', color: '#EF4444' },
    { id: 'omega3', name: 'Omega-3', current: 0, target: 1.6, unit: 'g', color: '#06B6D4' },
    { id: 'iron', name: 'Iron', current: 0, target: 18, unit: 'mg', color: '#8B5CF6' },
    { id: 'sodium', name: 'Sodium', current: 0, target: 2300, unit: 'mg', color: '#EC4899' },
    { id: 'vitd', name: 'Vitamin D', current: 0, target: 20, unit: 'mcg', color: '#FBBF24' },
    { id: 'sugar', name: 'Sugar', current: 0, target: 50, unit: 'g', color: '#F43F5E' },
  ],
  goalTag: 'maintenance',
}

const initialState: NutritionState = {
  today: emptyNutritionDay,
  scanResults: null,
}

/** Micro nutrient ID → meal micros field mapping */
const MICRO_FIELD_MAP: Record<string, keyof import('../../types').MealMicros> = {
  fiber: 'fiber',
  potassium: 'potassium',
  calcium: 'calcium',
  vitc: 'vitaminC',
  vita: 'vitaminA',
  omega3: 'omega3',
  iron: 'iron',
  sodium: 'sodium',
  vitd: 'vitaminD',
  sugar: 'sugar',
}

function recalcTotals(state: NutritionState) {
  const meals = state.today.meals

  // ── Macros ──
  state.today.caloriesEaten = meals.reduce((s, m) => s + m.totalCalories, 0)
  state.today.protein.current = Math.round(meals.reduce((s, m) => s + m.macros.protein, 0))
  state.today.carbs.current = Math.round(meals.reduce((s, m) => s + m.macros.carbs, 0))
  state.today.fat.current = Math.round(meals.reduce((s, m) => s + m.macros.fat, 0))

  // Ring = avg of calorie + macro adherence
  const calPct = Math.min(100, (state.today.caloriesEaten / state.today.caloriesTarget) * 100)
  const proPct = Math.min(100, (state.today.protein.current / state.today.protein.target) * 100)
  const carbPct = Math.min(100, (state.today.carbs.current / state.today.carbs.target) * 100)
  const fatPct = Math.min(100, (state.today.fat.current / state.today.fat.target) * 100)
  state.today.ringPercentage = Math.round((calPct + proPct + carbPct + fatPct) / 4)

  // ── Micronutrients — recalculate from all meals ──
  for (const micro of state.today.microNutrients) {
    const field = MICRO_FIELD_MAP[micro.id]
    if (!field) continue
    let total = 0
    for (const meal of meals) {
      // Prefer meal.micros (AI-analyzed or from food DB)
      if (meal.micros && meal.micros[field] != null) {
        total += meal.micros[field]!
      } else if (field === 'fiber') {
        // Fallback: sum fiber from individual item macros (old meals without micros)
        for (const item of meal.items) {
          if (item.macros.fiber) total += item.macros.fiber
        }
      }
    }
    micro.current = Math.round(total * 10) / 10
  }
}

const nutritionSlice = createSlice({
  name: 'nutrition',
  initialState,
  reducers: {
    logMeal(state, action: PayloadAction<Meal>) {
      state.today.meals.push(action.payload)
      recalcTotals(state)
    },
    removeMeal(state, action: PayloadAction<string>) {
      state.today.meals = state.today.meals.filter(m => m.id !== action.payload)
      recalcTotals(state)
    },
    toggleSupplement(state, action: PayloadAction<string>) {
      const supp = state.today.supplements.find(s => s.id === action.payload)
      if (supp) {
        supp.taken = !supp.taken
        if (supp.taken) {
          const now = new Date()
          supp.takenAt = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
        } else {
          supp.takenAt = undefined
        }
      }
    },
    addSupplement(state, action: PayloadAction<Supplement>) {
      state.today.supplements.push(action.payload)
    },
    removeSupplement(state, action: PayloadAction<string>) {
      state.today.supplements = state.today.supplements.filter(s => s.id !== action.payload)
    },
    addWater(state, action: PayloadAction<number>) {
      state.today.waterIntake = Math.min(
        state.today.waterTarget * 1.5,
        +(state.today.waterIntake + action.payload).toFixed(2)
      )
    },
    toggleFasting(state) {
      state.today.fastingWindow.isCurrentlyEating = !state.today.fastingWindow.isCurrentlyEating
    },

    /** Hydrate from Supabase data */
    hydrateNutrition(state, action: PayloadAction<{ today?: NutritionDay }>) {
      if (action.payload.today) state.today = action.payload.today
    },

    setScanResults(state, action: PayloadAction<ScanResults>) {
      state.scanResults = action.payload
    },
    clearScanResults(state) {
      state.scanResults = null
    },
    adjustScanItem(state, action: PayloadAction<{ index: number; servingMultiplier: number }>) {
      if (state.scanResults && state.scanResults.items[action.payload.index]) {
        state.scanResults.items[action.payload.index].servingMultiplier = action.payload.servingMultiplier
      }
    },
  },
})

export const { logMeal, removeMeal, toggleSupplement, addSupplement, removeSupplement, addWater, toggleFasting, hydrateNutrition, setScanResults, clearScanResults, adjustScanItem } = nutritionSlice.actions
export default nutritionSlice.reducer

import { useState, useRef, useEffect, useCallback } from 'react'
import { useAppDispatch } from '../store'
import { logMeal } from '../store/slices/nutritionSlice'
import { bumpBodyScore } from '../store/slices/recoverySlice'
import { chatJSON, analyzeImageAI, isAIAvailable } from '../services/ai'
import { analyzeImageWithTasty, isTastyAPIAvailable } from '../services/tastyapi'
import CleanCameraOverlay from './CleanCameraOverlay'
import type { MealType, Meal, MealMicros } from '../types'

const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
  { value: 'pre_workout', label: 'Pre-Workout' },
  { value: 'post_workout', label: 'Post-Workout' },
]

/* ── Common foods for quick search ── */
const FOOD_DB = [
  { name: 'Chicken Breast (6oz)', cal: 280, p: 53, c: 0, f: 6, micros: { iron: 1.1, potassium: 510, sodium: 85 } },
  { name: 'Salmon Fillet (6oz)', cal: 350, p: 40, c: 0, f: 20, micros: { omega3: 2.6, vitaminD: 14, potassium: 620, iron: 0.5 } },
  { name: 'Eggs (2 large)', cal: 140, p: 12, c: 1, f: 10, micros: { vitaminA: 160, vitaminD: 2, iron: 1.8, calcium: 56 } },
  { name: 'Oatmeal (1 cup cooked)', cal: 300, p: 10, c: 54, f: 5, micros: { fiber: 8, iron: 2.1, potassium: 164 } },
  { name: 'Brown Rice (1 cup)', cal: 215, p: 5, c: 45, f: 2, micros: { fiber: 3.5, iron: 0.8, potassium: 84 } },
  { name: 'Sweet Potato (1 medium)', cal: 103, p: 2, c: 24, f: 0, micros: { fiber: 4, vitaminA: 1096, vitaminC: 22, potassium: 438 } },
  { name: 'Banana (1 medium)', cal: 105, p: 1, c: 27, f: 0, micros: { fiber: 3, potassium: 422, vitaminC: 10 } },
  { name: 'Greek Yogurt (1 cup)', cal: 130, p: 22, c: 8, f: 0, micros: { calcium: 230, potassium: 280 } },
  { name: 'Avocado (1 whole)', cal: 322, p: 4, c: 17, f: 29, micros: { fiber: 13, potassium: 975, vitaminC: 20, omega3: 0.2 } },
  { name: 'Almonds (1/4 cup)', cal: 207, p: 8, c: 7, f: 18, micros: { fiber: 4, calcium: 76, iron: 1.1, potassium: 208 } },
  { name: 'Broccoli (1 cup)', cal: 55, p: 4, c: 11, f: 0, micros: { fiber: 5, vitaminC: 135, vitaminA: 120, calcium: 62, iron: 1.1, potassium: 457 } },
  { name: 'Spinach (2 cups raw)', cal: 14, p: 2, c: 2, f: 0, micros: { fiber: 1.3, vitaminA: 563, vitaminC: 17, iron: 1.6, calcium: 59, potassium: 334 } },
  { name: 'Steak (8oz ribeye)', cal: 544, p: 50, c: 0, f: 36, micros: { iron: 3.2, potassium: 580, sodium: 110 } },
  { name: 'White Rice (1 cup)', cal: 204, p: 4, c: 44, f: 0, micros: { iron: 0.2, potassium: 55 } },
  { name: 'Whole Wheat Bread (2 slices)', cal: 160, p: 8, c: 30, f: 2, micros: { fiber: 4, iron: 1.4, calcium: 60, potassium: 120 } },
  { name: 'Peanut Butter (2 tbsp)', cal: 188, p: 7, c: 6, f: 16, micros: { fiber: 2, potassium: 189, iron: 0.6 } },
  { name: 'Protein Shake (1 scoop + water)', cal: 120, p: 24, c: 3, f: 1, micros: { calcium: 100, iron: 1 } },
  { name: 'Mixed Berries (1 cup)', cal: 70, p: 1, c: 17, f: 0, micros: { fiber: 4, vitaminC: 50, potassium: 150 } },
  { name: 'Pasta (1 cup cooked)', cal: 220, p: 8, c: 43, f: 1, micros: { fiber: 2.5, iron: 1.8 } },
  { name: 'Olive Oil (1 tbsp)', cal: 119, p: 0, c: 0, f: 14, micros: { omega3: 0.1 } },
]

type Mode = 'choose' | 'ai' | 'photo' | 'search' | 'manual'

interface ParsedMeal {
  name: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  sugar: number
  items: { name: string; calories: number; protein: number; carbs: number; fat: number }[]
  micros: {
    potassium?: number; calcium?: number; iron?: number
    vitaminA?: number; vitaminC?: number; vitaminD?: number
    omega3?: number; sodium?: number
  }
}

export default function MealLogModal({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch()
  const [mode, setMode] = useState<Mode>('choose')
  const [mealType, setMealType] = useState<MealType>('snack')

  // AI mode
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState<ParsedMeal | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Search mode
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedItems, setSelectedItems] = useState<typeof FOOD_DB>([])
  const searchRef = useRef<HTMLInputElement>(null)

  // Manual mode
  const [manualName, setManualName] = useState('')
  const [manualCal, setManualCal] = useState('')
  const [manualP, setManualP] = useState('')
  const [manualC, setManualC] = useState('')
  const [manualF, setManualF] = useState('')
  const [manualFiber, setManualFiber] = useState('')

  // Photo mode
  const [photoCapture, setPhotoCapture] = useState<string | null>(null)
  const [photoLoading, setPhotoLoading] = useState(false)
  const [photoResult, setPhotoResult] = useState<ParsedMeal | null>(null)
  const [photoCameraError, setPhotoCameraError] = useState<string | null>(null)
  const [photoCameraReady, setPhotoCameraReady] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const photoFileRef = useRef<HTMLInputElement>(null)

  // Auto-focus inputs when mode changes
  useEffect(() => {
    if (mode === 'ai') setTimeout(() => inputRef.current?.focus(), 100)
    if (mode === 'search') setTimeout(() => searchRef.current?.focus(), 100)
  }, [mode])

  /* ── Auto-detect meal type from time of day ── */
  useEffect(() => {
    const h = new Date().getHours()
    if (h >= 5 && h < 10) setMealType('breakfast')
    else if (h >= 11 && h < 14) setMealType('lunch')
    else if (h >= 17 && h < 21) setMealType('dinner')
    else setMealType('snack')
  }, [])

  /* ── Photo / Camera ── */
  const startCamera = useCallback(async () => {
    setPhotoCameraError(null)
    setPhotoCameraReady(false)
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setPhotoCameraError('Camera not available. Tap below to upload a photo.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setPhotoCameraReady(true)
      }
    } catch (err: any) {
      const name = err?.name || ''
      if (name === 'NotAllowedError') setPhotoCameraError('Camera access denied. Tap "Try Again" or "Choose Photo" to upload.')
      else setPhotoCameraError('Could not start camera. Tap "Choose Photo" to upload an image.')
    }
  }, [])

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setPhotoCameraReady(false)
  }, [])

  useEffect(() => {
    if (mode === 'photo' && !photoCapture) startCamera()
    else stopCamera()
    return () => stopCamera()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, photoCapture])

  const handlePickPhoto = async () => {
    if ((window as any).Capacitor?.isNativePlatform?.()) {
      try {
        const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera')
        const photo = await Camera.getPhoto({
          source: CameraSource.Photos,
          resultType: CameraResultType.DataUrl,
          quality: 90,
        })
        if (photo.dataUrl) {
          setPhotoCapture(photo.dataUrl)
          stopCamera()
          handlePhotoAnalyze(photo.dataUrl)
        }
      } catch {}
    } else {
      photoFileRef.current?.click()
    }
  }

  const handleSnap = () => {
    if (photoCameraReady && videoRef.current && canvasRef.current) {
      const v = videoRef.current
      const c = canvasRef.current
      c.width = v.videoWidth
      c.height = v.videoHeight
      c.getContext('2d')?.drawImage(v, 0, 0)
      const dataUrl = c.toDataURL('image/jpeg', 0.7)
      setPhotoCapture(dataUrl)
      stopCamera()
      handlePhotoAnalyze(dataUrl)
    } else {
      handlePickPhoto()
    }
  }

  const handlePhotoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setPhotoCapture(dataUrl)
      stopCamera()
      handlePhotoAnalyze(dataUrl)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handlePhotoAnalyze = async (dataUrl: string) => {
    setPhotoLoading(true)

    // Priority 1: TastyAPI — USDA-backed nutrition from photo
    if (isTastyAPIAvailable()) {
      const tasty = await analyzeImageWithTasty(dataUrl)
      if (tasty?.analysis) {
        const a = tasty.analysis
        setPhotoResult({
          name: a.foodName,
          calories: a.nutrients.calories.amount,
          protein: a.nutrients.protein.amount,
          carbs: a.nutrients.carbohydrates.amount,
          fat: a.nutrients.fat.amount,
          fiber: 0, sugar: 0,
          items: [{ name: a.foodName, calories: a.nutrients.calories.amount, protein: a.nutrients.protein.amount, carbs: a.nutrients.carbohydrates.amount, fat: a.nutrients.fat.amount }],
          micros: {},
        })
        setPhotoLoading(false)
        return
      }
    }

    // Priority 2: LLM Vision (Claude or Groq Vision)
    if (isAIAvailable()) {
      const description = await analyzeImageAI(
        dataUrl,
        'Identify all food items in this photo. List each item with estimated portion size. Be specific.'
      )
      if (description) {
        const result = await chatJSON<ParsedMeal>(
          `You are a nutrition analysis AI. The user's meal was identified from a photo. Return JSON with:
{"name":"short meal title","calories":number,"protein":g,"carbs":g,"fat":g,"fiber":g,"sugar":g,
"items":[{"name":"item","calories":num,"protein":num,"carbs":num,"fat":num}],
"micros":{"potassium":mg,"calcium":mg,"iron":mg,"vitaminA":mcg,"vitaminC":mg,"vitaminD":mcg,"omega3":g,"sodium":mg}}
Use USDA values. Round to nearest integer except omega3 (1 decimal).`,
          `Food identified in photo: ${description}`,
          { name: 'Meal', calories: 400, protein: 25, carbs: 35, fat: 15, fiber: 4, sugar: 5,
            items: [{ name: 'Meal', calories: 400, protein: 25, carbs: 35, fat: 15 }], micros: {} },
          { maxTokens: 400, temperature: 0.2 },
        )
        setPhotoResult(result)
        setPhotoLoading(false)
        return
      }
    }

    // Priority 3: Fallback demo data
    const mockResults = [
      { name: 'Grilled Chicken Salad', calories: 420, protein: 38, carbs: 22, fat: 18, fiber: 5, sugar: 4,
        items: [{ name: 'Grilled Chicken Salad', calories: 420, protein: 38, carbs: 22, fat: 18 }],
        micros: { potassium: 550, calcium: 80, iron: 2, vitaminC: 25 } },
      { name: 'Salmon & Rice Bowl', calories: 550, protein: 42, carbs: 55, fat: 16, fiber: 3, sugar: 2,
        items: [{ name: 'Salmon & Rice Bowl', calories: 550, protein: 42, carbs: 55, fat: 16 }],
        micros: { omega3: 2.4, potassium: 620, vitaminD: 14 } },
    ]
    await new Promise(r => setTimeout(r, 1500))
    setPhotoResult(mockResults[Math.floor(Math.random() * mockResults.length)])
    setPhotoLoading(false)
  }

  const handleSavePhoto = () => {
    if (!photoResult) return
    const now = new Date()
    const meal: Meal = {
      id: `meal-${Date.now()}`,
      type: mealType,
      time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      name: photoResult.name,
      items: photoResult.items.map(i => ({
        name: i.name, calories: i.calories,
        macros: { protein: i.protein, carbs: i.carbs, fat: i.fat },
      })),
      totalCalories: photoResult.calories,
      macros: { protein: photoResult.protein, carbs: photoResult.carbs, fat: photoResult.fat, fiber: photoResult.fiber, sugar: photoResult.sugar },
      micros: photoResult.micros as MealMicros,
      photo: photoCapture || undefined,
      aiAnalyzed: true,
    }
    dispatch(logMeal(meal))
    dispatch(bumpBodyScore(2))
    onClose()
  }

  /* ── AI Parse ── */
  const handleAIParse = async () => {
    if (!aiInput.trim()) return
    setAiLoading(true)
    setAiResult(null)

    const result = await chatJSON<ParsedMeal>(
      `You are a nutrition analysis AI. The user describes what they ate. Return a JSON object with:
{
  "name": "short meal title",
  "calories": total_calories_number,
  "protein": grams, "carbs": grams, "fat": grams,
  "fiber": grams, "sugar": grams,
  "items": [{"name":"item","calories":num,"protein":num,"carbs":num,"fat":num}],
  "micros": {
    "potassium": mg_or_0, "calcium": mg_or_0, "iron": mg_or_0,
    "vitaminA": mcg_or_0, "vitaminC": mg_or_0, "vitaminD": mcg_or_0,
    "omega3": grams_or_0, "sodium": mg_or_0
  }
}
Be accurate. Use USDA standard portions. If quantity not specified, assume standard single serving. Round to nearest integer except omega3 (1 decimal).`,
      aiInput.trim(),
      {
        name: aiInput.trim(),
        calories: 300, protein: 20, carbs: 30, fat: 10, fiber: 3, sugar: 5,
        items: [{ name: aiInput.trim(), calories: 300, protein: 20, carbs: 30, fat: 10 }],
        micros: {},
      },
      { maxTokens: 400, temperature: 0.2 },
    )

    setAiResult(result)
    setAiLoading(false)
  }

  const handleSaveAI = () => {
    if (!aiResult) return
    const now = new Date()
    const meal: Meal = {
      id: `meal-${Date.now()}`,
      type: mealType,
      time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      name: aiResult.name,
      items: aiResult.items.map(i => ({
        name: i.name, calories: i.calories,
        macros: { protein: i.protein, carbs: i.carbs, fat: i.fat },
      })),
      totalCalories: aiResult.calories,
      macros: { protein: aiResult.protein, carbs: aiResult.carbs, fat: aiResult.fat, fiber: aiResult.fiber, sugar: aiResult.sugar },
      micros: aiResult.micros as MealMicros,
      aiAnalyzed: true,
    }
    dispatch(logMeal(meal))
    dispatch(bumpBodyScore(2))
    onClose()
  }

  /* ── Search ── */
  const filteredFoods = searchQuery.trim()
    ? FOOD_DB.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : FOOD_DB

  const toggleFood = (food: typeof FOOD_DB[0]) => {
    setSelectedItems(prev =>
      prev.find(f => f.name === food.name)
        ? prev.filter(f => f.name !== food.name)
        : [...prev, food]
    )
  }

  const handleSaveSearch = () => {
    if (selectedItems.length === 0) return
    const now = new Date()
    const totalCal = selectedItems.reduce((s, f) => s + f.cal, 0)
    const totalP = selectedItems.reduce((s, f) => s + f.p, 0)
    const totalC = selectedItems.reduce((s, f) => s + f.c, 0)
    const totalF = selectedItems.reduce((s, f) => s + f.f, 0)

    // Merge micros
    const mergedMicros: MealMicros = {}
    for (const item of selectedItems) {
      if (item.micros) {
        for (const [k, v] of Object.entries(item.micros)) {
          const key = k as keyof MealMicros
          mergedMicros[key] = ((mergedMicros[key] as number) || 0) + (v as number)
        }
      }
    }

    // Sum fiber from food items
    const totalFiber = selectedItems.reduce((s, f) => s + (f.micros?.fiber || 0), 0)

    const meal: Meal = {
      id: `meal-${Date.now()}`,
      type: mealType,
      time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      name: selectedItems.length === 1 ? selectedItems[0].name : `${selectedItems[0].name} + ${selectedItems.length - 1} more`,
      items: selectedItems.map(f => ({
        name: f.name, calories: f.cal,
        macros: { protein: f.p, carbs: f.c, fat: f.f, fiber: f.micros?.fiber },
      })),
      totalCalories: totalCal,
      macros: { protein: totalP, carbs: totalC, fat: totalF, fiber: totalFiber },
      micros: mergedMicros,
    }
    dispatch(logMeal(meal))
    dispatch(bumpBodyScore(2))
    onClose()
  }

  /* ── Manual ── */
  const handleSaveManual = () => {
    const cal = Number(manualCal) || 0
    const p = Number(manualP) || 0
    const c = Number(manualC) || 0
    const f = Number(manualF) || 0
    const fib = Number(manualFiber) || 0
    if (!manualName.trim() || cal <= 0) return
    const now = new Date()
    const meal: Meal = {
      id: `meal-${Date.now()}`,
      type: mealType,
      time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      name: manualName.trim(),
      items: [{ name: manualName.trim(), calories: cal, macros: { protein: p, carbs: c, fat: f, fiber: fib } }],
      totalCalories: cal,
      macros: { protein: p, carbs: c, fat: f, fiber: fib },
      micros: { fiber: fib },
    }
    dispatch(logMeal(meal))
    dispatch(bumpBodyScore(2))
    onClose()
  }

  const timeStr = `${new Date().getHours().toString().padStart(2, '0')}:${new Date().getMinutes().toString().padStart(2, '0')}`

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
    }}>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} />

      {/* Sheet */}
      <div style={{
        position: 'relative', zIndex: 1,
        maxWidth: 430, width: '100%', margin: '0 auto',
        background: '#0C0C0C', borderRadius: '20px 20px 0 0',
        border: '1px solid #1A1A1A', borderBottom: 'none',
        maxHeight: '88vh', overflow: 'auto',
        animation: 'sheetUp 0.25s ease-out',
      }}>
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 6px' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: '#1A1A1A' }} />
        </div>

        <div style={{ padding: '4px 20px 32px' }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontFamily: 'var(--font-mono)', fontSize: 14, letterSpacing: 1.5, fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
              {mode === 'choose' ? 'LOG MEAL' : mode === 'ai' ? 'DESCRIBE YOUR MEAL' : mode === 'photo' ? 'SNAP & SCAN' : mode === 'search' ? 'QUICK ADD' : 'MANUAL ENTRY'}
            </h2>
            <div style={{ display: 'flex', gap: 8 }}>
              {mode !== 'choose' && (
                <button type="button" onClick={() => { setMode('choose'); setAiResult(null); setAiLoading(false); setSelectedItems([]); setPhotoCapture(null); setPhotoResult(null); stopCamera() }} style={ghostBtn}>
                  Back
                </button>
              )}
              <button type="button" onClick={() => { stopCamera(); onClose() }} style={{
                background: 'none', border: 'none', color: '#555', fontSize: 18, cursor: 'pointer', padding: '0 4px',
              }}>✕</button>
            </div>
          </div>

          {/* Meal type + time */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 5, flex: 1, flexWrap: 'wrap' }}>
              {MEAL_TYPES.map(t => (
                <button key={t.value} type="button" onClick={() => setMealType(t.value)} style={{
                  padding: '4px 10px', borderRadius: 20, cursor: 'pointer',
                  background: mealType === t.value ? '#22C55E' : 'transparent',
                  color: mealType === t.value ? '#000000' : '#666666',
                  border: `1px solid ${mealType === t.value ? '#22C55E' : '#1A1A1A'}`,
                  fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, letterSpacing: 0.5,
                  transition: 'all 0.15s',
                }}>
                  {t.label}
                </button>
              ))}
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', flexShrink: 0 }}>{timeStr}</span>
          </div>

          {/* ═══ CHOOSE MODE ═══ */}
          {mode === 'choose' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* AI Describe */}
              <button type="button" onClick={() => setMode('ai')} style={optionBtn}>
                <div style={iconWrap('#22C55E')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                  </svg>
                </div>
                <div style={{ textAlign: 'left', flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>Describe It</div>
                  <div style={{ fontSize: 11, color: '#444444', marginTop: 2 }}>
                    {isAIAvailable() ? 'Type what you ate — AI calculates everything' : 'AI unavailable — add API key'}
                  </div>
                </div>
                {isAIAvailable() && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', letterSpacing: 0.5 }}>AI</span>}
              </button>

              {/* Snap a Photo */}
              <button type="button" onClick={() => setMode('photo')} style={optionBtn}>
                <div style={iconWrap('#F59E0B')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                </div>
                <div style={{ textAlign: 'left', flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>Snap a Photo</div>
                  <div style={{ fontSize: 11, color: '#444444', marginTop: 2 }}>AI analyzes your meal from a picture</div>
                </div>
                {isAIAvailable() && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#F59E0B', letterSpacing: 0.5 }}>AI</span>}
              </button>

              {/* Quick Search */}
              <button type="button" onClick={() => setMode('search')} style={optionBtn}>
                <div style={iconWrap('#2563EB')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>Quick Add</div>
                  <div style={{ fontSize: 11, color: '#444444', marginTop: 2 }}>Search common foods with full micros</div>
                </div>
              </button>

              {/* Manual */}
              <button type="button" onClick={() => setMode('manual')} style={optionBtn}>
                <div style={iconWrap('#888888')}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#888888" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>Manual Entry</div>
                  <div style={{ fontSize: 11, color: '#444444', marginTop: 2 }}>Enter calories and macros yourself</div>
                </div>
              </button>
            </div>
          )}

          {/* ═══ AI DESCRIBE MODE ═══ */}
          {mode === 'ai' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ position: 'relative' }}>
                <input
                  ref={inputRef}
                  type="text"
                  value={aiInput}
                  onChange={e => setAiInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAIParse()}
                  placeholder='e.g. "2 eggs, toast with avocado, black coffee"'
                  style={{
                    ...inputStyle, paddingRight: 76, marginBottom: 0,
                    fontSize: 15, paddingTop: 14, paddingBottom: 14,
                  }}
                />
                <button type="button" onClick={handleAIParse}
                  disabled={!aiInput.trim() || aiLoading}
                  style={{
                    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                    padding: '8px 16px', borderRadius: 10, border: 'none', cursor: 'pointer',
                    background: aiInput.trim() && !aiLoading ? '#22C55E' : '#1A1A1A',
                    color: aiInput.trim() && !aiLoading ? '#000' : '#444',
                    fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: 1,
                    transition: 'all 0.15s',
                  }}>
                  {aiLoading ? '…' : 'ANALYZE'}
                </button>
              </div>

              {/* Loading */}
              {aiLoading && (
                <div style={{ padding: '24px 0', textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#22C55E', letterSpacing: 1 }}>
                    Analyzing your meal…
                  </div>
                </div>
              )}

              {/* AI Result */}
              {aiResult && !aiLoading && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{
                    ...cardStyle, padding: 20,
                    border: '1px solid rgba(34,197,94,0.15)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#22C55E', letterSpacing: 2, marginBottom: 6 }}>AI RESULT</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3 }}>{aiResult.name}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 800, color: '#FFFFFF', lineHeight: 1 }}>{aiResult.calories}</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#666', letterSpacing: 0.5 }}>calories</div>
                      </div>
                    </div>

                    {/* Macro breakdown grid */}
                    <div style={{
                      display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12,
                      padding: '14px 0', borderTop: '1px solid #1A1A1A', borderBottom: '1px solid #1A1A1A',
                    }}>
                      {[
                        { label: 'Protein', value: aiResult.protein, color: '#E5383B', unit: 'g' },
                        { label: 'Carbs', value: aiResult.carbs, color: '#22C55E', unit: 'g' },
                        { label: 'Fat', value: aiResult.fat, color: '#2563EB', unit: 'g' },
                        { label: 'Fiber', value: aiResult.fiber, color: '#888', unit: 'g' },
                      ].map(m => (
                        <div key={m.label} style={{ textAlign: 'center' }}>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, color: m.color }}>{m.value}{m.unit}</div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', letterSpacing: 0.5, marginTop: 2 }}>{m.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Micros (if any) */}
                    {aiResult.micros && Object.keys(aiResult.micros).length > 0 && (
                      <div style={{ paddingTop: 12 }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#444', letterSpacing: 1.5, marginBottom: 8 }}>MICRONUTRIENTS</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {Object.entries(aiResult.micros).filter(([, v]) => v && v > 0).map(([k, v]) => (
                            <span key={k} style={{
                              padding: '4px 10px', borderRadius: 8,
                              background: 'rgba(255,255,255,0.03)', border: '1px solid #1A1A1A',
                              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888',
                            }}>
                              {MICRO_LABELS[k] || k}: {typeof v === 'number' && v < 10 ? v.toFixed(1) : Math.round(v as number)}{MICRO_UNITS[k] || ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Individual items */}
                    {aiResult.items.length > 1 && (
                      <div style={{ marginTop: 12, borderTop: '1px solid #1A1A1A', paddingTop: 10 }}>
                        {aiResult.items.map((item, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                            <span style={{ fontSize: 12, color: '#888' }}>{item.name}</span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444' }}>{item.calories} cal</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="button" onClick={() => { setAiResult(null); setAiInput('') }} style={{
                      ...saveBtn, flex: 1, background: 'transparent', border: '1px solid #1A1A1A', color: '#888',
                    }}>Try Again</button>
                    <button type="button" onClick={handleSaveAI} style={{ ...saveBtn, flex: 2 }}>Log Meal</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═══ PHOTO MODE ═══ */}
          {mode === 'photo' && (
            <div>
              {/* Smart Camera Overlay */}
              <div style={{ height: 340, borderRadius: 14, overflow: 'hidden', marginBottom: 14 }}>
                <CleanCameraOverlay
                  status={photoLoading ? 'scanning' : photoResult ? 'detected' : 'idle'}
                  detectionLabel={photoResult ? `${photoResult.name} — ${photoResult.calories} cal` : undefined}
                  onCapture={handleSnap}
                  onRetake={() => { setPhotoCapture(null); setPhotoResult(null) }}
                >
                  {!photoCapture ? (
                    <>
                      <video ref={videoRef} autoPlay playsInline muted
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: photoCameraReady ? 'block' : 'none' }} />
                      {!photoCameraReady && (
                        <div style={{
                          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
                          alignItems: 'center', justifyContent: 'center', background: '#0A0A0A', gap: 12, padding: 24,
                        }}>
                          {photoCameraError ? (
                            <>
                              <div style={{ fontSize: 32 }}>📷</div>
                              <div style={{ color: '#888', fontSize: 12, textAlign: 'center', lineHeight: 1.5 }}>{photoCameraError}</div>
                              <button type="button" onClick={handlePickPhoto} style={{
                                padding: '10px 20px', background: '#22C55E', border: 'none', borderRadius: 8,
                                color: '#000', fontWeight: 700, fontSize: 12, cursor: 'pointer',
                              }}>Choose Photo</button>
                            </>
                          ) : (
                            <div style={{ color: '#555', fontSize: 11, fontFamily: 'var(--font-mono)' }}>Starting camera...</div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <img src={photoCapture} alt="Meal" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                </CleanCameraOverlay>
              </div>

              {/* Hidden file input for photo fallback */}
              <input ref={photoFileRef} type="file" accept="image/*" capture="environment"
                onChange={handlePhotoFileSelect} style={{ display: 'none' }} />

              {/* Photo AI Result */}
              {photoResult && !photoLoading && (
                <div>
                  <div style={{ ...cardStyle, marginBottom: 12, borderColor: 'rgba(34,197,94,0.25)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', letterSpacing: 1.5, marginBottom: 4 }}>TARGET ACQUIRED</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>{photoResult.name}</div>
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800, color: '#FFFFFF' }}>
                        {photoResult.calories}
                        <span style={{ fontSize: 10, color: '#444', fontWeight: 600 }}> cal</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                      <MacroChip label="Protein" value={`${photoResult.protein}g`} color="#E5383B" />
                      <MacroChip label="Carbs" value={`${photoResult.carbs}g`} color="#22C55E" />
                      <MacroChip label="Fat" value={`${photoResult.fat}g`} color="#2563EB" />
                      <MacroChip label="Fiber" value={`${photoResult.fiber}g`} color="#888" />
                    </div>

                    {photoResult.micros && Object.keys(photoResult.micros).length > 0 && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', letterSpacing: 1.5, marginBottom: 8 }}>MICRONUTRIENTS</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {Object.entries(photoResult.micros).filter(([, v]) => v && v > 0).map(([k, v]) => (
                            <span key={k} style={{
                              padding: '3px 8px', borderRadius: 6,
                              background: '#111', border: '1px solid #1A1A1A',
                              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888',
                            }}>
                              {MICRO_LABELS[k] || k}: {typeof v === 'number' && v < 10 ? v.toFixed(1) : Math.round(v as number)}{MICRO_UNITS[k] || ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <button type="button" onClick={handleSavePhoto} style={{ ...saveBtn, width: '100%' }}>Log Meal</button>
                </div>
              )}
            </div>
          )}

          {/* ═══ SEARCH MODE ═══ */}
          {mode === 'search' && (
            <div>
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search foods..."
                style={{ ...inputStyle, marginBottom: 12 }}
              />

              {/* Selected summary */}
              {selectedItems.length > 0 && (
                <div style={{ ...cardStyle, marginBottom: 12, padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', letterSpacing: 1 }}>
                      {selectedItems.length} ITEM{selectedItems.length > 1 ? 'S' : ''} SELECTED
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#FFFFFF', fontWeight: 700 }}>
                      {selectedItems.reduce((s, f) => s + f.cal, 0)} cal
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <MacroChip label="P" value={`${selectedItems.reduce((s, f) => s + f.p, 0)}g`} color="#E5383B" />
                    <MacroChip label="C" value={`${selectedItems.reduce((s, f) => s + f.c, 0)}g`} color="#22C55E" />
                    <MacroChip label="F" value={`${selectedItems.reduce((s, f) => s + f.f, 0)}g`} color="#2563EB" />
                  </div>
                </div>
              )}

              {/* Food list */}
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {filteredFoods.map(food => {
                  const isSelected = selectedItems.some(f => f.name === food.name)
                  return (
                    <button key={food.name} type="button" onClick={() => toggleFood(food)} style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 12px', marginBottom: 4, borderRadius: 10, cursor: 'pointer',
                      background: isSelected ? 'rgba(34,197,94,0.06)' : 'transparent',
                      border: `1px solid ${isSelected ? 'rgba(34,197,94,0.2)' : '#1A1A1A'}`,
                      transition: 'all 0.15s',
                    }}>
                      {/* Check */}
                      <div style={{
                        width: 20, height: 20, borderRadius: 6, flexShrink: 0,
                        border: `1.5px solid ${isSelected ? '#22C55E' : '#333'}`,
                        background: isSelected ? '#22C55E' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.15s',
                      }}>
                        {isSelected && (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </div>

                      <div style={{ flex: 1, textAlign: 'left' }}>
                        <div style={{ fontSize: 13, fontWeight: 500, color: '#FFFFFF' }}>{food.name}</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>
                          P{food.p} · C{food.c} · F{food.f}
                          {food.micros?.fiber ? ` · Fiber ${food.micros.fiber}g` : ''}
                        </div>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: '#888', flexShrink: 0 }}>
                        {food.cal}
                      </span>
                    </button>
                  )
                })}
              </div>

              {selectedItems.length > 0 && (
                <button type="button" onClick={handleSaveSearch} style={{ ...saveBtn, width: '100%', marginTop: 12 }}>
                  Log {selectedItems.length} Item{selectedItems.length > 1 ? 's' : ''} ({selectedItems.reduce((s, f) => s + f.cal, 0)} cal)
                </button>
              )}
            </div>
          )}

          {/* ═══ MANUAL MODE ═══ */}
          {mode === 'manual' && (
            <div>
              <label style={labelStyle}>Food Name</label>
              <input type="text" value={manualName} onChange={e => setManualName(e.target.value)}
                placeholder="e.g. Chicken Breast" style={inputStyle} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={labelStyle}>Calories</label>
                  <input type="number" value={manualCal} onChange={e => setManualCal(e.target.value)}
                    placeholder="0" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Protein (g)</label>
                  <input type="number" value={manualP} onChange={e => setManualP(e.target.value)}
                    placeholder="0" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Carbs (g)</label>
                  <input type="number" value={manualC} onChange={e => setManualC(e.target.value)}
                    placeholder="0" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Fat (g)</label>
                  <input type="number" value={manualF} onChange={e => setManualF(e.target.value)}
                    placeholder="0" style={inputStyle} />
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={labelStyle}>Fiber (g)</label>
                  <input type="number" value={manualFiber} onChange={e => setManualFiber(e.target.value)}
                    placeholder="0" style={inputStyle} />
                </div>
              </div>

              <button type="button" onClick={handleSaveManual}
                disabled={!manualName.trim() || !manualCal}
                style={{
                  ...saveBtn, width: '100%', marginTop: 4,
                  opacity: manualName.trim() && manualCal ? 1 : 0.4,
                }}>
                Log Meal
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes sheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  )
}

/* ═══ Helpers ═══ */

const MICRO_LABELS: Record<string, string> = {
  potassium: 'K', calcium: 'Ca', iron: 'Fe',
  vitaminA: 'Vit A', vitaminC: 'Vit C', vitaminD: 'Vit D',
  omega3: 'Ω-3', sodium: 'Na', fiber: 'Fiber',
}
const MICRO_UNITS: Record<string, string> = {
  potassium: 'mg', calcium: 'mg', iron: 'mg',
  vitaminA: 'mcg', vitaminC: 'mg', vitaminD: 'mcg',
  omega3: 'g', sodium: 'mg', fiber: 'g',
}

function MacroChip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5 }}>{label}</div>
    </div>
  )
}

const optionBtn: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 14, padding: 16,
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
  cursor: 'pointer', width: '100%', transition: 'border-color 0.15s',
}

const iconWrap = (color: string): React.CSSProperties => ({
  width: 40, height: 40, borderRadius: 10, flexShrink: 0,
  background: `${color}10`, border: `1px solid ${color}20`,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
})

const ghostBtn: React.CSSProperties = {
  background: 'none', border: '1px solid #1A1A1A', borderRadius: 8,
  padding: '4px 12px', cursor: 'pointer', color: '#888',
  fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 0.5,
}

const saveBtn: React.CSSProperties = {
  padding: '13px 0', borderRadius: 12, border: 'none', cursor: 'pointer',
  background: '#22C55E', color: '#000',
  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, letterSpacing: 1.5,
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontFamily: 'var(--font-mono)', fontSize: 10,
  color: '#444', letterSpacing: 1.5, marginBottom: 6, fontWeight: 600,
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '11px 12px', marginBottom: 12,
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10,
  color: '#FFFFFF', fontFamily: 'var(--font-mono)', fontSize: 14, outline: 'none',
  boxSizing: 'border-box',
}

const cardStyle: React.CSSProperties = {
  background: '#0A0A0A', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16,
}

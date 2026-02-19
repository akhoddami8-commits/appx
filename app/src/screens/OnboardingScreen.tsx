import { useState } from 'react'
import { useAppDispatch } from '../store'
import { hydrateUI } from '../store/slices/uiSlice'
import { hydrateNutrition } from '../store/slices/nutritionSlice'
import { hydrateWearable, syncComplete } from '../store/slices/wearableSlice'
import { useAuth } from '../contexts/AuthContext'
import { saveProfile } from '../services/sync'
import { isSupabaseAvailable, supabase } from '../services/supabase'
import { isNativePlatform, requestHealthKitPermissions, syncHealthKitToSupabase } from '../services/healthkit'

const GOALS = [
  { id: 'lose_weight', label: 'Lose Weight', emoji: '🔥' },
  { id: 'build_muscle', label: 'Build Muscle', emoji: '💪' },
  { id: 'get_fit', label: 'Get Fit', emoji: '🏃' },
  { id: 'train_event', label: 'Train for Event', emoji: '🏆' },
  { id: 'general', label: 'General Health', emoji: '❤️' },
]

const WEARABLES = [
  { id: 'whoop', label: 'Whoop' },
  { id: 'garmin', label: 'Garmin' },
  { id: 'apple_watch', label: 'Apple Watch' },
  { id: 'oura', label: 'Oura Ring' },
  { id: 'fitbit', label: 'Fitbit' },
  { id: 'none', label: 'None / Manual' },
]

const MACRO_PRESETS: Record<string, { cal: number; p: number; c: number; f: number }> = {
  lose_weight: { cal: 1800, p: 160, c: 150, f: 60 },
  build_muscle: { cal: 2800, p: 180, c: 300, f: 80 },
  get_fit: { cal: 2400, p: 150, c: 250, f: 70 },
  train_event: { cal: 2600, p: 140, c: 300, f: 75 },
  general: { cal: 2200, p: 130, c: 230, f: 65 },
}

interface Props {
  onComplete: () => void
}

export default function OnboardingScreen({ onComplete }: Props) {
  const dispatch = useAppDispatch()
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [displayName, setDisplayName] = useState(user?.email?.split('@')[0] ?? '')
  const [goal, setGoal] = useState('')
  const [wearable, setWearable] = useState('')

  const macros = MACRO_PRESETS[goal] || MACRO_PRESETS.general

  const handleFinish = async () => {
    const profile = { id: user?.id ?? '', displayName, email: user?.email ?? '' }
    const settings = {
      units: 'imperial' as const,
      restTimerDuration: 90,
      notifications: { morningCheckIn: true, workoutReminders: true, recoveryAlerts: true, sleepReminders: true },
      aiTone: 'balanced' as const,
      onboardingComplete: true,
      primaryGoal: goal,
      wearableDevice: wearable,
    }

    dispatch(hydrateUI({ userProfile: profile, userSettings: settings as any }))

    const today = new Date().toISOString().split('T')[0]
    dispatch(hydrateNutrition({
      today: {
        date: today, caloriesEaten: 0, caloriesBurned: 0, caloriesTarget: macros.cal,
        protein: { current: 0, target: macros.p }, carbs: { current: 0, target: macros.c },
        fat: { current: 0, target: macros.f }, waterIntake: 0, waterTarget: 8,
        ringPercentage: 0, meals: [], supplements: [],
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
        goalTag: goal === 'lose_weight' ? 'cutting' : goal === 'build_muscle' ? 'bulking' : 'maintenance',
      },
    }))

    if (isSupabaseAvailable() && user) {
      saveProfile(user.id, profile, settings as any)
    }

    onComplete()
  }

  const canAdvance = step === 0 ? displayName.trim().length > 0
    : step === 1 ? goal !== ''
    : step === 2 ? wearable !== ''
    : true

  return (
    <div style={{
      minHeight: '100vh', background: '#000', display: 'flex', flexDirection: 'column',
      justifyContent: 'space-between', padding: '60px 24px 40px',
    }}>
      {/* Progress dots */}
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 40 }}>
        {[0, 1, 2, 3].map(i => (
          <div key={i} style={{
            width: i === step ? 24 : 8, height: 8, borderRadius: 4,
            background: i <= step ? '#FFF' : 'rgba(255,255,255,0.1)',
            transition: 'all 0.3s',
          }} />
        ))}
      </div>

      <div style={{ flex: 1 }}>
        {/* Step 0: Name */}
        {step === 0 && (
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#FFF', marginBottom: 8, letterSpacing: -0.5 }}>
              What should we call you?
            </div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.35)', marginBottom: 32 }}>
              This is how you'll appear in groups.
            </div>
            <input
              type="text" value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              autoFocus
              placeholder="Your name"
              style={{
                width: '100%', boxSizing: 'border-box', padding: '16px 20px', borderRadius: 14,
                background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                fontSize: 18, fontWeight: 500, color: '#FFF', outline: 'none',
              }}
            />
          </div>
        )}

        {/* Step 1: Goal */}
        {step === 1 && (
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#FFF', marginBottom: 8, letterSpacing: -0.5 }}>
              What's your primary goal?
            </div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.35)', marginBottom: 32 }}>
              This sets your default nutrition targets and AI coaching.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {GOALS.map(g => (
                <div key={g.id} onClick={() => setGoal(g.id)} style={{
                  display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
                  borderRadius: 14, cursor: 'pointer', transition: 'all 0.15s',
                  background: goal === g.id ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)',
                  border: goal === g.id ? '1px solid rgba(255,255,255,0.15)' : '1px solid rgba(255,255,255,0.04)',
                }}>
                  <span style={{ fontSize: 22 }}>{g.emoji}</span>
                  <span style={{ fontSize: 15, fontWeight: 500, color: goal === g.id ? '#FFF' : 'rgba(255,255,255,0.6)' }}>
                    {g.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Wearable */}
        {step === 2 && (
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#FFF', marginBottom: 8, letterSpacing: -0.5 }}>
              Do you use a wearable?
            </div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.35)', marginBottom: 32 }}>
              {isNativePlatform()
                ? 'Select your wearable to connect. Apple Health can sync automatically.'
                : 'This shows next to your name in group leaderboards.'}
            </div>

            {isNativePlatform() && (
              <div
                onClick={async () => {
                  setWearable('apple_watch')
                  const granted = await requestHealthKitPermissions()
                  if (granted && user) {
                    const metrics = await syncHealthKitToSupabase(user.id, supabase)
                    if (metrics.length > 0) {
                      dispatch(syncComplete(metrics))
                      dispatch(hydrateWearable({
                        devices: [{ id: 'apple-health', source: 'apple_watch', deviceName: 'Apple Watch', connectedAt: new Date().toISOString(), lastSyncAt: new Date().toISOString(), status: 'connected' }],
                      }))
                    }
                  }
                }}
                style={{
                  padding: '16px 20px', borderRadius: 14, cursor: 'pointer', marginBottom: 16,
                  background: wearable === 'apple_watch' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)',
                  border: wearable === 'apple_watch' ? '1px solid rgba(255,255,255,0.15)' : '1px solid rgba(255,255,255,0.06)',
                  display: 'flex', alignItems: 'center', gap: 14,
                }}
              >
                <span style={{ fontSize: 22 }}>⌚</span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#FFF' }}>Connect Apple Health</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>Sync heart rate, sleep, workouts, and more</div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {WEARABLES.map(w => (
                <div key={w.id} onClick={() => setWearable(w.id)} style={{
                  padding: '12px 20px', borderRadius: 12, cursor: 'pointer', transition: 'all 0.15s',
                  background: wearable === w.id ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)',
                  border: wearable === w.id ? '1px solid rgba(255,255,255,0.15)' : '1px solid rgba(255,255,255,0.04)',
                  fontSize: 14, fontWeight: 500,
                  color: wearable === w.id ? '#FFF' : 'rgba(255,255,255,0.5)',
                }}>{w.label}</div>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Nutrition preview */}
        {step === 3 && (
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#FFF', marginBottom: 8, letterSpacing: -0.5 }}>
              Your daily targets
            </div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.35)', marginBottom: 32 }}>
              Based on your goal. You can adjust these anytime in settings.
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
              {[
                { label: 'Calories', val: macros.cal, unit: 'cal' },
                { label: 'Protein', val: macros.p, unit: 'g' },
                { label: 'Carbs', val: macros.c, unit: 'g' },
                { label: 'Fat', val: macros.f, unit: 'g' },
              ].map(m => (
                <div key={m.label} style={{
                  flex: 1, textAlign: 'center', padding: '16px 4px',
                  background: 'rgba(255,255,255,0.02)', borderRadius: 14,
                  border: '1px solid rgba(255,255,255,0.04)',
                }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#FFF' }}>
                    {m.val}
                  </div>
                  <div style={{ fontSize: 9, textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', marginTop: 4 }}>
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.02)', borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.04)', padding: 16,
            }}>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>
                You're all set. App X will track your workouts, meals, recovery, and sleep
                to give you a daily Body Score. The AI coach adapts as you go.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom buttons */}
      <div style={{ display: 'flex', gap: 10, marginTop: 32 }}>
        {step > 0 && (
          <button type="button" onClick={() => setStep(s => s - 1)} style={{
            flex: 1, padding: 16, borderRadius: 14, border: 'none', cursor: 'pointer',
            background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.5)',
            fontSize: 15, fontWeight: 600,
          }}>Back</button>
        )}
        <button
          type="button"
          onClick={() => step < 3 ? setStep(s => s + 1) : handleFinish()}
          disabled={!canAdvance}
          style={{
            flex: 2, padding: 16, borderRadius: 14, border: 'none', cursor: canAdvance ? 'pointer' : 'default',
            background: canAdvance ? '#FFF' : 'rgba(255,255,255,0.06)',
            color: canAdvance ? '#000' : 'rgba(255,255,255,0.2)',
            fontSize: 15, fontWeight: 600, transition: 'all 0.2s',
          }}>
          {step < 3 ? 'Continue' : "Let's Go"}
        </button>
      </div>
    </div>
  )
}

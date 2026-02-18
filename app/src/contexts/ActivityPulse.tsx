import { createContext, useContext, useEffect, useState, useMemo, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAppSelector } from '../store'

/**
 * ActivityPulse — the app's "nervous system"
 * 
 * Derives an intensity level (0→1) from what the user is doing.
 * This drives CSS custom properties on <html> so every component
 * automatically picks up the energy level.
 * 
 * States:
 *   idle       (0.0) — browsing home, dashboard, sleep, settings
 *   browsing   (0.15) — looking at train screen, fuel, social
 *   preparing  (0.3) — workout preview, discipline landing, warmup
 *   active     (0.85) — mid-workout (strength, run, cycle, blank)
 *   peak       (1.0) — mid-set (TUT active, rest timer counting)
 *   cooldown   (0.4) — post-workout summary
 *   live       (0.5) — vitals screen (its own vibe)
 */

type ActivityState = 'idle' | 'browsing' | 'preparing' | 'active' | 'peak' | 'cooldown' | 'live'

interface ActivityPulseValue {
  state: ActivityState
  intensity: number         // 0–1
  isWorkoutActive: boolean  // true if there's an active workout in Redux
}

const ActivityPulseContext = createContext<ActivityPulseValue>({
  state: 'idle',
  intensity: 0,
  isWorkoutActive: false,
})

export function useActivityPulse() {
  return useContext(ActivityPulseContext)
}

// Map route to base state
function routeToState(pathname: string, hasActiveWorkout: boolean): ActivityState {
  // Active workout screens
  if (pathname === '/workout/active' || pathname === '/workout/run' ||
      pathname === '/workout/cycle' || pathname === '/workout/blank') {
    return 'active'
  }
  // Preparing
  if (pathname.startsWith('/workout/preview') || pathname.startsWith('/workout/warmup') ||
      pathname.startsWith('/train/')) {
    return 'preparing'
  }
  // Cooldown
  if (pathname.startsWith('/post-workout')) {
    return 'cooldown'
  }
  // Vitals has its own live vibe
  if (pathname.startsWith('/vitals')) {
    return 'live'
  }
  // Browsing (active engagement screens)
  if (pathname === '/train' || pathname === '/fuel' || pathname === '/profile') {
    return hasActiveWorkout ? 'preparing' : 'browsing'
  }
  // Everything else: idle
  return 'idle'
}

const stateIntensity: Record<ActivityState, number> = {
  idle: 0,
  browsing: 0.15,
  preparing: 0.3,
  active: 0.85,
  peak: 1.0,
  cooldown: 0.4,
  live: 0.5,
}

export function ActivityPulseProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const activeWorkout = useAppSelector(s => s.workout.activeWorkout)
  const restTimerActive = useAppSelector(s => s.workout.restTimerActive)

  const hasActiveWorkout = activeWorkout !== null

  const baseState = useMemo(
    () => routeToState(location.pathname, hasActiveWorkout),
    [location.pathname, hasActiveWorkout]
  )

  // During active workout, rest timer bumps to peak
  const state: ActivityState = baseState === 'active' && restTimerActive ? 'peak' : baseState

  // Smooth intensity transitions
  const targetIntensity = stateIntensity[state]
  const [intensity, setIntensity] = useState(targetIntensity)
  const rafRef = useRef<number>(0)
  const intensityRef = useRef(targetIntensity)

  useEffect(() => {
    // Already at target — skip animation entirely
    if (Math.abs(intensityRef.current - targetIntensity) < 0.01) {
      intensityRef.current = targetIntensity
      setIntensity(targetIntensity)
      return
    }

    let running = true
    const animate = () => {
      if (!running) return
      const diff = targetIntensity - intensityRef.current
      if (Math.abs(diff) < 0.01) {
        intensityRef.current = targetIntensity
        setIntensity(targetIntensity)
        return // Stop — don't schedule another frame
      }
      const speed = diff > 0 ? 0.08 : 0.04
      intensityRef.current += diff * speed
      setIntensity(intensityRef.current)
      rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      running = false
      cancelAnimationFrame(rafRef.current)
    }
  }, [targetIntensity])

  // Inject CSS custom properties on <html> element — only when intensity settles
  const lastAppliedIntensity = useRef(-1)
  useEffect(() => {
    // Skip if intensity hasn't meaningfully changed (avoids DOM thrashing during animation)
    if (Math.abs(intensity - lastAppliedIntensity.current) < 0.02 && intensity !== targetIntensity) return
    lastAppliedIntensity.current = intensity

    const root = document.documentElement
    root.style.setProperty('--pulse-intensity', intensity.toFixed(3))
    root.style.setProperty('--glow-opacity', (intensity * 0.35).toFixed(3))
    root.style.setProperty('--glow-spread', `${Math.round(intensity * 12)}px`)
    root.style.setProperty('--anim-speed', `${(1.5 - intensity * 0.8).toFixed(2)}s`)
    root.style.setProperty('--card-border-glow', `rgba(184, 92, 92, ${(intensity * 0.15).toFixed(3)})`)
    root.style.setProperty('--bg-energy', `rgba(184, 92, 92, ${(intensity * 0.02).toFixed(4)})`)
    const satBoost = 1 + intensity * 0.2
    root.style.setProperty('--color-boost', satBoost.toFixed(2))
    root.style.setProperty('--bg-primary', '#000000')

    return () => {
      root.style.removeProperty('--pulse-intensity')
      root.style.removeProperty('--glow-opacity')
      root.style.removeProperty('--glow-spread')
      root.style.removeProperty('--anim-speed')
      root.style.removeProperty('--card-border-glow')
      root.style.removeProperty('--bg-energy')
      root.style.removeProperty('--color-boost')
    }
  }, [intensity, targetIntensity])

  const value = useMemo(() => ({
    state,
    intensity,
    isWorkoutActive: hasActiveWorkout,
  }), [state, intensity, hasActiveWorkout])

  return (
    <ActivityPulseContext.Provider value={value}>
      {children}
    </ActivityPulseContext.Provider>
  )
}

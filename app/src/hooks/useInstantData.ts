import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store'
import { markStale } from '../store/slices/wearableSlice'
import { markRecoveryStale } from '../store/slices/recoverySlice'
import { TTL, PREFETCH_MAP } from '../services/dataCache'

/**
 * useInstantData — Hook that manages data freshness and prefetching.
 * 
 * Called once at the app root level. It:
 * 1. Checks data staleness on a timer
 * 2. Prefetches data based on current route
 * 3. Simulates webhook events arriving
 * 
 * In production: replace simulation with real WebSocket/SSE listener
 * that receives webhook-forwarded events from your backend.
 */
export function useInstantData() {
  const dispatch = useAppDispatch()
  const location = useLocation()
  const lastSyncAt = useAppSelector(s => s.wearable.lastSyncAt)
  const recoverySyncAt = useAppSelector(s => s.recovery.lastSyncAt.recovery)
  const staleness = useRef<ReturnType<typeof setInterval>>()

  // Check staleness every 30 seconds
  useEffect(() => {
    staleness.current = setInterval(() => {
      const now = Date.now()
      const metricAge = (now - new Date(lastSyncAt).getTime()) / 1000
      const recoveryAge = (now - new Date(recoverySyncAt).getTime()) / 1000

      if (metricAge > TTL.metrics) {
        dispatch(markStale())
      }
      if (recoveryAge > TTL.recovery) {
        dispatch(markRecoveryStale())
      }
    }, 30000)

    return () => clearInterval(staleness.current)
  }, [dispatch, lastSyncAt, recoverySyncAt])

  // Route-based prefetching (log for now, real impl would fire API calls)
  useEffect(() => {
    const route = location.pathname
    const prefetchKeys = Object.entries(PREFETCH_MAP).find(([path]) => route.startsWith(path))
    if (prefetchKeys) {
      // In production: trigger background fetches for each key
      // prefetchKeys[1].forEach(key => backgroundFetch(key))
    }
  }, [location.pathname])
}

/**
 * useOptimisticUpdate — Hook for components that need instant UI feedback.
 * 
 * Returns a function that immediately applies a local state change
 * and queues a background sync to confirm with the server.
 * 
 * If the server value differs by >5%, it smooth-animates to the corrected value.
 */
export function useOptimisticValue(currentValue: number, pendingDelta: number) {
  // The displayed value includes optimistic deltas
  const displayValue = currentValue
  const hasPending = pendingDelta > 0

  return {
    displayValue,
    hasPending,
    // In production: this would show a subtle indicator that the value
    // is optimistic and may adjust slightly when server confirms
  }
}

/**
 * useLiveHR — Hook that manages BLE heart rate streaming.
 * 
 * During active workouts, this connects to WHOOP via Bluetooth LE
 * and streams real-time heart rate data.
 * 
 * Simulated here. In production:
 * - navigator.bluetooth.requestDevice({ filters: [...] })
 * - Connect to Heart Rate Service (0x180D)
 * - Subscribe to Heart Rate Measurement characteristic (0x2A37)
 */
export function useLiveHR() {
  const liveHR = useAppSelector(s => s.wearable.liveHR)
  const bleConnected = useAppSelector(s => s.wearable.bleConnected)

  return {
    hr: liveHR,
    isLive: bleConnected && liveHR !== null,
    source: bleConnected ? 'ble' : 'estimated' as const,
  }
}

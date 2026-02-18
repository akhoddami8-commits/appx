/**
 * Data Cache Service — Webhook-Driven Instant Feedback Layer
 * 
 * Architecture:
 * 1. WHOOP webhooks fire → backend caches scored data instantly
 * 2. App opens → reads from cache (instant), then background-refreshes
 * 3. During workouts → optimistic local updates, reconcile with server after
 * 4. Stale data shown immediately with "last synced" indicator
 * 
 * This file defines the cache structure and simulates the patterns.
 * In production: replace mock fetches with real API calls to your backend
 * (which proxies WHOOP API and caches via webhooks).
 */

export type SyncStatus = 'fresh' | 'stale' | 'syncing' | 'error' | 'offline'

export interface CachedData<T> {
  data: T
  cachedAt: string       // ISO timestamp when data was cached
  source: 'webhook' | 'poll' | 'local' | 'optimistic'
  syncStatus: SyncStatus
  ttlSeconds: number     // how long before data is considered stale
}

export interface DataFreshness {
  recovery: SyncStatus
  sleep: SyncStatus
  workout: SyncStatus
  nutrition: SyncStatus
  wearable: SyncStatus
  lastFullSync: string
}

// How stale is the data?
export function getAgeString(cachedAt: string): string {
  const ms = Date.now() - new Date(cachedAt).getTime()
  const secs = Math.floor(ms / 1000)
  if (secs < 60) return 'Just now'
  const mins = Math.floor(secs / 60)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export function isStale(cachedAt: string, ttlSeconds: number): boolean {
  return Date.now() - new Date(cachedAt).getTime() > ttlSeconds * 1000
}

/**
 * TTL defaults by data type:
 * - Recovery/Sleep: 4 hours (scored once per morning, stays valid all day)
 * - Strain/Cycle: 5 minutes (updates frequently during activity)
 * - Workout: 30 seconds (needs to feel real-time during active workout)
 * - Nutrition: 1 hour (user-entered, doesn't change often)
 * - Wearable metrics: 2 minutes (HR, HRV etc.)
 */
export const TTL = {
  recovery: 4 * 60 * 60,
  sleep: 4 * 60 * 60,
  strain: 5 * 60,
  workout: 30,
  nutrition: 60 * 60,
  metrics: 2 * 60,
} as const

/**
 * Optimistic Update Pattern:
 * 
 * When user logs a set:
 * 1. Immediately update local state (strain += estimated, calories += estimated)
 * 2. Show the update in UI with no delay
 * 3. Background: send to server, get authoritative values back
 * 4. Reconcile: if server differs by >5%, smooth-animate to corrected value
 * 
 * This means: logging a set NEVER waits for a network call.
 * The UI responds in <16ms (next frame).
 */
export interface OptimisticUpdate {
  id: string
  field: string
  optimisticValue: number
  confirmedValue?: number
  status: 'pending' | 'confirmed' | 'corrected'
  createdAt: string
}

/**
 * Background Sync Queue:
 * Operations that need to be sent to server but shouldn't block UI.
 * Batched every 5 seconds during active workout, immediately on finish.
 */
export interface SyncQueueItem {
  id: string
  type: 'set_logged' | 'workout_finished' | 'checkin_completed' | 'preference_changed'
  payload: Record<string, unknown>
  status: 'queued' | 'sending' | 'sent' | 'failed'
  retries: number
  createdAt: string
}

/**
 * Prefetch Strategy:
 * When user navigates to certain screens, prefetch data they'll likely need next.
 * 
 * Home → prefetch: recovery, sleep, nutrition, timeline
 * Train → prefetch: templates, recent workouts, recovery
 * Workout Active → prefetch: nothing (all local during workout)
 * Post-Workout → prefetch: updated strain, recovery prediction
 * Sleep → prefetch: sleep history (7-day), HRV trend
 */
export const PREFETCH_MAP: Record<string, string[]> = {
  '/': ['recovery', 'sleep', 'nutrition', 'metrics', 'timeline'],
  '/train': ['recovery', 'templates', 'recentWorkouts'],
  '/sleep': ['sleepHistory', 'hrvTrend'],
  '/dashboard': ['metrics', 'strainHistory', 'sleepHistory', 'recoveryTrend'],
}

/**
 * Webhook Event Types (from WHOOP):
 * These fire to our backend, which caches and pushes to app via WebSocket/SSE.
 * 
 * sleep.updated → Cache sleep data, recalculate sleep score
 * sleep.scored → Final sleep score ready, cache recovery prediction
 * recovery.updated → Cache recovery score, update Perfect Day rings
 * workout.updated → Cache workout strain, update daily strain
 * cycle.updated → Cache daily cycle metrics
 */
export type WebhookEvent =
  | 'sleep.updated'
  | 'sleep.scored'
  | 'recovery.updated'
  | 'recovery.scored'
  | 'workout.updated'
  | 'cycle.updated'

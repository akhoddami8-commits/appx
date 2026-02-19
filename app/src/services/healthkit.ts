import type { NormalizedDataPoint } from '../types'

/**
 * Apple HealthKit integration via Capacitor.
 * Only works when running inside the native iOS shell.
 * Falls back gracefully to no-ops on web.
 */

let HealthKit: any = null

async function getPlugin() {
  if (HealthKit) return HealthKit
  try {
    const mod = await import('@perfood/capacitor-healthkit')
    HealthKit = mod.CapacitorHealthkit
    return HealthKit
  } catch {
    return null
  }
}

export function isNativePlatform(): boolean {
  try {
    return !!(window as any).Capacitor?.isNativePlatform?.()
  } catch {
    return false
  }
}

const READ_PERMISSIONS = [
  'HKQuantityTypeIdentifierHeartRate',
  'HKQuantityTypeIdentifierRestingHeartRate',
  'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
  'HKQuantityTypeIdentifierOxygenSaturation',
  'HKQuantityTypeIdentifierRespiratoryRate',
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
  'HKQuantityTypeIdentifierBasalEnergyBurned',
  'HKQuantityTypeIdentifierVO2Max',
  'HKCategoryTypeIdentifierSleepAnalysis',
  'HKQuantityTypeIdentifierBodyTemperature',
]

const WRITE_PERMISSIONS = [
  'HKQuantityTypeIdentifierActiveEnergyBurned',
]

export async function requestHealthKitPermissions(): Promise<boolean> {
  if (!isNativePlatform()) return false

  const plugin = await getPlugin()
  if (!plugin) return false

  try {
    await plugin.requestAuthorization({
      all: [],
      read: READ_PERMISSIONS,
      write: WRITE_PERMISSIONS,
    })
    return true
  } catch (err) {
    console.warn('[HealthKit] Authorization failed:', err)
    return false
  }
}

export async function readHealthKitData(): Promise<NormalizedDataPoint[]> {
  if (!isNativePlatform()) return []

  const plugin = await getPlugin()
  if (!plugin) return []

  const metrics: NormalizedDataPoint[] = []
  const now = new Date()
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)

  const queryOpts = {
    startDate: oneDayAgo.toISOString(),
    endDate: now.toISOString(),
    limit: 1,
  }

  try {
    // Heart Rate
    const hr = await plugin.queryHKitSampleType({
      ...queryOpts,
      sampleName: 'HKQuantityTypeIdentifierHeartRate',
    }).catch(() => ({ resultData: [] }))
    if (hr.resultData?.length > 0) {
      const latest = hr.resultData[hr.resultData.length - 1]
      metrics.push(makeMetric('apple_watch', 'heart_rate', latest.value * 60, 'bpm'))
    }

    // Resting Heart Rate
    const rhr = await plugin.queryHKitSampleType({
      ...queryOpts,
      sampleName: 'HKQuantityTypeIdentifierRestingHeartRate',
    }).catch(() => ({ resultData: [] }))
    if (rhr.resultData?.length > 0) {
      metrics.push(makeMetric('apple_watch', 'resting_heart_rate', rhr.resultData[0].value * 60, 'bpm'))
    }

    // HRV
    const hrv = await plugin.queryHKitSampleType({
      ...queryOpts,
      sampleName: 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
    }).catch(() => ({ resultData: [] }))
    if (hrv.resultData?.length > 0) {
      metrics.push(makeMetric('apple_watch', 'heart_rate_variability', Math.round(hrv.resultData[0].value * 1000), 'ms'))
    }

    // Blood Oxygen
    const spo2 = await plugin.queryHKitSampleType({
      ...queryOpts,
      sampleName: 'HKQuantityTypeIdentifierOxygenSaturation',
    }).catch(() => ({ resultData: [] }))
    if (spo2.resultData?.length > 0) {
      metrics.push(makeMetric('apple_watch', 'blood_oxygen', spo2.resultData[0].value * 100, '%'))
    }

    // Respiratory Rate
    const resp = await plugin.queryHKitSampleType({
      ...queryOpts,
      sampleName: 'HKQuantityTypeIdentifierRespiratoryRate',
    }).catch(() => ({ resultData: [] }))
    if (resp.resultData?.length > 0) {
      metrics.push(makeMetric('apple_watch', 'respiratory_rate', resp.resultData[0].value * 60, 'breaths/min'))
    }

    // Steps
    const steps = await plugin.queryHKitSampleType({
      startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString(),
      endDate: now.toISOString(),
      limit: 0,
      sampleName: 'HKQuantityTypeIdentifierStepCount',
    }).catch(() => ({ resultData: [] }))
    if (steps.resultData?.length > 0) {
      const total = steps.resultData.reduce((s: number, r: any) => s + r.value, 0)
      metrics.push(makeMetric('apple_watch', 'steps', Math.round(total), 'steps'))
    }

    // Active Calories
    const activeCal = await plugin.queryHKitSampleType({
      startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString(),
      endDate: now.toISOString(),
      limit: 0,
      sampleName: 'HKQuantityTypeIdentifierActiveEnergyBurned',
    }).catch(() => ({ resultData: [] }))
    if (activeCal.resultData?.length > 0) {
      const total = activeCal.resultData.reduce((s: number, r: any) => s + r.value, 0)
      metrics.push(makeMetric('apple_watch', 'calories_active', Math.round(total), 'kcal'))
    }

    // VO2 Max
    const vo2 = await plugin.queryHKitSampleType({
      ...queryOpts,
      sampleName: 'HKQuantityTypeIdentifierVO2Max',
    }).catch(() => ({ resultData: [] }))
    if (vo2.resultData?.length > 0) {
      metrics.push(makeMetric('apple_watch', 'readiness_score', vo2.resultData[0].value, 'ml/kg/min'))
    }
  } catch (err) {
    console.warn('[HealthKit] Query failed:', err)
  }

  return metrics
}

export async function syncHealthKitToSupabase(
  userId: string,
  supabase: any,
): Promise<NormalizedDataPoint[]> {
  const metrics = await readHealthKitData()
  if (metrics.length === 0 || !supabase) return metrics

  const today = new Date().toISOString().split('T')[0]

  try {
    await supabase.from('wearable_syncs').upsert({
      user_id: userId,
      provider: 'apple_watch',
      sync_type: 'healthkit',
      date: today,
      data: { metrics, synced_at: new Date().toISOString() },
    }, { onConflict: 'user_id,provider,sync_type,date' })
  } catch (err) {
    console.warn('[HealthKit] Supabase sync failed:', err)
  }

  return metrics
}

function makeMetric(
  source: 'apple_watch',
  metric: string,
  value: number,
  unit: string,
): NormalizedDataPoint {
  return {
    id: `${source}-${metric}-${Date.now()}`,
    source,
    metric: metric as any,
    value,
    unit,
    timestamp: new Date().toISOString(),
    confidence: 95,
  }
}

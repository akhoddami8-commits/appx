import { useAppSelector } from '../store'
import { getAgeString } from '../services/dataCache'

export default function SyncStatusBar() {
  const wearableSync = useAppSelector(s => s.wearable.syncStatus)
  const wearableLastSync = useAppSelector(s => s.wearable.lastSyncAt)
  const recSync = useAppSelector(s => s.recovery.syncStatus.recovery)
  const bleConnected = useAppSelector(s => s.wearable.bleConnected)

  const statuses = [wearableSync, recSync]
  const worstStatus = statuses.includes('error') ? 'error'
    : statuses.includes('offline') ? 'offline'
      : statuses.includes('syncing') ? 'syncing'
        : statuses.includes('stale') ? 'stale'
          : 'fresh'

  const colors: Record<string, string> = {
    fresh: '#22C55E',
    syncing: '#22C55E',
    stale: '#888888',
    error: '#E5383B',
    offline: '#444444',
  }

  const labels: Record<string, string> = {
    fresh: 'Synced',
    syncing: 'Syncing...',
    stale: `Synced ${getAgeString(wearableLastSync)}`,
    error: 'Sync failed — using cached',
    offline: 'Offline — using cached',
  }

  const color = colors[worstStatus]

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
      padding: '3px 0',
      opacity: worstStatus === 'fresh' ? 0 : 1,
      maxHeight: worstStatus === 'fresh' ? 0 : 20,
      overflow: 'hidden',
      transition: 'opacity 0.5s, max-height 0.5s',
    }}>
      <span style={{
        width: 4, height: 4, borderRadius: '50%', background: color,
        animation: worstStatus === 'syncing' ? 'syncPulse 1.5s ease-in-out infinite' : 'none',
      }} />
      <span style={{ fontSize: 10, color: '#444444', letterSpacing: 0.3 }}>
        {labels[worstStatus]}
      </span>
      {bleConnected && (
        <span style={{ fontSize: 10, color: '#22C55E', marginLeft: 4 }}>
          · BLE
        </span>
      )}
      <style>{`
        @keyframes syncPulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  )
}

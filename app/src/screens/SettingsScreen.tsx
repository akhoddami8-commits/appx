import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { updateDisplayName, updateUnits, updateRestTimer, updateAITone, toggleNotification } from '../store/slices/uiSlice'
import { hydrateWearable, syncComplete } from '../store/slices/wearableSlice'
import { useToast, ToastContainer } from '../components/Toast'
import { useAuth } from '../contexts/AuthContext'
import { connectWhoop, disconnectWhoop, syncWhoop, checkWearableConnection } from '../services/sync'
import { supabase } from '../services/supabase'
import { isNativePlatform, requestHealthKitPermissions, syncHealthKitToSupabase } from '../services/healthkit'

const allDevices = [
  { id: 'whoop', name: 'WHOOP 4.0', source: 'whoop', available: true },
  { id: 'oura', name: 'Oura Ring', source: 'oura', available: false },
  { id: 'apple', name: 'Apple Watch', source: 'apple_watch', available: true },
  { id: 'garmin', name: 'Garmin', source: 'garmin', available: false },
  { id: 'fitbit', name: 'Fitbit', source: 'fitbit', available: false },
]

export default function SettingsScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { signOut, isOffline, user } = useAuth()
  const profile = useAppSelector(s => s.ui.userProfile)
  const settings = useAppSelector(s => s.ui.userSettings)
  const devices = useAppSelector(s => s.wearable.devices)
  const nutrition = useAppSelector(s => s.nutrition.today)
  const [searchParams] = useSearchParams()
  const [connectingDevice, setConnectingDevice] = useState<string | null>(null)
  const [whoopConnected, setWhoopConnected] = useState(false)
  const [appleHealthConnected, setAppleHealthConnected] = useState(false)
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null)
  const isNative = isNativePlatform()

  const connectedIds = devices.map(d => d.source)
  const toast = useToast()

  // Check Whoop connection status on mount
  useEffect(() => {
    if (!user) return
    checkWearableConnection(user.id, 'whoop').then(connected => {
      setWhoopConnected(connected)
    })
  }, [user])

  // Handle OAuth callback params
  useEffect(() => {
    const whoopStatus = searchParams.get('whoop')
    const error = searchParams.get('error')
    if (whoopStatus === 'connected') {
      setWhoopConnected(true)
      toast.show('Whoop connected! Syncing data...', 'success')
      handleSyncWhoop()
    } else if (error) {
      toast.show(`Connection failed: ${error}`, 'error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const handleConnectWhoop = useCallback(async () => {
    if (!supabase) return
    setConnectingDevice('whoop')
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) { toast.show('Not logged in', 'error'); return }
      const url = await connectWhoop(token)
      if (url) {
        window.open(url, '_blank', 'width=600,height=700')
      } else {
        toast.show('Could not start Whoop connection', 'error')
      }
    } finally {
      setConnectingDevice(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDisconnectWhoop = useCallback(async () => {
    if (!supabase) return
    setConnectingDevice('whoop')
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) return
      const ok = await disconnectWhoop(token)
      if (ok) {
        setWhoopConnected(false)
        dispatch(hydrateWearable({ devices: [], metrics: [] }))
        toast.show('Whoop disconnected', 'success')
      }
    } finally {
      setConnectingDevice(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  const handleSyncWhoop = useCallback(async () => {
    if (!supabase) return
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) return
      const metrics = await syncWhoop(token)
      if (metrics && metrics.length > 0) {
        dispatch(syncComplete(metrics))
        dispatch(hydrateWearable({
          devices: [{ id: 'whoop-4', source: 'whoop', deviceName: 'WHOOP 4.0', connectedAt: new Date().toISOString(), lastSyncAt: new Date().toISOString(), status: 'connected' }],
        }))
        setLastSyncTime(new Date().toLocaleTimeString())
        toast.show(`Synced ${metrics.length} metrics from Whoop`, 'success')
      }
    } catch (err) {
      console.warn('Whoop sync failed:', err)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  const handleConnectAppleHealth = useCallback(async () => {
    setConnectingDevice('apple_watch')
    try {
      const granted = await requestHealthKitPermissions()
      if (granted) {
        setAppleHealthConnected(true)
        toast.show('Apple Health connected! Syncing...', 'success')
        const metrics = await syncHealthKitToSupabase(user?.id ?? '', supabase)
        if (metrics.length > 0) {
          dispatch(syncComplete(metrics))
          dispatch(hydrateWearable({
            devices: [
              ...devices,
              { id: 'apple-health', source: 'apple_watch', deviceName: 'Apple Watch', connectedAt: new Date().toISOString(), lastSyncAt: new Date().toISOString(), status: 'connected' },
            ],
          }))
          toast.show(`Synced ${metrics.length} metrics from Apple Health`, 'success')
        }
      } else {
        toast.show('HealthKit permissions denied', 'error')
      }
    } finally {
      setConnectingDevice(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, devices, dispatch])

  return (
    <div style={{ minHeight: '100vh', padding: 20, paddingBottom: 40, animation: 'pageSlideUp 0.3s ease-out' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <h1 style={{ fontFamily: 'var(--font-mono)', fontSize: 14, letterSpacing: 2 }}>SETTINGS</h1>
      </header>

      {/* Profile */}
      <Section title="Profile">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
          <div style={{
            width: 48, height: 48, borderRadius: '50%', background: '#22C55E',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: '#000000',
          }}>{profile.displayName.charAt(0)}</div>
          <div>
            <input type="text" value={profile.displayName} onChange={e => dispatch(updateDisplayName(e.target.value))} onBlur={() => toast.show('Name updated', 'success')} style={{ ...inputStyle, fontSize: 16, fontWeight: 600, padding: '6px 10px' }} />
            <div style={{ fontSize: 12, color: '#444444', marginTop: 2 }}>{profile.email}</div>
          </div>
        </div>
      </Section>

      {/* Wearable Connections */}
      <Section title="Wearable Connections">
        {allDevices.map(d => {
          const isConnected = d.source === 'whoop' ? whoopConnected : d.source === 'apple_watch' ? appleHealthConnected : connectedIds.includes(d.source as any)
          const isConnecting = connectingDevice === d.source
          return (
            <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #1A1A1A' }}>
              <div>
                <div style={{ fontWeight: 500 }}>{d.name}</div>
                {isConnected && (
                  <div style={{ fontSize: 10, color: '#22C55E', fontFamily: 'var(--font-mono)' }}>
                    Connected{lastSyncTime && d.source === 'whoop' ? ` · Last sync ${lastSyncTime}` : ''}
                  </div>
                )}
              </div>
              {isConnected ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {d.source === 'whoop' && (
                    <>
                      <button type="button" onClick={handleSyncWhoop} style={{ ...connectBtn, color: '#3B82F6', borderColor: 'rgba(59,130,246,0.3)' }}>Sync</button>
                      <button type="button" onClick={handleDisconnectWhoop} style={{ ...connectBtn, color: '#E5383B', borderColor: 'rgba(229,56,59,0.3)' }}>Disconnect</button>
                    </>
                  )}
                  {d.source !== 'whoop' && <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#22C55E' }} />}
                </div>
              ) : d.available ? (
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={() => {
                    if (d.source === 'whoop') handleConnectWhoop()
                    else if (d.source === 'apple_watch') {
                      if (isNative) handleConnectAppleHealth()
                      else toast.show('Apple Health requires the native iOS app', 'info')
                    }
                  }}
                  style={{ ...connectBtn, opacity: isConnecting ? 0.5 : 1 }}
                >
                  {isConnecting ? 'Connecting...' : '+ Connect'}
                </button>
              ) : (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', padding: '2px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: 4 }}>Coming Soon</span>
              )}
            </div>
          )
        })}
      </Section>

      {/* Training Preferences */}
      <Section title="Training">
        <Row label="Units">
          <select value={settings.units} onChange={e => dispatch(updateUnits(e.target.value as 'imperial' | 'metric'))} style={selectStyle}>
            <option value="imperial">Imperial (lbs)</option>
            <option value="metric">Metric (kg)</option>
          </select>
        </Row>
        <Row label="Rest Timer (sec)">
          <input type="number" value={settings.restTimerDuration} onChange={e => dispatch(updateRestTimer(Number(e.target.value) || 0))} style={{ ...inputStyle, width: 80, textAlign: 'center' }} />
        </Row>
      </Section>

      {/* Nutrition Preferences */}
      <Section title="Nutrition">
        <Row label="Daily Calories">
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#22C55E' }}>{nutrition.caloriesTarget.toLocaleString()}</span>
        </Row>
        <Row label="Protein Target">
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#22C55E' }}>{nutrition.protein.target}g</span>
        </Row>
        <Row label="Carbs Target">
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#22C55E' }}>{nutrition.carbs.target}g</span>
        </Row>
        <Row label="Fat Target">
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#2563EB' }}>{nutrition.fat.target}g</span>
        </Row>
        <Row label="Water Target">
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#2563EB' }}>{nutrition.waterTarget}L</span>
        </Row>
      </Section>

      {/* AI */}
      <Section title="AI">
        <Row label="Tone">
          <select value={settings.aiTone} onChange={e => dispatch(updateAITone(e.target.value as 'supportive' | 'brutally_honest' | 'balanced'))} style={selectStyle}>
            <option value="brutally_honest">Brutally Honest</option>
            <option value="balanced">Balanced</option>
            <option value="supportive">Supportive</option>
          </select>
        </Row>
      </Section>

      {/* Notifications */}
      <Section title="Notifications">
        {(Object.keys(settings.notifications) as Array<keyof typeof settings.notifications>).map(key => (
          <Row key={key} label={key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}>
            <button type="button" onClick={() => dispatch(toggleNotification(key))} style={{
              width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
              background: settings.notifications[key] ? '#22C55E' : '#1A1A1A',
              position: 'relative', transition: 'background 0.2s',
            }}>
              <span style={{
                position: 'absolute', top: 2, left: settings.notifications[key] ? 22 : 2,
                width: 20, height: 20, borderRadius: '50%', background: '#fff',
                transition: 'left 0.2s',
              }} />
            </button>
          </Row>
        ))}
      </Section>

      {/* About */}
      <Section title="About">
        <div style={{ fontSize: 13, color: '#444444', lineHeight: 1.6, fontFamily: 'var(--font-mono)' }}>
          <div>App X — v1.0.0</div>
          <div>Phase 1 — Web Prototype</div>
          <div style={{ marginTop: 8, fontSize: 11 }}>Build: 2026.02.10</div>
        </div>
      </Section>
      {/* Sign Out */}
      {!isOffline && (
        <div style={{ marginTop: 8, marginBottom: 40 }}>
          <button type="button" onClick={async () => { await signOut(); navigate('/') }} style={{
            width: '100%', padding: '14px 0', background: 'transparent',
            border: '1px solid rgba(229,56,59,0.3)', borderRadius: 10,
            color: '#E5383B', fontSize: 14, fontWeight: 500, cursor: 'pointer',
            transition: 'all 0.15s',
          }}>Sign Out</button>
        </div>
      )}
      <ToastContainer toast={toast} />
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 2, marginBottom: 10 }}>{title.toUpperCase()}</div>
      <div style={{ background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16 }}>{children}</div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #1A1A1A' }}>
      <span style={{ fontSize: 14 }}>{label}</span>
      {children}
    </div>
  )
}

const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 4 }
const inputStyle: React.CSSProperties = {
  background: '#000000', border: '1px solid #1A1A1A', borderRadius: 10,
  color: '#fff', padding: '8px 12px', fontSize: 14, fontFamily: 'var(--font-sans)',
}
const selectStyle: React.CSSProperties = {
  background: '#000000', border: '1px solid #1A1A1A', borderRadius: 10,
  color: '#fff', padding: '6px 10px', fontSize: 13, fontFamily: 'var(--font-mono)',
}
const connectBtn: React.CSSProperties = {
  padding: '4px 12px', background: 'transparent', color: '#22C55E',
  border: '1px solid rgba(34,197,94,0.3)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 11, cursor: 'pointer',
}

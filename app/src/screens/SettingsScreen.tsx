import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { updateDisplayName, updateUnits, updateRestTimer, updateAITone, toggleNotification } from '../store/slices/uiSlice'
import { hydrateWearable, syncComplete } from '../store/slices/wearableSlice'
import { hydrateRecovery, recoveryWebhookReceived } from '../store/slices/recoverySlice'
import { useToast, ToastContainer } from '../components/Toast'
import { useAuth } from '../contexts/AuthContext'
import { connectWhoop, disconnectWhoop, syncWhoop, checkWearableConnection, applyWhoopMetricsToRecovery } from '../services/sync'
import { supabase } from '../services/supabase'
import { isNativePlatform, requestHealthKitPermissions, syncHealthKitToSupabase } from '../services/healthkit'
import { connectGoogleCalendar, disconnectGoogleCalendar, fetchCalendarEvents, checkCalendarConnection } from '../services/calendar'
import { setCalendarConnected, setCalendarEvents, clearCalendar } from '../store/slices/calendarSlice'
let CapBrowser: any = null
let CapApp: any = null
try {
  import('@capacitor/browser').then(m => { CapBrowser = m.Browser }).catch(() => {})
  import('@capacitor/app').then(m => { CapApp = m.App }).catch(() => {})
} catch {}

async function openOAuthUrl(url: string, isNative: boolean) {
  if (isNative && CapBrowser) {
    try {
      await CapBrowser.open({ url, presentationStyle: 'popover' })
      return
    } catch {}
  }
  // Fallback: open in same window (works everywhere including WKWebView)
  window.location.href = url
}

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
  const [gcalConnected, setGcalConnected] = useState(false)
  const [connectingGcal, setConnectingGcal] = useState(false)
  const isNative = isNativePlatform()

  const connectedIds = devices.map(d => d.source)
  const toast = useToast()

  // Check connection statuses on mount + when app returns from OAuth
  const checkConnections = useCallback(() => {
    if (!user) return
    checkWearableConnection(user.id, 'whoop').then(connected => {
      setWhoopConnected(connected)
    })
    checkCalendarConnection(user.id).then(connected => {
      setGcalConnected(connected)
      dispatch(setCalendarConnected(connected))
    })
  }, [user, dispatch])

  useEffect(() => {
    checkConnections()
  }, [checkConnections])

  // Re-check when app regains focus (catches OAuth return without deep link)
  useEffect(() => {
    const onFocus = () => { setTimeout(checkConnections, 500) }
    const onVisChange = () => { if (document.visibilityState === 'visible') onFocus() }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisChange)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisChange)
    }
  }, [checkConnections])

  const handleOAuthResult = useCallback((query: string) => {
    const params = new URLSearchParams(query)
    const whoopStatus = params.get('whoop')
    const gcalStatus = params.get('google_calendar')
    const error = params.get('error')
    if (whoopStatus === 'connected') {
      setWhoopConnected(true)
      toast.show('Whoop connected! Syncing data...', 'success')
      handleSyncWhoop()
    } else if (gcalStatus === 'connected') {
      setGcalConnected(true)
      dispatch(setCalendarConnected(true))
      toast.show('Google Calendar connected!', 'success')
      handleFetchCalendarEvents()
    } else if (error) {
      toast.show(`Connection failed: ${error}`, 'error')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Handle OAuth callback from URL query params (web flow)
  useEffect(() => {
    const whoopStatus = searchParams.get('whoop')
    const gcalStatus = searchParams.get('google_calendar')
    const error = searchParams.get('error')
    if (whoopStatus || gcalStatus || error) {
      handleOAuthResult(searchParams.toString())
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  // Listen for deep link callback from native OAuth (appx://settings?whoop=connected)
  const deepLinkCleanup = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (!isNative || !CapApp) return
    const listener = CapApp.addListener('appUrlOpen', async (event: any) => {
      try { if (CapBrowser) await CapBrowser.close() } catch {}
      const urlStr = event.url
      const qIdx = urlStr.indexOf('?')
      if (qIdx !== -1) {
        handleOAuthResult(urlStr.slice(qIdx + 1))
      }
    })
    deepLinkCleanup.current = () => { listener.then((h: any) => h.remove()) }
    return () => { deepLinkCleanup.current?.() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNative])

  const handleConnectWhoop = useCallback(async () => {
    if (!supabase) return
    setConnectingDevice('whoop')
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) { toast.show('Not logged in', 'error'); return }
      const result = await connectWhoop(token, isNative)
      if (!result.url) { toast.show(`Whoop: ${result.error || 'Unknown error'}`, 'error'); return }
      await openOAuthUrl(result.url, isNative)
    } finally {
      setConnectingDevice(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNative])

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
      if (!token) {
        toast.show('Not logged in', 'error')
        return
      }
      const metrics = await syncWhoop(token)
      if (metrics && metrics.length > 0) {
        dispatch(syncComplete(metrics))
        dispatch(hydrateWearable({
          devices: [{ id: 'whoop-4', source: 'whoop', deviceName: 'WHOOP 4.0', connectedAt: new Date().toISOString(), lastSyncAt: new Date().toISOString(), status: 'connected' }],
        }))
        setLastSyncTime(new Date().toLocaleTimeString())
        toast.show(`Synced ${metrics.length} metrics from Whoop`, 'success')
        applyWhoopMetricsToRecovery(metrics, dispatch, recoveryWebhookReceived, hydrateRecovery)
      } else if (metrics && metrics.length === 0) {
        setLastSyncTime(new Date().toLocaleTimeString())
        toast.show('Sync complete. Whoop may take a few hours to score overnight.', 'success')
      } else {
        toast.show('Whoop sync failed – try again', 'error')
      }
    } catch (err) {
      toast.show('Whoop sync failed – try again', 'error')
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

  const handleConnectGoogleCalendar = useCallback(async () => {
    if (!supabase) return
    setConnectingGcal(true)
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) { toast.show('Not logged in', 'error'); return }
      const result = await connectGoogleCalendar(token, isNative)
      if (!result.url) { toast.show(`Calendar: ${result.error || 'Unknown error'}`, 'error'); return }
      await openOAuthUrl(result.url, isNative)
    } finally {
      setConnectingGcal(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNative])

  const handleDisconnectGoogleCalendar = useCallback(async () => {
    if (!supabase) return
    setConnectingGcal(true)
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) return
      const ok = await disconnectGoogleCalendar(token)
      if (ok) {
        setGcalConnected(false)
        dispatch(clearCalendar())
        toast.show('Google Calendar disconnected', 'success')
      }
    } finally {
      setConnectingGcal(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  const handleFetchCalendarEvents = useCallback(async () => {
    if (!supabase) return
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) return
      const events = await fetchCalendarEvents(token)
      dispatch(setCalendarEvents(events))
      if (events.length > 0) {
        toast.show(`Loaded ${events.length} events from Google Calendar`, 'success')
      }
    } catch (err) {
      console.warn('Calendar fetch failed:', err)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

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

      {/* Integrations */}
      <Section title="Integrations">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8, background: 'rgba(66,133,244,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
            }}>📅</div>
            <div>
              <div style={{ fontWeight: 500, fontSize: 14 }}>Google Calendar</div>
              {gcalConnected && (
                <div style={{ fontSize: 10, color: '#22C55E', fontFamily: 'var(--font-mono)' }}>Connected</div>
              )}
            </div>
          </div>
          {gcalConnected ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={handleFetchCalendarEvents} style={{ ...connectBtn, color: '#3B82F6', borderColor: 'rgba(59,130,246,0.3)' }}>Sync</button>
              <button type="button" onClick={handleDisconnectGoogleCalendar} style={{ ...connectBtn, color: '#E5383B', borderColor: 'rgba(229,56,59,0.3)' }}>Disconnect</button>
            </div>
          ) : (
            <button
              type="button"
              disabled={connectingGcal}
              onClick={handleConnectGoogleCalendar}
              style={{ ...connectBtn, opacity: connectingGcal ? 0.5 : 1 }}
            >
              {connectingGcal ? 'Connecting...' : '+ Connect'}
            </button>
          )}
        </div>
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

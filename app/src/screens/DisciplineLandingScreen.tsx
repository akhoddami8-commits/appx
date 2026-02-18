import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store'
import { startWorkoutFromTemplate, startEmptyWorkout } from '../store/slices/workoutSlice'
import { disciplineProfiles, recentDisciplineSessions } from '../data/mockData'
import type { DisciplinePreferences } from '../types'
import EnergyOverlay from '../components/EnergyOverlay'
import { useAISuggestion } from '../hooks/useAISuggestion'

// AI figures out what day it is based on recent workouts
function getAISuggestion(recentStrength: typeof recentDisciplineSessions) {
  // Mock: look at what was done recently and suggest next
  const last = recentStrength[0]
  const dayMap: Record<string, { day: number; next: string; templateId: string }> = {
    'Heavy Leg Day': { day: 3, next: 'Upper Push', templateId: 'tpl2' },
    'Upper Push': { day: 4, next: 'Upper Pull', templateId: 'tpl3' },
    'Upper Pull': { day: 5, next: 'Heavy Leg Day', templateId: 'tpl1' },
  }
  if (last) {
    const info = dayMap[last.name]
    if (info) {
      return {
        dayNumber: info.day + 1 > 5 ? 1 : info.day + 1,
        name: info.next,
        templateId: info.templateId,
        reason: `Last session was ${last.name} (${Math.floor((Date.now() - new Date(last.date).getTime()) / 86400000)}d ago). Next in rotation.`,
      }
    }
  }
  return { dayNumber: 3, name: 'Heavy Leg Day', templateId: 'tpl1', reason: 'Starting your push/pull/legs rotation.' }
}

export default function DisciplineLandingScreen() {
  const { discipline } = useParams<{ discipline: string }>()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const [showPrefs, setShowPrefs] = useState(false)

  const profile = disciplineProfiles.find(d => d.id === discipline)
  if (!profile) {
    navigate('/train')
    return null
  }

  const recentForDiscipline = recentDisciplineSessions.filter(s => s.discipline === discipline)
  const recoveryColor = recovery.overall >= 80 ? '#22C55E' : '#E5383B'
  const isStrength = discipline === 'strength'
  const isRunning = discipline === 'running'
  const isCycling = discipline === 'cycling'

  // AI suggestion for strength
  const aiSuggestion = isStrength ? getAISuggestion(recentForDiscipline) : null

  const aiSugg = useAISuggestion({
    screen: 'discipline-landing',
    context: `Discipline: ${discipline}, Recovery: ${recovery.overall}%, Last session: ${recentForDiscipline[0]?.name || 'none'}, ${recentForDiscipline[0] ? `${Math.floor((Date.now() - new Date(recentForDiscipline[0].date).getTime()) / 86400000)}d ago` : ''}`,
    fallback: aiSuggestion?.reason || 'Starting your training rotation.',
  })

  const handleStartSession = () => {
    if (isStrength && aiSuggestion) {
      dispatch(startWorkoutFromTemplate(aiSuggestion.templateId))
      navigate('/workout/warmup')
    } else if (isRunning) {
      navigate('/workout/run')
    } else if (isCycling) {
      navigate('/workout/cycle')
    } else {
      navigate('/workout/blank')
    }
  }

  const handleBlank = () => {
    if (isStrength) {
      dispatch(startEmptyWorkout())
      navigate('/workout/active')
    } else {
      navigate('/workout/blank')
    }
  }

  return (
    <div style={{ minHeight: '100vh', padding: 20, paddingBottom: 40, position: 'relative', animation: 'pageFadeIn 0.35s ease-out' }}>
      <EnergyOverlay />
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
        <button type="button" onClick={() => navigate('/train')} style={backBtn}>←</button>
        <span style={{ fontSize: 28 }}>{profile.icon}</span>
        <div>
          <h1 style={{ fontFamily: 'var(--font-mono)', fontSize: 18, letterSpacing: 1 }}>{profile.label.toUpperCase()}</h1>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>
            {profile.totalSessions} sessions · {profile.weeklyFrequency}x/week
          </div>
        </div>
      </header>

      {/* ─── 1. GOAL ─── */}
      <div style={{
        ...card, marginBottom: 16, borderLeft: `3px solid ${profile.color}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: profile.color, letterSpacing: 2, marginBottom: 4 }}>YOUR GOAL</div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{profile.goal}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: recoveryColor }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: recoveryColor }}>{recovery.overall}%</span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>RECOVERY</div>
        </div>
      </div>

      {/* ─── 2. PREFERENCES ─── */}
      <button type="button" onClick={() => setShowPrefs(!showPrefs)} style={{
        ...card, width: '100%', marginBottom: showPrefs ? 0 : 20, cursor: 'pointer', textAlign: 'left',
        borderBottom: showPrefs ? 'none' : undefined,
        borderBottomLeftRadius: showPrefs ? 0 : 14,
        borderBottomRightRadius: showPrefs ? 0 : 14,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>⚙️</span>
            <span style={{ fontWeight: 600 }}>Preferences</span>
          </div>
          <span style={{
            color: '#444444', transition: 'transform 0.2s',
            transform: showPrefs ? 'rotate(90deg)' : 'none',
          }}>→</span>
        </div>
      </button>
      {showPrefs && (
        <div style={{
          ...card, marginBottom: 20, padding: 16,
          borderTop: 'none', borderTopLeftRadius: 0, borderTopRightRadius: 0,
        }}>
          <PrefsPanel discipline={discipline!} prefs={profile.preferences} color={profile.color} />
        </div>
      )}

      {/* ─── 3. START A SESSION ─── */}
      {isStrength && aiSuggestion && (
        <>
          <SectionTitle>Today's Session</SectionTitle>
          <button type="button" onClick={handleStartSession} style={{
            ...card, width: '100%', marginBottom: 12, cursor: 'pointer', textAlign: 'left',
            border: `1px solid ${profile.color}33`, background: `${profile.color}06`,
            position: 'relative', overflow: 'hidden',
          }}>
            {/* Accent glow */}
            <div style={{
              position: 'absolute', top: 0, right: 0, width: 120, height: '100%',
              background: `linear-gradient(90deg, transparent, ${profile.color}08)`,
              pointerEvents: 'none',
            }} />
            <div style={{ position: 'relative' }}>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, color: profile.color,
                letterSpacing: 2, marginBottom: 6,
              }}>
                AI SUGGESTION
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4, color: '#FFFFFF' }}>
                Day {aiSuggestion.dayNumber} — {aiSuggestion.name}
              </div>
              <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.4, opacity: aiSugg.loading ? 0.5 : 1, transition: 'opacity 0.3s' }}>
                {aiSugg.text}
              </div>
              <div style={{
                display: 'flex', gap: 12, marginTop: 10,
                fontFamily: 'var(--font-mono)', fontSize: 11,
              }}>
                <span style={{ color: recoveryColor }}>Recovery {recovery.overall}%</span>
                <span style={{ color: '#444444' }}>·</span>
                <span style={{ color: '#888888' }}>~45 min</span>
                <span style={{ color: '#444444' }}>·</span>
                <span style={{ color: '#E5383B' }}>Est. Strain +6-8</span>
              </div>
            </div>
          </button>

          {/* AI note about adjustments */}
          <div style={{
            ...card, marginBottom: 20, padding: 12,
            background: 'rgba(255,255,255,0.01)',
          }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <span>💡</span>
              <div style={{ fontSize: 12, color: '#444444', lineHeight: 1.5 }}>
                {recovery.status === 'green'
                  ? 'Full intensity today. No adjustments needed.'
                  : recovery.status === 'yellow'
                    ? 'AI reduced volume ~15% based on recovery. Keeping intensity, fewer sets.'
                    : 'Significant deload — AI swapped heavy compounds for lighter accessory work.'
                }
              </div>
            </div>
          </div>
        </>
      )}

      {/* Non-strength: AI session */}
      {!isStrength && (
        <>
          <SectionTitle>Start a Session</SectionTitle>
          <button type="button" onClick={handleStartSession} style={{
            ...card, width: '100%', marginBottom: 12, cursor: 'pointer', textAlign: 'left',
            border: `1px solid ${profile.color}33`, background: `${profile.color}06`,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: profile.color, letterSpacing: 2, marginBottom: 4 }}>AI SESSION</div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {isRunning ? 'Tempo Run — 5K Prep' : isCycling ? 'Sweet Spot Intervals' : `${profile.label} Session`}
                </div>
              </div>
              <span style={{ fontSize: 24, color: profile.color }}>→</span>
            </div>
          </button>
        </>
      )}

      {/* Quick Start */}
      <button type="button" onClick={handleBlank} style={{
        ...card, width: '100%', marginBottom: 20, cursor: 'pointer', textAlign: 'left',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 500, color: '#888888' }}>Quick Start</div>
            <div style={{ fontSize: 11, color: '#444' }}>No plan — just track</div>
          </div>
          <span style={{ color: '#444' }}>→</span>
        </div>
      </button>

      {/* Recent sessions */}
      {recentForDiscipline.length > 0 && (
        <>
          <SectionTitle>Recent</SectionTitle>
          {recentForDiscipline.slice(0, 3).map(s => (
            <div key={s.id} style={{ ...card, padding: 12, marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{s.name}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>
                    {new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    {' · '}{s.duration}m
                  </div>
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#E5383B' }}>+{s.strain.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

function PrefsPanel({ discipline, prefs, color }: { discipline: string; prefs: DisciplinePreferences; color: string }) {
  return (
    <>
      {discipline === 'strength' && (
        <>
          <PrefRow label="Focus" value={prefs.focus || 'General'} color={color} />
          <PrefRow label="Time Limit" value={prefs.timeLimit ? `${prefs.timeLimit} min` : 'No limit'} color={color} />
          <PrefRow label="Warm-up" value={prefs.warmupDuration ? `${prefs.warmupDuration} min` : '5 min (AI)'} color={color} />
          <PrefRow label="Partner" value={prefs.partnerName || 'Solo'} color={color} />
        </>
      )}
      {discipline === 'running' && (
        <>
          <PrefRow label="Shoes" value={prefs.shoes || 'Not set'} color={color} />
          <PrefRow label="Terrain" value={prefs.terrain || 'Road'} color={color} />
          <PrefRow label="Time Limit" value={prefs.timeLimit ? `${prefs.timeLimit} min` : 'No limit'} color={color} />
        </>
      )}
      {discipline === 'cycling' && (
        <>
          <PrefRow label="Bike" value={prefs.bikeType || 'Road'} color={color} />
          <PrefRow label="FTP" value={prefs.ftpWatts ? `${prefs.ftpWatts}W` : 'Not set'} color={color} />
          <PrefRow label="Time Limit" value={prefs.timeLimit ? `${prefs.timeLimit} min` : 'No limit'} color={color} />
        </>
      )}
      {!['strength', 'running', 'cycling'].includes(discipline) && (
        <>
          <PrefRow label="Time Limit" value={prefs.timeLimit ? `${prefs.timeLimit} min` : 'No limit'} color={color} />
          <PrefRow label="Partner" value={prefs.partnerName || 'Solo'} color={color} />
        </>
      )}
    </>
  )
}

function PrefRow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1A1A1A' }}>
      <span style={{ fontSize: 13, color: '#888888' }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color }}>{value}</span>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 style={{
    fontSize: 10, fontWeight: 600, color: '#444', marginBottom: 10, marginTop: 8,
    fontFamily: 'var(--font-mono)', letterSpacing: 2,
  }}>{String(children).toUpperCase()}</h2>
}

const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 4 }
const card: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16,
}

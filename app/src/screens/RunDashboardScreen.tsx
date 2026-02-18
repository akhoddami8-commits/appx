import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAISuggestion } from '../hooks/useAISuggestion'

/* ─── Static Config (not mock data) ─── */
const PACE_ZONES = [
  { zone: 'Z1 Recovery', pace: '6:30+', color: '#333333' },
  { zone: 'Z2 Easy', pace: '5:30–6:30', color: '#22C55E' },
  { zone: 'Z3 Tempo', pace: '4:45–5:30', color: '#F59E0B' },
  { zone: 'Z4 Threshold', pace: '4:15–4:45', color: '#E5383B' },
  { zone: 'Z5 VO₂ Max', pace: '<4:15', color: '#E5383B' },
]

/* ─── Helpers ─── */
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DEFAULT_LABELS = ['EASY', 'REST', 'TEMPO', 'REST', 'EASY', 'LONG', 'REST']
const DEFAULT_KM = ['5', '—', '6', '—', '5', '14', '—']

function toMinutes(d?: number): number {
  if (!d) return 0
  return d > 300 ? Math.round(d / 60) : d
}

function estimateKm(duration?: number): number {
  const mins = toMinutes(duration)
  return mins > 0 ? Math.round((mins / 5.5) * 10) / 10 : 0
}

function relativeDay(dateStr: string): string {
  const d = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now.getTime() - d.getTime()) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return DAY_NAMES[d.getDay()]
  return `Last ${DAY_NAMES[d.getDay()]}`
}

function guessRunLabel(name: string): string {
  const l = name.toLowerCase()
  if (l.includes('tempo')) return 'TEMPO'
  if (l.includes('long')) return 'LONG'
  if (l.includes('interval') || l.includes('speed')) return 'SPEED'
  if (l.includes('easy') || l.includes('recovery')) return 'EASY'
  if (l.includes('hill')) return 'HILLS'
  return 'RUN'
}

function mondayOfThisWeek(): Date {
  const now = new Date()
  const dow = now.getDay()
  const mon = new Date(now)
  mon.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1))
  mon.setHours(0, 0, 0, 0)
  return mon
}

export default function RunDashboardScreen() {
  const navigate = useNavigate()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)

  const recColor = recovery.overall >= 70 ? '#22C55E' : recovery.overall >= 35 ? '#F59E0B' : '#E5383B'

  /* Running / cardio workouts */
  const runWorkouts = useMemo(
    () => recentWorkouts.filter(w => (w.type === 'cardio' || w.type === 'hiit') && w.status === 'completed'),
    [recentWorkouts],
  )

  /* Stats */
  const totalRuns = runWorkouts.length
  const weeklyAvg = useMemo(() => {
    if (runWorkouts.length < 2) return runWorkouts.length
    const ts = runWorkouts
      .map(w => new Date(w.completedAt || w.startedAt || '').getTime())
      .filter(t => !isNaN(t))
      .sort((a, b) => a - b)
    if (ts.length < 2) return runWorkouts.length
    const weeks = Math.max(1, (ts[ts.length - 1] - ts[0]) / 604_800_000)
    return Math.round(ts.length / weeks)
  }, [runWorkouts])
  const totalKm = useMemo(
    () => Math.round(runWorkouts.reduce((sum, w) => sum + estimateKm(w.duration), 0)),
    [runWorkouts],
  )

  /* Weekly plan (Mon=0 … Sun=6) */
  const weekPlan = useMemo(() => {
    const now = new Date()
    const dow = now.getDay()
    const todayIdx = dow === 0 ? 6 : dow - 1

    const week = mondayOfThisWeek()

    return DAY_LETTERS.map((letter, i) => {
      const dayDate = new Date(week)
      dayDate.setDate(week.getDate() + i)

      const workout = runWorkouts.find(w => {
        const d = new Date(w.completedAt || w.startedAt || '')
        return d.getDate() === dayDate.getDate()
          && d.getMonth() === dayDate.getMonth()
          && d.getFullYear() === dayDate.getFullYear()
      })

      const status: 'done' | 'current' | 'upcoming' =
        i < todayIdx ? 'done' : i === todayIdx ? 'current' : 'upcoming'

      if (workout) {
        const km = estimateKm(workout.duration)
        return { day: letter, label: guessRunLabel(workout.name), km: km > 0 ? km.toFixed(0) : '—', status }
      }

      if (i < todayIdx) return { day: letter, label: 'REST', km: '—', status: 'done' as const }
      return { day: letter, label: DEFAULT_LABELS[i], km: DEFAULT_KM[i], status }
    })
  }, [runWorkouts])

  /* Weekly mileage from actual data this week */
  const weeklyMileage = useMemo(() => {
    const week = mondayOfThisWeek()
    const thisWeekRuns = runWorkouts.filter(w => {
      const d = new Date(w.completedAt || w.startedAt || '')
      return d >= week
    })
    return Math.round(thisWeekRuns.reduce((sum, w) => sum + estimateKm(w.duration), 0) * 10) / 10
  }, [runWorkouts])

  const weeklyTarget = 35
  const mileagePct = Math.min(100, Math.round((weeklyMileage / weeklyTarget) * 100))
  const mileageStatus = mileagePct >= 40 ? 'On track' : mileagePct > 0 ? 'Behind' : 'Not started'
  const mileageColor = mileagePct >= 40 ? '#22C55E' : mileagePct > 0 ? '#F59E0B' : '#444'

  /* 3 most recent runs */
  const recent = useMemo(() => {
    const src = runWorkouts.length > 0
      ? runWorkouts
      : recentWorkouts.filter(w => w.status === 'completed')
    return src.slice(0, 3).map(w => {
      const mins = toMinutes(w.duration)
      const km = estimateKm(w.duration)
      const paceMin = km > 0 ? Math.floor(mins / km) : 0
      const paceSec = km > 0 ? Math.round(((mins / km) % 1) * 60) : 0
      const pace = km > 0 ? `${paceMin}:${String(paceSec).padStart(2, '0')}/km` : ''
      return {
        name: w.name,
        meta: `${relativeDay(w.completedAt || w.startedAt || '')} · ${mins}m${km > 0 ? ` · ${km.toFixed(1)} km` : ''}`,
        pace,
        strain: `+${w.strainAdded.toFixed(1)}`,
      }
    })
  }, [runWorkouts, recentWorkouts])

  /* Today's plan for AI suggestion */
  const todayPlan = weekPlan.find(d => d.status === 'current')
  const todayLabel = todayPlan?.label ?? 'EASY'
  const suggestedRun = todayLabel === 'REST'
    ? 'Easy Recovery Run'
    : `${todayLabel.charAt(0)}${todayLabel.slice(1).toLowerCase()} Run`
  const suggestedKm = (todayPlan?.km && todayPlan.km !== '—') ? todayPlan.km : '5'
  const suggestedZone = todayLabel === 'TEMPO'
    ? 'Zone 3 · Comfortably hard'
    : todayLabel === 'LONG'
      ? 'Zone 2 · Steady endurance pace'
      : todayLabel === 'SPEED'
        ? 'Zone 4-5 · Intervals'
        : 'Zone 1-2 · Keep it conversational'

  const aiSugg = useAISuggestion({
    screen: 'run-dashboard',
    context: `Recovery: ${recovery.overall}%. Weekly plan: ${weekPlan.map(d => `${d.day} ${d.label} ${d.km}`).join(', ')}. Recent: ${recent.map(r => r.name).join(', ')}.`,
    fallback: 'Tempo yesterday — keep today easy. Long run Saturday needs fresh legs.',
  })

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      <style>{`
        @keyframes pageSlideInRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes heroGlow {
          0%, 100% { box-shadow: 0 0 8px rgba(229,56,59,0.15), 0 0 20px rgba(229,56,59,0.05); border-color: rgba(229,56,59,0.35); }
          50% { box-shadow: 0 0 16px rgba(229,56,59,0.3), 0 0 40px rgba(229,56,59,0.1); border-color: rgba(229,56,59,0.55); }
        }
      `}</style>

      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000' }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>RUNNING</span>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', marginBottom: 14 }}>
          {totalRuns} runs · {weeklyAvg}x/week · {totalKm} km total
        </div>

        {/* Goal Card */}
        <div style={{ ...C, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderColor: 'rgba(229,56,59,0.2)' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>YOUR GOAL</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>Sub-50 min 10K</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>Current best: 52:18</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: recColor }}>{recovery.overall}%</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5 }}>RECOVERY</div>
          </div>
        </div>

        {/* Weekly Plan Pills */}
        <div style={{ display: 'flex', gap: 3, marginBottom: 16 }}>
          {weekPlan.map((d, i) => {
            const isDone = d.status === 'done'
            const isCurrent = d.status === 'current'
            return (
              <div key={i} style={{
                flex: 1, padding: '6px 0', borderRadius: 10, textAlign: 'center',
                background: isDone ? 'rgba(34,197,94,0.06)' : isCurrent ? 'rgba(229,56,59,0.08)' : '#0C0C0C',
                border: isDone ? '1px solid rgba(34,197,94,0.2)' : isCurrent ? '1px solid rgba(229,56,59,0.3)' : '1px solid #1A1A1A',
                animation: isCurrent ? 'heroGlow 2.5s ease-in-out infinite' : 'none',
              }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, color: isDone ? '#22C55E' : isCurrent ? '#E5383B' : '#333' }}>{d.day}</div>
                <div style={{ fontSize: 10, fontWeight: 600, color: isDone ? '#22C55E' : isCurrent ? '#E5383B' : '#333', letterSpacing: 0.3 }}>{d.label}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isDone ? '#22C55E' : isCurrent ? '#E5383B' : '#222', marginTop: 1 }}>{d.km}</div>
              </div>
            )
          })}
        </div>

        {/* Weekly Mileage */}
        <div style={{ ...C, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1 }}>WEEKLY MILEAGE</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: mileageColor }}>{mileageStatus}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: '#FFFFFF' }}>{weeklyMileage.toFixed(1)}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444' }}>/ {weeklyTarget} km</span>
          </div>
          <div style={{ height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${mileagePct}%`, background: '#22C55E', borderRadius: 4 }} />
          </div>
        </div>

        {/* AI Suggestion */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(229,56,59,0.06) 0%, #0C0C0C 100%)',
          border: '1px solid rgba(229,56,59,0.3)', borderRadius: 14, padding: 16, marginBottom: 16,
          animation: 'heroGlow 2.5s ease-in-out infinite',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>AI SUGGESTION</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#FFFFFF', marginBottom: 4 }}>{suggestedRun}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666', marginBottom: 10 }}>
            {suggestedKm} km · {suggestedZone}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, marginBottom: 10 }}>
            <span style={{ color: '#22C55E' }}>Recovery {recovery.overall}%</span>
            <span style={{ color: '#888' }}> · ~{Math.round(Number(suggestedKm) * 5.5)} min · </span>
            <span style={{ color: '#E5383B' }}>Est. +3.0</span>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 11, color: '#888', lineHeight: 1.5 }} className={aiSugg.loading ? 'skeleton-shimmer' : ''}>
            💡 {aiSugg.text}
          </div>
          <button type="button" onClick={() => navigate('/workout/run')} style={{
            width: '100%', padding: '10px 0', borderRadius: 10, border: 'none',
            background: '#E5383B', color: '#FFFFFF', fontFamily: 'var(--font-mono)',
            fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer',
          }}>START RUN</button>
        </div>

        {/* Pace Zones */}
        <div style={{ ...C, marginBottom: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 8 }}>PACE ZONES</div>
          {PACE_ZONES.map(z => (
            <div key={z.zone} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #111' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: z.color }} />
                <span style={{ fontSize: 11, color: '#888' }}>{z.zone}</span>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: z.color }}>{z.pace}</span>
            </div>
          ))}
        </div>

        {/* Recent Runs */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase' }}>RECENT RUNS</div>
        {recent.map((s, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i < recent.length - 1 ? '1px solid #111' : 'none' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#888' }}>{s.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{s.meta}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {s.pace && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: '#22C55E' }}>{s.pace}</div>}
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B' }}>{s.strain}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const C: React.CSSProperties = { background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16 }
const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4 }

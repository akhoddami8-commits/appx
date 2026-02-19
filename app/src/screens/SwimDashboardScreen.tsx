import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAISuggestion } from '../hooks/useAISuggestion'

/* ── Static reference (configuration, not mock) ── */

const STROKE_DIST = [
  { stroke: 'Freestyle', pct: 65, color: '#22C55E' },
  { stroke: 'Backstroke', pct: 15, color: '#8B5CF6' },
  { stroke: 'Breaststroke', pct: 12, color: '#F59E0B' },
  { stroke: 'Butterfly', pct: 5, color: '#E5383B' },
  { stroke: 'IM / Drill', pct: 3, color: '#888888' },
]

/* ── Helpers ── */

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const
const DEFAULT_LABELS = ['DRILL', 'REST', 'INT', 'TECH', 'REST', 'DIST', 'REST']
const DEFAULT_M = ['2000', '—', '2500', '1500', '—', '3000', '—']

function mondayOfThisWeek(): Date {
  const now = new Date()
  const day = now.getDay() // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day
  const mon = new Date(now)
  mon.setHours(0, 0, 0, 0)
  mon.setDate(mon.getDate() + diff)
  return mon
}

function toMinutes(dur: number): number {
  return dur > 300 ? Math.round(dur / 60) : dur
}

function estimateMeters(durationMinutes: number): number {
  return Math.round((durationMinutes / 60) * 2800)
}

function formatPace(durationMinutes: number, meters: number): string {
  if (meters <= 0) return '—'
  const totalSec = durationMinutes * 60
  const secPer100 = totalSec / (meters / 100)
  const m = Math.floor(secPer100 / 60)
  const s = Math.round(secPer100 % 60)
  return `${m}:${s.toString().padStart(2, '0')}/100m`
}

function relativeDay(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  date.setHours(0, 0, 0, 0)
  const diff = Math.round((now.getTime() - date.getTime()) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  if (diff < 7) return names[date.getDay()]
  return `Last ${names[date.getDay()]}`
}

function isSwim(w: { name: string; type: string }): boolean {
  return w.type === 'cardio' && /swim|pool|lap/i.test(w.name)
}

function formatDuration(mins: number): string {
  if (mins >= 60) {
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }
  return `${mins}m`
}

function formatMeters(m: number): string {
  return m >= 1000 ? m.toLocaleString() : `${m}`
}

/* ── Component ── */

export default function SwimDashboardScreen() {
  const navigate = useNavigate()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)

  /* ── Weekly plan (Mon–Sun) ── */
  const weekPlan = useMemo(() => {
    const monday = mondayOfThisWeek()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return DAY_LABELS.map((day, i) => {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      const dateStr = date.toISOString().slice(0, 10)

      const workout = recentWorkouts.find(w => {
        if (!isSwim(w)) return false
        const wDate = (w.completedAt || w.startedAt || '').slice(0, 10)
        return wDate === dateStr
      })

      const isToday = date.getTime() === today.getTime()
      const isPast = date < today

      if (workout) {
        const dur = toMinutes(workout.duration || 0)
        const meters = estimateMeters(dur)
        return { day, label: workout.name.slice(0, 5).toUpperCase(), m: `${meters}`, status: 'done' as const }
      }
      if (isToday) return { day, label: DEFAULT_LABELS[i], m: DEFAULT_M[i], status: 'current' as const }
      if (isPast) return { day, label: 'REST', m: '—', status: 'done' as const }
      return { day, label: DEFAULT_LABELS[i], m: DEFAULT_M[i], status: 'upcoming' as const }
    })
  }, [recentWorkouts])

  /* ── Recent swims ── */
  const recent = useMemo(() => {
    return recentWorkouts
      .filter(isSwim)
      .slice(0, 3)
      .map(w => {
        const dur = toMinutes(w.duration || 0)
        const meters = estimateMeters(dur)
        const pace = formatPace(dur, meters)
        const dayLabel = relativeDay(w.completedAt || w.startedAt || '')
        return {
          name: w.name,
          meta: `${dayLabel} · ${formatDuration(dur)} · ${formatMeters(meters)}m`,
          pace,
          strain: `+${w.strainAdded.toFixed(1)}`,
        }
      })
  }, [recentWorkouts])

  /* ── Stats line ── */
  const stats = useMemo(() => {
    const all = recentWorkouts.filter(isSwim)
    const totalSwims = all.length
    const totalMeters = all.reduce((s, w) => s + estimateMeters(toMinutes(w.duration || 0)), 0)
    const weeks = Math.max(1, Math.ceil(totalSwims / 3))
    const avg = Math.round(totalSwims / weeks)
    const totalKm = (totalMeters / 1000).toFixed(1)
    return { totalSwims, avgWeek: avg, totalKm }
  }, [recentWorkouts])

  /* ── Weekly volume (meters) ── */
  const weeklyMeters = useMemo(() => {
    const monday = mondayOfThisWeek()
    const sundayEnd = new Date(monday)
    sundayEnd.setDate(monday.getDate() + 7)
    return recentWorkouts
      .filter(w => {
        if (!isSwim(w)) return false
        const d = new Date(w.completedAt || w.startedAt || '')
        return d >= monday && d < sundayEnd
      })
      .reduce((s, w) => s + estimateMeters(toMinutes(w.duration || 0)), 0)
  }, [recentWorkouts])

  const RECOVERY = recovery.overall ?? 0
  const recColor = RECOVERY >= 70 ? '#22C55E' : RECOVERY >= 35 ? '#F59E0B' : '#E5383B'

  const weeklyTarget = 9000
  const weeklyPct = Math.min(100, Math.round((weeklyMeters / weeklyTarget) * 100))
  const weeklyStatus = weeklyPct >= 40 ? 'On track' : 'Behind'

  const aiSugg = useAISuggestion({
    screen: 'swim-dashboard',
    context: `Recovery: ${RECOVERY}%. Weekly plan: ${weekPlan.map(d => `${d.day} ${d.label} ${d.m}`).join(', ')}. Recent: ${recent.map(r => r.name).join(', ')}.`,
    fallback: 'Intervals yesterday — recover with technique drills. Sculling, catch-up, and fingertip drag.',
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
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>SWIMMING</span>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', marginBottom: 14 }}>{stats.totalSwims} swims · {stats.avgWeek}x/week · {stats.totalKm} km total</div>

        {/* Goal Card */}
        <div style={{ ...C, marginBottom: 12, borderColor: 'rgba(229,56,59,0.2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>YOUR GOAL</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>1:35/100m CSS · 1500m race</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>Current CSS: 1:42/100m</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: recColor }}>{RECOVERY}%</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5 }}>RECOVERY</div>
            </div>
          </div>
        </div>

        {/* Weekly Plan */}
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
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isDone ? '#22C55E' : isCurrent ? '#E5383B' : '#222', marginTop: 1 }}>{d.m}</div>
              </div>
            )
          })}
        </div>

        {/* Weekly Volume */}
        <div style={{ ...C, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1 }}>WEEKLY VOLUME</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E' }}>{weeklyStatus}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: '#FFFFFF' }}>{formatMeters(weeklyMeters)}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444' }}>/ {formatMeters(weeklyTarget)} m</span>
          </div>
          <div style={{ height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${weeklyPct}%`, background: '#22C55E', borderRadius: 4 }} />
          </div>
        </div>

        {/* Stroke Distribution */}
        <div style={{ ...C, marginBottom: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 8 }}>STROKE DISTRIBUTION</div>
          {/* Stacked bar */}
          <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
            {STROKE_DIST.map(s => (
              <div key={s.stroke} style={{ width: `${s.pct}%`, background: s.color }} />
            ))}
          </div>
          {STROKE_DIST.map(s => (
            <div key={s.stroke} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: s.color }} />
                <span style={{ fontSize: 11, color: '#888' }}>{s.stroke}</span>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: s.color }}>{s.pct}%</span>
            </div>
          ))}
        </div>

        {/* AI Suggestion */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(229,56,59,0.06) 0%, #0C0C0C 100%)',
          border: '1px solid rgba(229,56,59,0.3)', borderRadius: 14, padding: 16, marginBottom: 16,
          animation: 'heroGlow 2.5s ease-in-out infinite',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>AI SUGGESTION</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#FFFFFF', marginBottom: 4 }}>Technique Focus</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666', marginBottom: 10 }}>1,500m · Drills + Easy · Focus on catch</div>
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 11, color: '#888', lineHeight: 1.5 }} className={aiSugg.loading ? 'skeleton-shimmer' : ''}>
            💡 {aiSugg.text}
          </div>
          <button type="button" onClick={() => navigate('/workout/blank')} style={{
            width: '100%', padding: '10px 0', borderRadius: 10, border: 'none',
            background: '#E5383B', color: '#FFFFFF', fontFamily: 'var(--font-mono)',
            fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer',
          }}>START SWIM</button>
        </div>

        {/* Pool Stats */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {[
            { label: 'SWOLF', value: '42', color: '#22C55E' },
            { label: 'STROKE/LAP', value: '18', color: '#8B5CF6' },
            { label: 'CSS PACE', value: '1:42', color: '#F59E0B' },
          ].map(s => (
            <div key={s.label} style={{ ...C, flex: 1, textAlign: 'center', padding: 12 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Recent */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase' }}>RECENT SWIMS</div>
        {recent.map((s, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i < recent.length - 1 ? '1px solid #111' : 'none' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#888' }}>{s.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{s.meta}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: '#22C55E' }}>{s.pace}</div>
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

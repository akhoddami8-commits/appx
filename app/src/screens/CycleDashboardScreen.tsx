import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAISuggestion } from '../hooks/useAISuggestion'

/* ── Static reference (configuration, not mock) ── */

const POWER_ZONES = [
  { zone: 'Z1 Active Recovery', watts: '<130W', color: '#333333' },
  { zone: 'Z2 Endurance', watts: '130–175W', color: '#22C55E' },
  { zone: 'Z3 Tempo', watts: '175–210W', color: '#F59E0B' },
  { zone: 'Z4 Threshold', watts: '210–245W', color: '#E5383B' },
  { zone: 'Z5 VO₂ Max', watts: '245–280W', color: '#E5383B' },
  { zone: 'Z6 Anaerobic', watts: '>280W', color: '#8B5CF6' },
]

/* ── Helpers ── */

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const
const DEFAULT_LABELS = ['ENDUR', 'REST', 'INT', 'RECOV', 'REST', 'LONG', 'EASY']
const DEFAULT_KM = ['40', '—', '30', '20', '—', '80', '25']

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

function estimateKm(durationMinutes: number): number {
  return Math.round((durationMinutes / 60) * 25 * 10) / 10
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

function isCycling(w: { name: string; type: string }): boolean {
  return w.type === 'cardio' && /ride|cycl/i.test(w.name)
}

function formatDuration(mins: number): string {
  if (mins >= 60) {
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }
  return `${mins}m`
}

/* ── Component ── */

export default function CycleDashboardScreen() {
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
        if (!isCycling(w)) return false
        const wDate = (w.completedAt || w.startedAt || '').slice(0, 10)
        return wDate === dateStr
      })

      const isToday = date.getTime() === today.getTime()
      const isPast = date < today

      if (workout) {
        const dur = toMinutes(workout.duration || 0)
        const km = estimateKm(dur)
        return { day, label: workout.name.slice(0, 5).toUpperCase(), km: `${km}`, status: 'done' as const }
      }
      if (isToday) return { day, label: DEFAULT_LABELS[i], km: DEFAULT_KM[i], status: 'current' as const }
      if (isPast) return { day, label: 'REST', km: '—', status: 'done' as const }
      return { day, label: DEFAULT_LABELS[i], km: DEFAULT_KM[i], status: 'upcoming' as const }
    })
  }, [recentWorkouts])

  /* ── Recent rides ── */
  const recent = useMemo(() => {
    return recentWorkouts
      .filter(isCycling)
      .slice(0, 3)
      .map(w => {
        const dur = toMinutes(w.duration || 0)
        const km = estimateKm(dur)
        const power = w.heartRateAvg
          ? `${Math.round(w.heartRateAvg * 1.2)}W`
          : `${Math.round(w.strainAdded * 25)}W`
        const dayLabel = relativeDay(w.completedAt || w.startedAt || '')
        return {
          name: w.name,
          meta: `${dayLabel} · ${formatDuration(dur)} · ${km} km`,
          power,
          strain: `+${w.strainAdded.toFixed(1)}`,
        }
      })
  }, [recentWorkouts])

  /* ── Stats line ── */
  const stats = useMemo(() => {
    const all = recentWorkouts.filter(isCycling)
    const totalRides = all.length
    const totalKm = all.reduce((s, w) => s + estimateKm(toMinutes(w.duration || 0)), 0)
    const weeks = Math.max(1, Math.ceil(totalRides / 3))
    const avg = Math.round(totalRides / weeks)
    return { totalRides, avgWeek: avg, totalKm: Math.round(totalKm).toLocaleString() }
  }, [recentWorkouts])

  /* ── Weekly distance ── */
  const weeklyKm = useMemo(() => {
    const monday = mondayOfThisWeek()
    const sundayEnd = new Date(monday)
    sundayEnd.setDate(monday.getDate() + 7)
    return Math.round(
      recentWorkouts
        .filter(w => {
          if (!isCycling(w)) return false
          const d = new Date(w.completedAt || w.startedAt || '')
          return d >= monday && d < sundayEnd
        })
        .reduce((s, w) => s + estimateKm(toMinutes(w.duration || 0)), 0) * 10
    ) / 10
  }, [recentWorkouts])

  const RECOVERY = recovery.overall ?? 0
  const recColor = RECOVERY >= 70 ? '#22C55E' : RECOVERY >= 35 ? '#F59E0B' : '#E5383B'

  const weeklyTarget = 195
  const weeklyPct = Math.min(100, Math.round((weeklyKm / weeklyTarget) * 100))
  const weeklyStatus = weeklyPct >= 40 ? 'On track' : 'Behind'

  const aiSugg = useAISuggestion({
    screen: 'cycle-dashboard',
    context: `Recovery: ${RECOVERY}%. Weekly plan: ${weekPlan.map(d => `${d.day} ${d.label} ${d.km}`).join(', ')}. Recent: ${recent.map(r => r.name).join(', ')}.`,
    fallback: 'Intervals yesterday loaded your legs. Spin easy today — long ride Saturday.',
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
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>CYCLING</span>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', marginBottom: 14 }}>{stats.totalRides} rides · {stats.avgWeek}x/week · {stats.totalKm} km total</div>

        {/* Goal + FTP Card */}
        <div style={{ ...C, marginBottom: 12, borderColor: 'rgba(229,56,59,0.2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>YOUR GOAL</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>FTP 260W · Century Ride</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: recColor }}>{RECOVERY}%</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5 }}>RECOVERY</div>
            </div>
          </div>
          {/* FTP bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>FTP</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#F59E0B' }}>238W → 260W</span>
          </div>
          <div style={{ height: 4, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: '91%', background: '#F59E0B', borderRadius: 4 }} />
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
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isDone ? '#22C55E' : isCurrent ? '#E5383B' : '#222', marginTop: 1 }}>{d.km}</div>
              </div>
            )
          })}
        </div>

        {/* Weekly Distance */}
        <div style={{ ...C, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1 }}>WEEKLY DISTANCE</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E' }}>{weeklyStatus}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: '#FFFFFF' }}>{weeklyKm.toFixed(1)}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444' }}>/ {weeklyTarget} km</span>
          </div>
          <div style={{ height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${weeklyPct}%`, background: '#22C55E', borderRadius: 4 }} />
          </div>
        </div>

        {/* AI Suggestion */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(229,56,59,0.06) 0%, #0C0C0C 100%)',
          border: '1px solid rgba(229,56,59,0.3)', borderRadius: 14, padding: 16, marginBottom: 16,
          animation: 'heroGlow 2.5s ease-in-out infinite',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>AI SUGGESTION</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#FFFFFF', marginBottom: 4 }}>Recovery Spin</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666', marginBottom: 10 }}>20 km · Z1–Z2 · Keep power below 140W</div>
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 11, color: '#888', lineHeight: 1.5 }} className={aiSugg.loading ? 'skeleton-shimmer' : ''}>
            💡 {aiSugg.text}
          </div>
          <button type="button" onClick={() => navigate('/workout/cycle')} style={{
            width: '100%', padding: '10px 0', borderRadius: 10, border: 'none',
            background: '#E5383B', color: '#FFFFFF', fontFamily: 'var(--font-mono)',
            fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer',
          }}>START RIDE</button>
        </div>

        {/* Power Zones */}
        <div style={{ ...C, marginBottom: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 8 }}>POWER ZONES</div>
          {POWER_ZONES.map(z => (
            <div key={z.zone} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #111' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: z.color }} />
                <span style={{ fontSize: 11, color: '#888' }}>{z.zone}</span>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: z.color }}>{z.watts}</span>
            </div>
          ))}
        </div>

        {/* Recent */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase' }}>RECENT RIDES</div>
        {recent.map((s, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i < recent.length - 1 ? '1px solid #111' : 'none' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#888' }}>{s.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{s.meta}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: '#F59E0B' }}>{s.power}</div>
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

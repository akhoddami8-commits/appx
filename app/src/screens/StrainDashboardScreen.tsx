import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/* ─── Helpers ─── */
function getWeekDates(): Date[] {
  const now = new Date()
  const dow = now.getDay() // 0=Sun, 1=Mon … 6=Sat
  const mondayOffset = dow === 0 ? -6 : 1 - dow
  const monday = new Date(now)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(now.getDate() + mondayOffset)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/* ─── Accumulation chart (24h) ─── */
function generateAccumulationData(totalStrain: number) {
  const points: { hour: number; strain: number }[] = []
  let current = 0
  for (let h = 0; h <= 23; h++) {
    if (h >= 7 && h <= 8) current += totalStrain * 0.35
    else if (h >= 12 && h <= 13) current += totalStrain * 0.1
    else if (h >= 16 && h <= 17) current += totalStrain * 0.25
    else if (h > 8 && h < 22) current += totalStrain * 0.02
    points.push({ hour: h, strain: Math.min(current, totalStrain) })
  }
  return points
}

export default function StrainDashboardScreen() {
  const navigate = useNavigate()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const bodyScore = useAppSelector(s => s.recovery.bodyScore)
  const perfectDay = useAppSelector(s => s.recovery.perfectDay)
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)

  /* Current week dates (Mon–Sun) */
  const weekDates = useMemo(() => getWeekDates(), [])

  /* Today's index: 0=Mon … 6=Sun */
  const todayIndex = useMemo(() => {
    const dow = new Date().getDay()
    return dow === 0 ? 6 : dow - 1
  }, [])

  const [selectedDay, setSelectedDay] = useState(todayIndex)

  /* Build WEEKLY_STRAIN from real workouts */
  const weeklyStrain = useMemo(() => {
    return weekDates.map((date, i) => {
      const dayWorkouts = recentWorkouts.filter(w => {
        if (w.status !== 'completed' || !w.completedAt) return false
        return isSameDay(new Date(w.completedAt), date)
      })

      const strain = dayWorkouts.reduce((sum, w) => sum + w.strainAdded, 0)
      const duration = dayWorkouts.reduce((sum, w) => {
        const dur = w.duration ?? 0
        return sum + (dur > 300 ? Math.round(dur / 60) : dur)
      }, 0)

      // Target: rest day (Sun) gets 6; others derived from recovery %
      const isRestDay = i === 6
      const target = isRestDay ? 6 : Math.max(8, Math.round(recovery.overall / 10))

      const activities = dayWorkouts.map(w => ({
        name: w.name,
        strain: w.strainAdded,
        duration: w.duration ? (w.duration > 300 ? Math.round(w.duration / 60) : w.duration) : 0,
        type: w.type as string,
      }))

      return {
        day: DAY_LABELS[i],
        strain: Math.round(strain * 10) / 10,
        target,
        activities,
        totalDuration: duration,
      }
    })
  }, [weekDates, recentWorkouts, recovery.overall])

  /* Selected day data — for today, fall back to perfectDay strain if no workouts yet */
  const today = useMemo(() => {
    const dayData = weeklyStrain[selectedDay]
    if (selectedDay === todayIndex && dayData.strain === 0) {
      const pdStrain = Math.round((perfectDay.strain.current / 10) * 10) / 10
      return { ...dayData, strain: pdStrain }
    }
    return dayData
  }, [weeklyStrain, selectedDay, todayIndex, perfectDay.strain.current])

  const accData = useMemo(() => generateAccumulationData(today.strain), [today.strain])
  const maxStrain = 21

  /* Target zone logic */
  const targetPct = today.target / maxStrain * 100
  const strainPct = today.strain / maxStrain * 100
  const isInZone = today.strain >= today.target * 0.85 && today.strain <= today.target * 1.15
  const isOverTarget = today.strain > today.target * 1.15
  const zoneBadge = isOverTarget ? 'OVER TARGET' : isInZone ? 'IN ZONE' : 'BELOW TARGET'
  const zoneBadgeColor = isOverTarget ? '#E5383B' : isInZone ? '#22C55E' : '#888888'

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <style>{`@keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10,
        background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={{
          background: 'none', border: 'none', color: '#888888', fontSize: 14,
          cursor: 'pointer', padding: '4px 0',
        }}>← Back</button>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, color: '#444444' }}>
          STRAIN
        </div>
        <div style={{ width: 40 }} />
      </div>

      <div style={{ padding: '0 20px' }}>
        {/* Big strain number */}
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 80, fontWeight: 700,
            color: '#FFFFFF', lineHeight: 1, letterSpacing: -4,
          }}>
            {today.strain.toFixed(1)}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333',
            letterSpacing: 2, marginTop: 6,
          }}>
            DAY STRAIN
          </div>

          {/* Zone badge */}
          <div style={{
            display: 'inline-block', marginTop: 12,
            padding: '4px 12px', borderRadius: 14,
            background: `${zoneBadgeColor}15`,
            border: `1px solid ${zoneBadgeColor}30`,
          }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
              color: zoneBadgeColor, letterSpacing: 1.5,
            }}>
              {zoneBadge}
            </span>
          </div>
        </div>

        {/* Target bar visualization */}
        <div style={{ marginTop: 24, marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: '#444444' }}>Target: {today.target.toFixed(1)}</span>
            <span style={{ fontSize: 11, color: '#444444' }}>Max: {maxStrain}</span>
          </div>
          <div style={{
            height: 8, background: '#111111', borderRadius: 4,
            position: 'relative', overflow: 'hidden',
          }}>
            {/* Target zone marker */}
            <div style={{
              position: 'absolute', top: 0, bottom: 0,
              left: `${targetPct * 0.85}%`, width: `${targetPct * 0.3}%`,
              background: 'rgba(255,255,255,0.05)', borderRadius: 4,
            }} />
            {/* Strain fill */}
            <div style={{
              height: '100%', width: `${Math.min(100, strainPct)}%`,
              background: isOverTarget
                ? 'linear-gradient(90deg, #E5383B 0%, #E5383B 100%)'
                : isInZone
                  ? 'linear-gradient(90deg, #FFFFFF 0%, #22C55E 100%)'
                  : 'linear-gradient(90deg, #333333 0%, #FFFFFF 100%)',
              borderRadius: 4,
              transition: 'width 0.5s ease',
            }} />
            {/* Target marker line */}
            <div style={{
              position: 'absolute', top: -2, bottom: -2,
              left: `${targetPct}%`, width: 2,
              background: '#FFFFFF', borderRadius: 1,
            }} />
          </div>
        </div>

        {/* Strain accumulation chart */}
        <div style={{
          background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
          padding: 20, marginBottom: 16,
        }}>
          <div style={{ fontSize: 12, color: '#444444', letterSpacing: 1, marginBottom: 16 }}>
            ACCUMULATION
          </div>
          <svg viewBox="0 0 300 120" style={{ width: '100%', height: 120 }}>
            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map(t => (
              <line key={t} x1={0} y1={110 - t * 100} x2={300} y2={110 - t * 100}
                stroke="#111111" strokeWidth={0.5} />
            ))}
            {/* Target line */}
            <line x1={0} y1={110 - (today.target / maxStrain) * 100} x2={300} y2={110 - (today.target / maxStrain) * 100}
              stroke="#FFFFFF" strokeWidth={0.5} strokeDasharray="4 4" opacity={0.3} />
            {/* Area fill */}
            <path d={
              `M0,110 ` +
              accData.map((p, i) => `L${(i / 23) * 300},${110 - (p.strain / maxStrain) * 100}`).join(' ') +
              ` L300,110 Z`
            } fill="rgba(229,56,59,0.08)" />
            {/* Line */}
            <path d={
              accData.map((p, i) =>
                `${i === 0 ? 'M' : 'L'}${(i / 23) * 300},${110 - (p.strain / maxStrain) * 100}`
              ).join(' ')
            } fill="none" stroke="#E5383B" strokeWidth={1.5} />
          </svg>
          {/* Hour labels */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
            {['6am', '12pm', '6pm', '12am'].map(l => (
              <span key={l} style={{ fontSize: 10, color: '#333333', fontFamily: 'var(--font-mono)' }}>{l}</span>
            ))}
          </div>
        </div>

        {/* Activity cards */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#444444', letterSpacing: 1, marginBottom: 12 }}>
            ACTIVITIES
          </div>
          {today.activities.length === 0 && (
            <div style={{ textAlign: 'center', padding: 32, color: '#333333', fontSize: 13 }}>
              No activities recorded
            </div>
          )}
          {today.activities.map((act, i) => (
            <div key={i} style={{
              background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
              padding: '16px 18px', marginBottom: 8,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF', marginBottom: 4 }}>
                  {act.name}
                </div>
                <div style={{ fontSize: 12, color: '#444444' }}>
                  {act.duration} min · {act.type}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700,
                  color: '#E5383B',
                }}>
                  {act.strain.toFixed(1)}
                </div>
                <div style={{ fontSize: 10, color: '#444444' }}>strain</div>
              </div>
            </div>
          ))}
        </div>

        {/* Body Score impact */}
        <div style={{
          background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
          padding: 20, marginBottom: 16,
        }}>
          <div style={{ fontSize: 12, color: '#444444', letterSpacing: 1, marginBottom: 14 }}>
            BODY SCORE IMPACT
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 36, fontWeight: 700,
              color: '#FFFFFF',
            }}>
              {bodyScore}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: '#888888', marginBottom: 4 }}>
                Current Body Score
              </div>
              <div style={{ fontSize: 12, color: '#444444' }}>
                Strain contributed -{Math.round(today.strain * 0.8)} to today's score.
                Recovery is at {recovery.overall}%.
              </div>
            </div>
          </div>
        </div>

        {/* Weekly strain history */}
        <div style={{
          background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
          padding: 20,
        }}>
          <div style={{ fontSize: 12, color: '#444444', letterSpacing: 1, marginBottom: 16 }}>
            WEEKLY HISTORY
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 100 }}>
            {weeklyStrain.map((d, i) => {
              const h = Math.max(4, (d.strain / maxStrain) * 90)
              const isSelected = i === selectedDay
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDay(i)}
                  style={{
                    flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                    gap: 6, background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                  }}
                >
                  <div style={{
                    width: '100%', height: h, borderRadius: 4,
                    background: isSelected ? '#E5383B' : d.strain >= d.target ? '#FFFFFF' : '#1A1A1A',
                    transition: 'all 0.2s',
                  }} />
                  <span style={{
                    fontSize: 10, fontFamily: 'var(--font-mono)',
                    color: isSelected ? '#FFFFFF' : '#444444',
                    letterSpacing: 0.5,
                  }}>
                    {d.day}
                  </span>
                </button>
              )
            })}
          </div>
          {/* Target line */}
          <div style={{
            position: 'relative', marginTop: -100, marginBottom: 100 - 6,
            height: 0, pointerEvents: 'none',
          }}>
            <div style={{
              position: 'absolute', left: 0, right: 0,
              top: `${100 - (weeklyStrain[selectedDay].target / maxStrain) * 90}px`,
              height: 1, borderTop: '1px dashed #FFFFFF30',
            }} />
          </div>
        </div>
      </div>
    </div>
  )
}

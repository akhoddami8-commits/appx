import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

function scoreColor(v: number) {
  if (v >= 70) return '#22C55E'
  if (v >= 35) return '#F59E0B'
  return '#E5383B'
}

function statusColor(s: string) {
  if (s === 'on_track' || s === 'ahead') return '#22C55E'
  if (s === 'behind') return '#F59E0B'
  return '#E5383B'
}

export default function MissionCard() {
  const navigate = useNavigate()
  const mission = useAppSelector(s => s.mission.active)

  /* ── No active mission — empty state ── */
  if (!mission) {
    return (
      <div
        onClick={() => navigate('/mission/new')}
        style={{
          background: '#0C0C0C', border: '1px dashed #1A1A1A', borderRadius: 16,
          padding: '28px 20px', textAlign: 'center', cursor: 'pointer',
          marginBottom: 16, transition: 'border-color 0.2s',
        }}
      >
        <div style={{ fontSize: 28, color: '#333333', marginBottom: 10 }}>◎</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#888888', marginBottom: 6 }}>
          Set a Mission
        </div>
        <div style={{ fontSize: 11, color: '#444444', lineHeight: 1.5, maxWidth: 260, margin: '0 auto 16px' }}>
          Tell us what you're working toward. AI builds the plan. Your data tracks it.
        </div>
        <span style={{
          display: 'inline-block', background: '#FFFFFF', color: '#000000',
          fontSize: 12, fontWeight: 600, padding: '10px 24px', borderRadius: 10,
        }}>
          Get Started
        </span>
      </div>
    )
  }

  /* ── Active mission card ── */
  const pColor = scoreColor(mission.progress)
  const weeksLeft = mission.totalWeeks - mission.currentWeek

  return (
    <div
      onClick={() => navigate('/mission')}
      style={{
        background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 16,
        padding: 18, marginBottom: 16, cursor: 'pointer',
        transition: 'border-color 0.2s',
      }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
            textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 4,
          }}>MISSION</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#FFFFFF' }}>
            {mission.name}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700,
            color: pColor, lineHeight: 1,
          }}>{mission.progress}%</div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginTop: 2,
          }}>{weeksLeft}w left</div>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 4, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden', marginBottom: 12 }}>
        <div style={{
          height: '100%', width: `${Math.min(100, mission.progress)}%`,
          background: pColor, borderRadius: 4, transition: 'width 0.5s',
        }} />
      </div>

      {/* Sub-goal pills */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {mission.subGoals.map(sg => {
          const c = statusColor(sg.status)
          return (
            <div key={sg.id} style={{
              background: '#000000', border: '1px solid #1A1A1A', borderRadius: 8,
              padding: '5px 9px', display: 'flex', alignItems: 'center', gap: 5,
            }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: c, flexShrink: 0 }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: c }}>
                {sg.pillLabel}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

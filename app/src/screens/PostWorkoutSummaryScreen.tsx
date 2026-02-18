import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

export default function PostWorkoutSummaryScreen() {
  const navigate = useNavigate()
  const workout = useAppSelector(s => s.workout.lastCompletedWorkout)
  const mission = useAppSelector(s => s.mission.active)

  /* ── Empty state ── */
  if (!workout) {
    return (
      <div style={{ minHeight: '100vh', background: '#000000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 48, color: '#333333', marginBottom: 16 }}>—</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginBottom: 8 }}>No recent workout</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444444', marginBottom: 32, textAlign: 'center', lineHeight: 1.6 }}>
          Complete a workout to see your summary here.
        </div>
        <button type="button" onClick={() => navigate('/')} style={{
          padding: '14px 48px', borderRadius: 12, border: 'none',
          background: '#FFFFFF', color: '#000000', fontSize: 14, fontWeight: 700, cursor: 'pointer',
        }}>Back to Home</button>
      </div>
    )
  }

  /* ── Derived values from real workout data ── */
  const durationSec = workout.duration ?? 0
  const duration = `${Math.floor(durationSec / 60)}:${String(durationSec % 60).padStart(2, '0')}`
  const strain = workout.strainAdded.toFixed(1)
  const calories = workout.caloriesBurned
  const maxHr = workout.heartRatePeak
  const avgHr = workout.heartRateAvg
  const prs = workout.prAchieved
  const name = workout.name

  const strainNum = workout.strainAdded
  const targetStrain = 14.0
  const strainPct = Math.min(100, (strainNum / targetStrain) * 100)
  const inZone = strainNum >= 12 && strainNum <= 16

  /* ── HR zone data: check if exercises have per-set HR data ── */
  const hasHrData = maxHr != null || avgHr != null
  const setHrValues = workout.exercises.flatMap(e => e.sets.filter(s => s.completed && s.heartRateAvg).map(s => s.heartRateAvg!))
  const hasSetHrData = setHrValues.length > 0

  /* ── Workout date from completedAt ── */
  const workoutDate = workout.completedAt
    ? new Date(workout.completedAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    : new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

  /* ── Mission tag ── */
  const missionTag = (() => {
    if (!mission) return null
    const strengthGoal = mission.subGoals.find(g => g.category === 'strength')
    const strengthLabel = strengthGoal ? strengthGoal.pillLabel : ''
    return `Counted toward ${mission.name}${strengthLabel ? ` · ${strengthLabel}` : ''}`
  })()

  /* ── Strain impact description ── */
  const totalDayStrain = strainNum + (targetStrain * 0.4)
  const strainMessage = inZone
    ? 'Target hit. Rest and recover tonight.'
    : strainNum < 12
      ? 'Below target. Consider adding volume next session.'
      : 'Above target. Extra recovery may be needed.'

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <style>{`@keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } } @keyframes prPulse { 0%, 100% { box-shadow: 0 0 6px rgba(34,197,94,0.1); } 50% { box-shadow: 0 0 18px rgba(34,197,94,0.25); } }`}</style>

      <div style={{ padding: '32px 20px', textAlign: 'center' }}>
        {/* Label */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>WORKOUT COMPLETE</div>
        <div style={{ fontSize: 24, fontWeight: 700, color: '#FFFFFF', marginBottom: 2 }}>{name}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333', marginBottom: 20 }}>
          {workoutDate} · {workout.type.charAt(0).toUpperCase() + workout.type.slice(1)}
        </div>

        {/* Hero strain number */}
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 72, fontWeight: 700, color: '#E5383B', lineHeight: 1, marginBottom: 4,
        }}>+{strain}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', letterSpacing: 1.5, marginBottom: 24 }}>STRAIN ADDED</div>

        {/* Summary stats */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 24 }}>
          {[
            { label: 'Duration', value: duration, color: '#FFFFFF' },
            { label: 'Calories', value: `${calories}`, color: '#22C55E' },
            ...(maxHr != null ? [{ label: 'Max HR', value: `${maxHr}`, color: '#E5383B' }] : []),
            ...(avgHr != null && maxHr == null ? [{ label: 'Avg HR', value: `${avgHr}`, color: '#E5383B' }] : []),
          ].map(s => (
            <div key={s.label}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 0.5 }}>{s.label.toUpperCase()}</div>
            </div>
          ))}
        </div>

        {/* HR Zone distribution bar */}
        <div style={{ marginBottom: 20 }}>
          {hasSetHrData ? (() => {
            const maxHrEst = maxHr ?? Math.max(...setHrValues) + 10
            const zones = [
              { label: 'Z1 Rest', min: 0, max: maxHrEst * 0.6, color: '#333333' },
              { label: 'Z2 Burn', min: maxHrEst * 0.6, max: maxHrEst * 0.7, color: '#22C55E' },
              { label: 'Z3 Cardio', min: maxHrEst * 0.7, max: maxHrEst * 0.8, color: '#F59E0B' },
              { label: 'Z4 Hard', min: maxHrEst * 0.8, max: maxHrEst, color: '#E5383B' },
            ]
            const counts = zones.map(() => 0)
            setHrValues.forEach(hr => {
              for (let i = zones.length - 1; i >= 0; i--) {
                if (hr >= zones[i].min) { counts[i]++; break }
              }
            })
            const total = counts.reduce((a, b) => a + b, 1)
            return (
              <>
                <div style={{ display: 'flex', height: 20, borderRadius: 10, overflow: 'hidden', marginBottom: 4 }}>
                  {zones.map((z, i) => counts[i] > 0 ? (
                    <div key={z.label} style={{
                      flex: counts[i] / total, background: z.color, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#FFFFFF' }}>{counts[i]}</span>
                    </div>
                  ) : null)}
                </div>
                <div style={{ display: 'flex' }}>
                  {zones.map(z => (
                    <span key={z.label} style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333', textAlign: 'center' }}>{z.label}</span>
                  ))}
                </div>
              </>
            )
          })() : hasHrData ? (
            <div style={{ ...C, padding: 12, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 6 }}>HEART RATE</div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 24 }}>
                {avgHr != null && (
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#E5383B' }}>{avgHr}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>AVG BPM</div>
                  </div>
                )}
                {maxHr != null && (
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#E5383B' }}>{maxHr}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>PEAK BPM</div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ ...C, padding: 12, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#333333' }}>No HR data recorded</div>
            </div>
          )}
        </div>

        {/* PR highlights — only real PRs, no fake fallback */}
        {prs.length > 0 && prs.map(pr => (
          <div key={pr.id} style={{
            background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 14,
            padding: '16px 20px', marginBottom: 12, animation: 'prPulse 1.5s ease-in-out infinite',
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', letterSpacing: 1.5, marginBottom: 6 }}>PERSONAL RECORD</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF', marginBottom: 4 }}>
              🏆 {pr.exerciseName} — {pr.value} {pr.type === 'weight' ? 'lb' : pr.type === 'reps' ? 'reps' : 'vol'}{pr.type === 'weight' ? '' : ''}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>Previous best: {pr.previousValue}</div>
          </div>
        ))}

        {/* Strain Impact */}
        <div style={{ ...C, marginBottom: 12, textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5 }}>STRAIN IMPACT</span>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 8,
              background: inZone ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)',
              border: `1px solid ${inZone ? 'rgba(34,197,94,0.25)' : 'rgba(245,158,11,0.25)'}`,
              color: inZone ? '#22C55E' : '#F59E0B',
            }}>{inZone ? 'In Zone ✓' : 'Below Target'}</span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>
            {totalDayStrain.toFixed(1)} / {targetStrain} target
          </div>
          <div style={{ height: 4, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden', marginBottom: 6 }}>
            <div style={{ height: '100%', width: `${strainPct}%`, background: '#22C55E', borderRadius: 4 }} />
          </div>
          <div style={{ fontSize: 10, color: '#444', lineHeight: 1.5 }}>{strainMessage}</div>
        </div>

        {/* AI Summary */}
        <div style={{
          ...C, borderLeft: '3px solid #E5383B', marginBottom: 12, textAlign: 'left',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 6 }}>AI SUMMARY</div>
          <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.7 }}>
            {workout.aiSummary
              ? workout.aiSummary
              : <span style={{ color: '#444444', fontStyle: 'italic' }}>Generating summary…</span>
            }
          </div>
        </div>

        {/* Mission tag */}
        {missionTag && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 24 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888' }}>
              {missionTag}
            </span>
          </div>
        )}

        {/* Done button */}
        <button type="button" onClick={() => navigate('/')} style={{
          width: '100%', padding: '14px 0', borderRadius: 12, border: 'none',
          background: '#FFFFFF', color: '#000000', fontSize: 14, fontWeight: 700, cursor: 'pointer',
        }}>Done</button>
      </div>
    </div>
  )
}

const C: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16,
}

import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { setActiveExercise } from '../store/slices/workoutSlice'

export default function ExerciseQueueScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const workout = useAppSelector(s => s.workout.activeWorkout)
  const currentIdx = useAppSelector(s => s.workout.currentExerciseIndex)

  if (!workout) {
    navigate('/train'); return null
  }

  const exercises = workout.exercises

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>EXERCISE QUEUE</span>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Summary */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginBottom: 16 }}>
          {exercises.filter(e => e.sets.every(s => s.completed)).length}/{exercises.length} done · {workout.name}
        </div>

        {exercises.map((ex, i) => {
          const done = ex.sets.every(s => s.completed) && ex.sets.length > 0
          const active = i === currentIdx
          const completedSets = ex.sets.filter(s => s.completed).length
          const totalSets = ex.sets.length

          return (
            <div key={ex.id} onClick={() => { dispatch(setActiveExercise(i)); navigate(-1) }} style={{
              ...C, padding: 14, marginBottom: 6, cursor: 'pointer',
              borderColor: active ? 'rgba(229,56,59,0.3)' : '#1A1A1A',
              opacity: done ? 0.4 : 1,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Status dot */}
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%',
                    background: done ? 'rgba(34,197,94,0.15)' : active ? 'rgba(229,56,59,0.15)' : '#1A1A1A',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    {done && <span style={{ color: '#22C55E', fontSize: 12, fontWeight: 700 }}>✓</span>}
                    {active && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#E5383B' }} />}
                  </div>
                  <div>
                    <div style={{
                      fontSize: 14, fontWeight: 600,
                      color: done ? '#888888' : active ? '#FFFFFF' : '#888888',
                      textDecoration: done ? 'line-through' : 'none',
                    }}>{ex.exercise.name}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>
                      {ex.exercise.muscleGroups.join(' · ')} · {completedSets}/{totalSets} sets
                    </div>
                  </div>
                </div>
                {active && (
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: '#E5383B',
                    background: 'rgba(229,56,59,0.08)', border: '1px solid rgba(229,56,59,0.2)',
                    borderRadius: 8, padding: '3px 8px',
                  }}>Active</span>
                )}
              </div>

              {/* Completed sets summary */}
              {completedSets > 0 && (
                <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {ex.sets.filter(s => s.completed).map((s, si) => (
                    <span key={si} style={{
                      fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
                      background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.15)',
                      borderRadius: 4, padding: '2px 6px',
                    }}>{s.weight}×{s.reps}</span>
                  ))}
                </div>
              )}

              {/* Mission impact */}
              {i < 2 && (
                <div style={{
                  marginTop: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888',
                  display: 'flex', alignItems: 'center', gap: 4,
                }}>
                  <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#22C55E' }} />
                  Counts toward Mission
                </div>
              )}
            </div>
          )
        })}

        {/* Reorder hint */}
        <div style={{
          textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10, color: '#222',
          marginTop: 16, padding: '8px 0',
        }}>Long-press to reorder exercises</div>
      </div>
    </div>
  )
}

const C: React.CSSProperties = { background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16 }
const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4 }

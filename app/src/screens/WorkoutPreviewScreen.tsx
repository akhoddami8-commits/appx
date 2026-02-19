import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { startWorkoutFromTemplate, startEmptyWorkout } from '../store/slices/workoutSlice'
import AddExerciseMenu from '../components/AddExerciseMenu'
import { useAISuggestion } from '../hooks/useAISuggestion'
import type { WorkoutExercise } from '../types'

export default function WorkoutPreviewScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { templateId } = useParams()
  const templates = useAppSelector(s => s.workout.templates)
  const recovery = useAppSelector(s => s.recovery.recovery)
  const template = templates.find(t => t.id === (templateId || templates[0]?.id))

  const color = recovery.overall >= 70 ? '#22C55E' : recovery.overall >= 40 ? '#F59E0B' : '#E5383B'

  const aiSugg = useAISuggestion({
    screen: 'workout-preview',
    context: `Recovery: ${recovery.overall}% (${recovery.status}). Template: ${template?.name || 'none'}. Exercises: ${template?.exercises.map((e: WorkoutExercise) => e.exercise.name).join(', ') || 'none'}.`,
    fallback: `Based on your ${recovery.overall}% recovery, consider reducing squat volume by 1 set to avoid overreaching.`,
  })

  const handleStart = () => {
    if (template) {
      dispatch(startWorkoutFromTemplate(template.id))
    } else {
      dispatch(startEmptyWorkout())
    }
    navigate('/workout/warmup')
  }

  if (!template) {
    return (
      <div style={{ minHeight: '100vh', padding: 20, maxWidth: 480, margin: '0 auto', animation: 'pageFadeIn 0.3s ease-out' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
          <h1 style={{ fontFamily: 'var(--font-mono)', fontSize: 14, letterSpacing: 2 }}>WORKOUT PREVIEW</h1>
        </header>
        <div style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏋️</div>
          <p style={{ color: '#888888', marginBottom: 6 }}>No template found.</p>
          <p style={{ color: '#555', fontSize: 13, marginBottom: 24 }}>Start a blank workout or build a program first.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" onClick={() => { dispatch(startEmptyWorkout()); navigate('/workout/warmup') }} style={{
              ...startBtn, background: '#22C55E',
            }}>Start Blank Workout</button>
            <button type="button" onClick={() => navigate('/programs')} style={{
              ...startBtn, background: 'transparent', border: '1px solid #1A1A1A', color: '#888',
            }}>My Programs</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', padding: '16px 20px', paddingBottom: 100, maxWidth: 480, margin: '0 auto', position: 'relative', animation: 'pageSlideInRight 0.3s ease-out' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <h1 style={{ fontFamily: 'var(--font-mono)', fontSize: 14, letterSpacing: 2 }}>WORKOUT PREVIEW</h1>
      </header>

      <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>{template.name}</div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#888888' }}>
          Recovery: {recovery.overall}% ({recovery.status.charAt(0).toUpperCase() + recovery.status.slice(1)})
        </span>
      </div>

      <div style={{ background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16, marginBottom: 16 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#555', marginBottom: 12, letterSpacing: 1 }}>EXERCISES</div>
        {template.exercises.map((e: WorkoutExercise, i: number) => (
          <div key={e.id} style={{
            padding: '12px 0', borderBottom: i < template.exercises.length - 1 ? '1px solid #1A1A1A' : 'none',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>{e.exercise.name}</div>
              <div style={{ fontSize: 12, color: '#888888' }}>
                {e.sets.length}×{e.sets[0]?.reps} · Last: {e.sets[0]?.weight} {e.sets[0]?.weightUnit}
              </div>
            </div>
            <span style={{ color: '#2563EB', fontSize: 12, fontFamily: 'var(--font-mono)' }}>≡</span>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 20 }}>
        <AddExerciseMenu onDirectory={() => handleStart()} />
      </div>

      {/* AI Suggestion */}
      <div style={{
        background: 'rgba(139, 126, 184, 0.06)', border: '1px solid rgba(139,126,184,0.15)',
        borderRadius: 14, padding: 16, marginBottom: 24,
      }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <span>💡</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#2563EB', letterSpacing: 1 }}>AI SUGGESTION</span>
        </div>
        <p style={{ fontSize: 13, color: '#888888', lineHeight: 1.5, marginBottom: 12 }} className={aiSugg.loading ? 'skeleton-shimmer' : ''}>
          {aiSugg.text}
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" style={{ padding: '8px 16px', background: '#22C55E', color: '#000000', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Accept</button>
          <button type="button" style={{ padding: '8px 16px', background: 'transparent', color: '#888888', border: '1px solid #1A1A1A', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>Dismiss</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 24, fontFamily: 'var(--font-mono)', fontSize: 12, color: '#888888' }}>
        <span>~{template.estimatedDuration} min</span>
        <span>·</span>
        <span>Est. Strain +6-8</span>
      </div>

      <button type="button" onClick={handleStart} style={startBtn}>Start Workout</button>
    </div>
  )
}

const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 4 }
const startBtn: React.CSSProperties = {
  width: '100%', padding: 16, background: '#22C55E', color: '#000000',
  border: 'none', borderRadius: 12, fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 16, cursor: 'pointer',
}

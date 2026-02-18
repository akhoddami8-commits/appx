import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

export default function TrainingCard() {
  const navigate = useNavigate()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const templates = useAppSelector(s => s.workout.templates)
  const active = useAppSelector(s => s.workout.activeWorkout)
  const nextTemplate = templates[0]
  const color = recovery.status === 'green' ? '#22C55E' : recovery.status === 'yellow' ? '#888888' : '#E5383B'

  if (active) {
    return (
      <div role="button" tabIndex={0} onClick={() => navigate('/workout/active')} style={{ ...card, borderLeft: '3px solid #FFFFFF' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#FFFFFF', marginBottom: 4 }}>WORKOUT IN PROGRESS</div>
        <div style={{ fontWeight: 600, color: '#FFFFFF' }}>{active.name}</div>
        <div style={{ fontSize: 13, color: '#888888' }}>Tap to return</div>
      </div>
    )
  }

  return (
    <div role="button" tabIndex={0}
      onClick={() => navigate(`/workout/preview/${nextTemplate?.id || ''}`)}
      onKeyDown={e => e.key === 'Enter' && navigate(`/workout/preview/${nextTemplate?.id || ''}`)}
      style={card}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#888888' }}>
          Recovery: {recovery.overall}%
        </span>
      </div>
      <div style={{ fontWeight: 600, marginBottom: 4, color: '#FFFFFF' }}>
        {nextTemplate ? `${nextTemplate.name} — 7:00am` : 'Plan your first workout'}
      </div>
      <div style={{ fontSize: 13, color: '#888888' }}>
        {nextTemplate ? nextTemplate.exercises.map((e: { exercise: { name: string } }) => e.exercise.name).join(', ') : 'Tap to get started'}
      </div>
    </div>
  )
}

const card: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
  padding: 20, marginBottom: 16, cursor: 'pointer', transition: 'border-color 0.2s',
}

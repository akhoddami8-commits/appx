import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

interface Stretch {
  id: string; name: string; duration: number; target: string
  status: 'pending' | 'active' | 'completed'
}

function generateStretches(workoutName: string): Stretch[] {
  const lower = workoutName.toLowerCase()
  if (lower.includes('leg') || lower.includes('lower') || lower.includes('squat')) {
    return [
      { id: 's1', name: 'Hip Flexor Stretch', duration: 20, target: 'Hips', status: 'pending' },
      { id: 's2', name: 'Leg Swings — Forward', duration: 20, target: 'Hamstrings', status: 'pending' },
      { id: 's3', name: 'Bodyweight Squat Hold', duration: 25, target: 'Quads · Glutes', status: 'pending' },
      { id: 's4', name: 'Ankle Circles', duration: 15, target: 'Ankles', status: 'pending' },
      { id: 's5', name: '90/90 Hip Rotation', duration: 20, target: 'Hip Mobility', status: 'pending' },
      { id: 's6', name: 'Walking Lunges', duration: 25, target: 'Quads · Glutes', status: 'pending' },
    ]
  }
  return [
    { id: 's1', name: 'Arm Circles', duration: 20, target: 'Shoulders', status: 'pending' },
    { id: 's2', name: 'Band Pull-Aparts', duration: 20, target: 'Rear Delts', status: 'pending' },
    { id: 's3', name: 'Chest Doorway Stretch', duration: 25, target: 'Chest', status: 'pending' },
    { id: 's4', name: 'Cat-Cow', duration: 20, target: 'Thoracic Spine', status: 'pending' },
    { id: 's5', name: 'Wrist Circles', duration: 15, target: 'Wrists', status: 'pending' },
    { id: 's6', name: 'Dead Hang', duration: 20, target: 'Lats · Grip', status: 'pending' },
  ]
}

export default function WarmupScreen() {
  const navigate = useNavigate()
  const workout = useAppSelector(s => s.workout.activeWorkout)
  const workoutName = workout?.name ?? 'Upper Push'

  const [stretches, setStretches] = useState<Stretch[]>(() => generateStretches(workoutName))
  const [activeIdx, setActiveIdx] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)

  const active = stretches[activeIdx]
  const pct = active ? Math.min(100, (elapsed / active.duration) * 100) : 0

  // Timer tick
  useEffect(() => {
    if (!running || !active) return
    const t = setInterval(() => {
      setElapsed(prev => {
        if (prev + 1 >= active.duration) {
          completeStretch()
          return 0
        }
        return prev + 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [running, activeIdx, active])

  const completeStretch = useCallback(() => {
    setStretches(prev => prev.map((s, i) => i === activeIdx ? { ...s, status: 'completed' } : s))
    setRunning(false)
    setElapsed(0)
    if (activeIdx < stretches.length - 1) {
      setActiveIdx(activeIdx + 1)
      setStretches(prev => prev.map((s, i) => i === activeIdx + 1 ? { ...s, status: 'active' } : s))
    } else {
      navigate('/workout/active')
    }
  }, [activeIdx, stretches.length, navigate])

  function startStretch(idx: number) {
    setActiveIdx(idx)
    setElapsed(0)
    setRunning(true)
    setStretches(prev => prev.map((s, i) => i === idx ? { ...s, status: 'active' } : s))
  }

  // Ring
  const ringSize = 100, stroke = 6
  const r = (ringSize - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  const remaining = active ? Math.max(0, active.duration - elapsed) : 0

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <style>{`@keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } } @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>

      <div style={{ padding: '24px 20px', textAlign: 'center' }}>
        {/* Header */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: '#F59E0B', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>WARM UP</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginBottom: 4 }}>{workoutName}</div>
        <div style={{ fontSize: 10, color: '#444444', marginBottom: 20 }}>AI-selected stretches for your workout</div>

        {/* Progress dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 24 }}>
          {stretches.map((s, i) => (
            <div key={s.id} style={{
              width: 8, height: 8, borderRadius: '50%',
              background: s.status === 'completed' ? '#22C55E' : i === activeIdx ? '#F59E0B' : '#1A1A1A',
              animation: i === activeIdx && running ? 'pulse 1.5s ease-in-out infinite' : 'none',
            }} />
          ))}
        </div>

        {/* Active Stretch Card */}
        {active && (
          <div style={{
            background: '#0C0C0C', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 14, padding: 16, marginBottom: 20,
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#F59E0B', marginBottom: 6 }}>Hold · {active.duration}s</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginBottom: 4 }}>{active.name}</div>
            <div style={{ fontSize: 11, color: '#444444', marginBottom: 16 }}>{active.target}</div>

            {/* Timer ring */}
            <div style={{ width: ringSize, height: ringSize, margin: '0 auto 16px', position: 'relative' }}>
              <svg width={ringSize} height={ringSize}>
                <circle cx={ringSize / 2} cy={ringSize / 2} r={r} fill="none" stroke="#1A1A1A" strokeWidth={stroke} />
                <circle cx={ringSize / 2} cy={ringSize / 2} r={r} fill="none" stroke="#F59E0B" strokeWidth={stroke}
                  strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
                  transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                  style={{ transition: 'stroke-dashoffset 0.3s' }}
                />
              </svg>
              <div style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 700, color: '#F59E0B',
              }}>{remaining}</div>
            </div>

            {!running ? (
              <button type="button" onClick={() => startStretch(activeIdx)} style={{
                width: '100%', padding: '10px 0', borderRadius: 10, border: 'none',
                background: '#F59E0B', color: '#000000', fontFamily: 'var(--font-mono)',
                fontSize: 12, fontWeight: 700, cursor: 'pointer',
              }}>START</button>
            ) : (
              <button type="button" onClick={completeStretch} style={{
                width: '100%', padding: '10px 0', borderRadius: 10, border: '1px solid #1A1A1A',
                background: 'transparent', color: '#333333', fontFamily: 'var(--font-mono)',
                fontSize: 10, fontWeight: 600, cursor: 'pointer',
              }}>Skip</button>
            )}
          </div>
        )}

        {/* Stretch Queue */}
        <div style={{ textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888', fontWeight: 600 }}>Stretches</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>AI-curated · {stretches.length} total</span>
          </div>
          {stretches.map((s, i) => (
            <div key={s.id} style={{
              background: '#0C0C0C', border: `1px solid ${i === activeIdx ? 'rgba(245,158,11,0.3)' : '#1A1A1A'}`,
              borderRadius: 10, padding: '12px 14px', marginBottom: 6,
              opacity: s.status === 'completed' ? 0.4 : 1,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {s.status === 'completed' ? (
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ color: '#22C55E', fontSize: 12 }}>✓</span>
                  </div>
                ) : i === activeIdx ? (
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#F59E0B' }} />
                ) : null}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: '#FFFFFF' }}>{s.name}</div>
                  <div style={{ fontSize: 10, color: '#444444' }}>{s.target} · {s.duration}s</div>
                </div>
              </div>
              {i === activeIdx && !running && s.status !== 'completed' && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#F59E0B', fontWeight: 600 }}>Active</span>
              )}
              {s.status === 'pending' && i !== activeIdx && (
                <button type="button" onClick={() => startStretch(i)} style={{
                  background: 'transparent', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8,
                  padding: '3px 10px', fontFamily: 'var(--font-mono)', fontSize: 10, color: '#F59E0B', cursor: 'pointer',
                }}>Start</button>
              )}
            </div>
          ))}
        </div>

        {/* Skip warm-up */}
        <div onClick={() => navigate('/workout/active')} style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: '#333333',
          textAlign: 'center', padding: '16px 0', cursor: 'pointer',
        }}>Skip Warm-Up →</div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useAppSelector, useAppDispatch } from '../store'
import { addExerciseToWorkout } from '../store/slices/workoutSlice'
import VoiceExerciseSearch from './VoiceExerciseSearch'
import PictureExerciseSearch from './PictureExerciseSearch'

interface Props {
  onDirectory: () => void
}

export default function AddExerciseMenu({ onDirectory }: Props) {
  const [open, setOpen] = useState(false)
  const [showVoice, setShowVoice] = useState(false)
  const [showPicture, setShowPicture] = useState(false)

  const exercises = useAppSelector(s => s.workout.exercises)
  const dispatch = useAppDispatch()

  const handleAdd = (id: string) => {
    dispatch(addExerciseToWorkout(id))
    setShowVoice(false)
    setShowPicture(false)
  }

  const options = [
    { id: 'directory', label: 'Directory', icon: '📋', sub: 'Browse exercise library', action: () => { setOpen(false); onDirectory() } },
    { id: 'voice', label: 'Voice', icon: '🎙️', sub: 'Say the exercise name', action: () => { setOpen(false); setShowVoice(true) } },
    { id: 'picture', label: 'Picture', icon: '📸', sub: 'Snap or upload a photo', action: () => { setOpen(false); setShowPicture(true) } },
  ]

  return (
    <>
      <div style={{ position: 'relative' }}>
        <div onClick={e => { e.stopPropagation(); setOpen(!open) }} style={{
          border: '1px dashed rgba(34,197,94,0.3)', borderRadius: 12, padding: '14px 16px',
          textAlign: 'center', cursor: 'pointer', color: '#22C55E',
          fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
          transition: 'border-color 0.15s',
        }}>+ Add Exercise</div>

        {open && (
          <>
            {/* Backdrop */}
            <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 29 }} />

            {/* Menu */}
            <div style={{
              position: 'absolute', left: '50%', transform: 'translateX(-50%)',
              top: '100%', marginTop: 6, zIndex: 30,
              background: '#111', border: '1px solid #333', borderRadius: 12,
              padding: 6, minWidth: 220, boxShadow: '0 12px 32px rgba(0,0,0,0.7)',
            }}>
              {options.map(opt => (
                <div key={opt.id}
                  onClick={e => {
                    e.stopPropagation()
                    opt.action()
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <span style={{
                    width: 34, height: 34, borderRadius: 8,
                    background: 'rgba(255,255,255,0.04)', border: '1px solid #222',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
                  }}>{opt.icon}</span>
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: '#FFF' }}>{opt.label}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555' }}>{opt.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Full-screen modals */}
      {showVoice && (
        <VoiceExerciseSearch
          exercises={exercises}
          onAdd={handleAdd}
          onClose={() => setShowVoice(false)}
        />
      )}

      {showPicture && (
        <PictureExerciseSearch
          exercises={exercises}
          onAdd={handleAdd}
          onClose={() => setShowPicture(false)}
        />
      )}
    </>
  )
}

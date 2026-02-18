import { useState, useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../store'
import { confirmWorkout, setPreferredTime, setFeeling, completeCheckIn, closeCheckInModal } from '../store/slices/uiSlice'
import type { CheckInFeeling, CheckInTime } from '../types'
import { chatCompletion, isAIAvailable } from '../services/ai'

const feelings: { value: CheckInFeeling; label: string; color: string }[] = [
  { value: 'fresh', label: 'Fresh', color: '#22C55E' },
  { value: 'okay', label: 'Okay', color: '#2563EB' },
  { value: 'tired', label: 'Tired', color: '#888888' },
  { value: 'wrecked', label: 'Wrecked', color: '#E5383B' },
]

export default function MorningCheckInModal() {
  const dispatch = useAppDispatch()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const checkIn = useAppSelector(s => s.ui.morningCheckIn)
  const [step, setStep] = useState(1)
  const [slideDir, setSlideDir] = useState<'left' | 'right'>('left')
  const [aiCoachNote, setAiCoachNote] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)

  const goTo = (s: number) => {
    setSlideDir(s > step ? 'left' : 'right')
    setStep(s)
  }

  const handleConfirm = (val: boolean) => {
    dispatch(confirmWorkout(val))
    if (val) goTo(2)
    else goTo(3)
  }

  const handleTime = (val: CheckInTime) => {
    dispatch(setPreferredTime(val))
    goTo(3)
  }

  const handleFeeling = (val: CheckInFeeling) => {
    dispatch(setFeeling(val))
    if (isAIAvailable()) {
      goTo(4)
    } else {
      setTimeout(() => dispatch(completeCheckIn()), 500)
    }
  }

  /* Fetch AI coaching note when step 4 is reached */
  useEffect(() => {
    if (step !== 4 || !isAIAvailable()) return
    setAiLoading(true)
    const ctx = [
      `Training today: ${checkIn.confirmWorkout ? 'Yes' : 'No'}`,
      `Preferred time: ${checkIn.preferredTime || 'not set'}`,
      `Feeling: ${checkIn.feeling || 'unknown'}`,
      `Recovery: ${recovery.overall}%, status: ${recovery.status}`,
      `Scheduled: Leg Day`,
    ].join('\n')

    chatCompletion(
      'You are an elite fitness coach doing a morning check-in with an athlete. Based on their training intent, how they feel, and recovery data, give a short (2-3 sentences) personalized coaching note. Be motivating but honest. If they feel bad and recovery is low, suggest modifications. Use their specific data.',
      ctx,
      { maxTokens: 120, temperature: 0.7 },
    ).then(text => {
      setAiCoachNote(text || 'You\'re ready. Trust your body, focus on form, and own this session.')
    }).finally(() => setAiLoading(false))
  }, [step, checkIn, recovery])

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(16px)',
    }} onClick={() => dispatch(closeCheckInModal())}>
      <div style={{
        background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 20,
        padding: 32, width: '90%', maxWidth: 380, overflow: 'hidden',
      }} onClick={e => e.stopPropagation()}>

        <div style={{
          animation: `slideIn${slideDir === 'left' ? 'Left' : 'Right'} 0.25s ease`,
        }}>
          {step === 1 && (
            <>
              <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 6, color: '#FFFFFF' }}>Training today?</h3>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Day 3 — Leg Day is scheduled.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Btn label="Yes, let's go" accent onClick={() => handleConfirm(true)} />
                <Btn label="Push to tomorrow" onClick={() => handleConfirm(false)} />
                <Btn label="Skip" onClick={() => handleConfirm(false)} />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 6, color: '#FFFFFF' }}>What time?</h3>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>When are you training?</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Btn label="Morning" accent onClick={() => handleTime('morning')} />
                <Btn label="Afternoon" onClick={() => handleTime('afternoon')} />
                <Btn label="Evening" onClick={() => handleTime('evening')} />
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 6, color: '#FFFFFF' }}>How are you feeling?</h3>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Be honest.</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {feelings.map(f => (
                  <button key={f.value} type="button" onClick={() => handleFeeling(f.value)} style={{
                    padding: '18px 12px', background: 'transparent',
                    border: '1px solid #1A1A1A', borderRadius: 14, cursor: 'pointer',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                    transition: 'all 0.15s',
                  }}
                  onMouseOver={e => { (e.currentTarget as HTMLElement).style.borderColor = f.color }}
                  onMouseOut={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1A1A1A' }}
                  >
                    <span style={{ width: 12, height: 12, borderRadius: '50%', background: f.color, opacity: 0.8 }} />
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#888888' }}>{f.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 22 }}>🧠</span>
                <h3 style={{ fontSize: 20, fontWeight: 600, color: '#FFFFFF', margin: 0 }}>Coach's Note</h3>
              </div>
              <div style={{
                padding: '16px 18px', background: '#111', border: '1px solid #1A1A1A',
                borderRadius: 14, marginBottom: 20, minHeight: 60,
              }}>
                {aiLoading ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{
                      width: 10, height: 10, borderRadius: '50%', border: '2px solid #2563EB',
                      borderTopColor: 'transparent', animation: 'spin 0.6s linear infinite', display: 'inline-block',
                    }} />
                    <span style={{ fontSize: 13, color: '#555', fontFamily: 'var(--font-mono)' }}>Thinking...</span>
                  </div>
                ) : (
                  <p style={{ fontSize: 14, lineHeight: 1.6, color: '#CCCCCC', margin: 0 }}>
                    {aiCoachNote}
                  </p>
                )}
              </div>
              <Btn label="Let's go" accent onClick={() => {
                dispatch(completeCheckIn())
              }} />
            </>
          )}
        </div>

        {/* Progress dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
          {(isAIAvailable() ? [1, 2, 3, 4] : [1, 2, 3]).map(i => (
            <span key={i} style={{
              width: 6, height: 6, borderRadius: '50%',
              background: step >= i ? '#FFFFFF' : '#1A1A1A',
              transition: 'background 0.3s',
            }} />
          ))}
        </div>

        <style>{`
          @keyframes slideInLeft {
            from { transform: translateX(30px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
          @keyframes slideInRight {
            from { transform: translateX(-30px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  )
}

function Btn({ label, accent, onClick }: { label: string; accent?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} style={{
      padding: '14px 20px', borderRadius: 12, cursor: 'pointer',
      fontWeight: 500, fontSize: 14,
      background: accent ? '#FFFFFF' : 'transparent',
      color: accent ? '#000000' : '#888888',
      border: accent ? 'none' : '1px solid #1A1A1A',
      transition: 'all 0.15s',
    }}>{label}</button>
  )
}

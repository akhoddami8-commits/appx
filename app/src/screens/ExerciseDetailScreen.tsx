import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import {
  updateExerciseConfig,
  updateSetConfig,
  addSetToExercise,
  removeSetFromExercise,
  toggleSuperset,
} from '../store/slices/programSlice'
import type { SetConfig, SetConfigType } from '../types/program'

// Set type cycle
const SET_TYPE_CYCLE: SetConfigType[] = ['W', 'S', 'F']

function nextSetType(current: SetConfigType): SetConfigType {
  const idx = SET_TYPE_CYCLE.indexOf(current)
  return SET_TYPE_CYCLE[(idx + 1) % SET_TYPE_CYCLE.length]
}

// RPE color helper
function rpeColor(rpe: number | null): string {
  if (rpe === null) return '#555'
  if (rpe <= 6) return '#22C55E'
  if (rpe <= 8) return '#F59E0B'
  return '#E5383B'
}

// Set type display config
const SET_TYPE_META: Record<SetConfigType, { label: string; bg: string; color: string }> = {
  W: { label: 'W', bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
  S: { label: 'S', bg: 'rgba(34,197,94,0.12)', color: '#22C55E' },
  F: { label: 'F', bg: 'rgba(229,56,59,0.12)', color: '#E5383B' },
}

// Tempo slot labels and colors
const TEMPO_SLOTS = [
  { label: 'ECC', color: '#E5383B' },
  { label: 'PAUSE', color: '#F59E0B' },
  { label: 'CON', color: '#22C55E' },
  { label: 'PAUSE', color: '#555' },
]

// Component
export default function ExerciseDetailScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { programId, dayNumber, exerciseEntryId } = useParams<{
    programId: string
    dayNumber: string
    exerciseEntryId: string
  }>()

  const program = useAppSelector(s => s.program.programs.find(p => p.id === programId))
  const day = program?.days.find(d => d.day_number === Number(dayNumber))
  const exerciseEntry = day?.exercises.find(e => e.id === exerciseEntryId)

  // Local editing state
  const [sets, setSets] = useState<SetConfig[]>([])
  const [restSeconds, setRestSeconds] = useState(90)
  const [tempo, setTempo] = useState([2, 0, 2, 0])
  const [notes, setNotes] = useState('')
  const [supersetEnabled, setSupersetEnabled] = useState(false)

  // Hydrate local state from Redux
  useEffect(() => {
    if (exerciseEntry) {
      setSets(exerciseEntry.sets_config.map(s => ({ ...s })))
      setRestSeconds(exerciseEntry.rest_seconds)
      const parts = exerciseEntry.tempo.split('-').map(Number)
      setTempo(parts.length === 4 ? parts : [2, 0, 2, 0])
      setNotes(exerciseEntry.notes)
      setSupersetEnabled(exerciseEntry.superset_group !== null)
    }
  }, [exerciseEntry])

  // Handlers
  const handleConfirm = useCallback(() => {
    if (!programId || !day || !exerciseEntryId) return

    dispatch(updateSetConfig({
      programId,
      dayId: day.id,
      exerciseEntryId,
      sets_config: sets,
    }))

    dispatch(updateExerciseConfig({
      programId,
      dayId: day.id,
      exerciseEntryId,
      updates: {
        rest_seconds: restSeconds,
        tempo: tempo.join('-'),
        notes,
      },
    }))

    if ((exerciseEntry?.superset_group !== null) !== supersetEnabled) {
      dispatch(toggleSuperset({ programId, dayId: day.id, exerciseEntryId }))
    }

    navigate(-1)
  }, [programId, day, exerciseEntryId, sets, restSeconds, tempo, notes, supersetEnabled, exerciseEntry, dispatch, navigate])

  const handleCycleSetType = (index: number) => {
    setSets(prev => prev.map((s, i) =>
      i === index ? { ...s, type: nextSetType(s.type) } : s
    ))
  }

  const handleSetField = (index: number, field: keyof SetConfig, value: number | null) => {
    setSets(prev => prev.map((s, i) =>
      i === index ? { ...s, [field]: value } : s
    ))
  }

  const handleAddSet = () => {
    if (!programId || !day || !exerciseEntryId) return
    dispatch(addSetToExercise({ programId, dayId: day.id, exerciseEntryId }))
    const last = sets[sets.length - 1]
    setSets(prev => [...prev, {
      set_num: prev.length + 1,
      type: last?.type ?? 'S',
      weight: last?.weight ?? 0,
      reps: last?.reps ?? 10,
      rpe: null,
    }])
  }

  const handleRemoveSet = (index: number) => {
    if (sets.length <= 1) return
    if (!programId || !day || !exerciseEntryId) return
    dispatch(removeSetFromExercise({ programId, dayId: day.id, exerciseEntryId, setIndex: index }))
    setSets(prev => {
      const next = prev.filter((_, i) => i !== index)
      return next.map((s, i) => ({ ...s, set_num: i + 1 }))
    })
  }

  const handleTempoChange = (slotIndex: number, value: string) => {
    const num = parseInt(value) || 0
    setTempo(prev => prev.map((v, i) => i === slotIndex ? Math.max(0, Math.min(9, num)) : v))
  }

  // Guard
  if (!program || !day || !exerciseEntry) {
    return (
      <div style={{ minHeight: '100vh', background: '#000', padding: 20, maxWidth: 480, margin: '0 auto' }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>&#8249;</button>
        <p style={{ color: '#555', marginTop: 24, fontFamily: 'var(--font-mono)', fontSize: 13 }}>Exercise not found.</p>
      </div>
    )
  }

  const ex = exerciseEntry.exercise
  const metaParts = [ex.category.toUpperCase(), ex.movement_pattern.toUpperCase(), ex.equipment.toUpperCase()]

  // Determine next exercise for superset label
  const entryIndex = day.exercises.findIndex(e => e.id === exerciseEntryId)
  const nextExercise = entryIndex < day.exercises.length - 1 ? day.exercises[entryIndex + 1] : null

  return (
    <div style={pageStyle}>
      {/* Top Bar */}
      <header style={headerStyle}>
        <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>&#8249;</button>
        <span style={headerTitleStyle}>{ex.name.toUpperCase()}</span>
        <button type="button" onClick={handleConfirm} style={confirmBtnStyle}>&#10003;</button>
      </header>

      {/* Exercise Header Card */}
      <div style={cardStyle}>
        <div style={{ textAlign: 'center', paddingTop: 8, paddingBottom: 4 }}>
          <div style={{ fontSize: 32, marginBottom: 8, lineHeight: 1.2 }}>{ex.emoji}</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#fff', fontFamily: 'Inter, sans-serif', marginBottom: 6 }}>{ex.name}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', letterSpacing: 1.5, marginBottom: 12 }}>
            {metaParts.join(' \u00B7 ')}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            {ex.primary_muscles.map(m => (
              <span key={`p-${m}`} style={primaryTagStyle}>{m.replace('_', ' ')}</span>
            ))}
            {ex.secondary_muscles.map(m => (
              <span key={`s-${m}`} style={secondaryTagStyle}>{m.replace('_', ' ')}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Set Configuration Card */}
      <div style={cardStyle}>
        <div style={cardHeaderStyle}>SET CONFIGURATION</div>

        {/* Table header */}
        <div style={setHeaderRowStyle}>
          <span style={{ ...setColStyle, width: 32 }}>SET</span>
          <span style={{ ...setColStyle, width: 48 }}>TYPE</span>
          <span style={{ ...setColStyle, flex: 1 }}>WEIGHT</span>
          <span style={{ ...setColStyle, flex: 1 }}>REPS</span>
          <span style={{ ...setColStyle, width: 48 }}>RPE</span>
          <span style={{ width: 28 }} />
        </div>

        {/* Set rows */}
        {sets.map((set, i) => {
          const typeMeta = SET_TYPE_META[set.type]
          const textColor = set.type === 'W' ? '#F59E0B' : set.type === 'F' ? '#E5383B' : '#fff'

          return (
            <div key={i} style={setRowStyle}>
              <span style={{ width: 32, fontFamily: 'var(--font-mono)', fontSize: 13, color: '#555', textAlign: 'center' }}>
                {set.set_num}
              </span>

              {/* Type badge - tappable to cycle W->S->F->W */}
              <button
                type="button"
                onClick={() => handleCycleSetType(i)}
                style={{
                  width: 48, height: 28, border: 'none', borderRadius: 6, cursor: 'pointer',
                  background: typeMeta.bg, color: typeMeta.color,
                  fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: 1,
                  transition: 'transform 0.1s',
                }}
              >
                {typeMeta.label}
              </button>

              {/* Weight input */}
              <input
                type="number"
                value={set.weight || ''}
                onChange={e => handleSetField(i, 'weight', Number(e.target.value))}
                placeholder="0"
                style={{ ...numInputStyle, flex: 1, color: textColor }}
              />

              {/* Reps input */}
              <input
                type="number"
                value={set.reps || ''}
                onChange={e => handleSetField(i, 'reps', Number(e.target.value))}
                placeholder="0"
                style={{ ...numInputStyle, flex: 1, color: textColor }}
              />

              {/* RPE input */}
              <input
                type="number"
                value={set.rpe ?? ''}
                onChange={e => {
                  const v = e.target.value
                  handleSetField(i, 'rpe', v === '' ? null : Math.max(1, Math.min(10, Number(v))))
                }}
                placeholder={'\u2014'}
                style={{ ...numInputStyle, width: 48, color: rpeColor(set.rpe), textAlign: 'center' }}
              />

              {/* Remove button */}
              <button
                type="button"
                onClick={() => handleRemoveSet(i)}
                style={{
                  width: 28, height: 28, border: 'none', borderRadius: 6, cursor: 'pointer',
                  background: sets.length <= 1 ? 'transparent' : 'rgba(229,56,59,0.08)',
                  color: sets.length <= 1 ? '#222' : '#E5383B',
                  fontFamily: 'var(--font-mono)', fontSize: 12,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'opacity 0.15s',
                  opacity: sets.length <= 1 ? 0.3 : 1,
                }}
                disabled={sets.length <= 1}
              >
                {'\u2715'}
              </button>
            </div>
          )
        })}

        {/* Add set link */}
        <button type="button" onClick={handleAddSet} style={addSetBtnStyle}>+ Add Set</button>
      </div>

      {/* Timing Card */}
      <div style={cardStyle}>
        <div style={cardHeaderStyle}>TIMING</div>
        <div style={{ display: 'flex', gap: 16 }}>
          {/* Rest between sets */}
          <div style={{ flex: 1 }}>
            <div style={timingLabelStyle}>REST BETWEEN SETS</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <button type="button" onClick={() => setRestSeconds(s => Math.max(0, s - 15))} style={incrementBtnStyle}>{'\u221215'}</button>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: '#fff', fontFamily: 'var(--font-mono)' }}>{restSeconds}</span>
                <span style={{ fontSize: 11, color: '#555', marginLeft: 4, fontFamily: 'var(--font-mono)' }}>sec</span>
              </div>
              <button type="button" onClick={() => setRestSeconds(s => s + 15)} style={incrementBtnStyle}>+15</button>
            </div>
          </div>

          {/* Divider */}
          <div style={{ width: 1, background: '#1A1A1A', alignSelf: 'stretch' }} />

          {/* Tempo */}
          <div style={{ flex: 1 }}>
            <div style={timingLabelStyle}>TEMPO</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              {TEMPO_SLOTS.map((slot, i) => (
                <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                  <input
                    type="number"
                    value={tempo[i]}
                    onChange={e => handleTempoChange(i, e.target.value)}
                    style={{
                      width: '100%', height: 36, border: `1px solid ${slot.color}30`, borderRadius: 8,
                      background: '#111', color: slot.color, textAlign: 'center',
                      fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700,
                      outline: 'none',
                    }}
                    min={0}
                    max={9}
                  />
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 7, color: '#444', marginTop: 4, letterSpacing: 0.5 }}>
                    {slot.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Notes Card */}
      <div style={cardStyle}>
        <div style={cardHeaderStyle}>NOTES</div>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Add notes..."
          rows={3}
          style={textareaStyle}
        />
      </div>

      {/* Superset Toggle Card */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', fontFamily: 'Inter, sans-serif' }}>Superset with next exercise</div>
            {supersetEnabled && nextExercise && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#E5383B', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#E5383B' }} />
                {`Linked \u2192 ${nextExercise.exercise.name}`}
              </div>
            )}
            {supersetEnabled && !nextExercise && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#555', marginTop: 4 }}>
                No next exercise available
              </div>
            )}
          </div>

          {/* Toggle switch: 44x24 track, 20x20 thumb */}
          <button
            type="button"
            onClick={() => setSupersetEnabled(prev => !prev)}
            style={{
              width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
              background: supersetEnabled ? '#E5383B' : '#333',
              position: 'relative', transition: 'background 0.2s',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: 20, height: 20, borderRadius: '50%', background: '#fff',
                position: 'absolute', top: 2,
                left: supersetEnabled ? 22 : 2,
                transition: 'left 0.2s',
                boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
              }}
            />
          </button>
        </div>
      </div>

      {/* Bottom spacer for safe area */}
      <div style={{ height: 40 }} />
    </div>
  )
}

// Styles
const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#000',
  padding: '16px 20px',
  paddingBottom: 100,
  maxWidth: 480,
  margin: '0 auto',
  animation: 'pageSlideInRight 0.3s ease-out',
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 20,
  position: 'sticky',
  top: 0,
  zIndex: 10,
  background: '#000',
  padding: '8px 0',
}

const headerTitleStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 13,
  fontWeight: 700,
  letterSpacing: 2,
  color: '#fff',
}

const backBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#fff',
  fontSize: 24,
  cursor: 'pointer',
  padding: '4px 8px',
  lineHeight: 1,
}

const confirmBtnStyle: React.CSSProperties = {
  background: 'rgba(229,56,59,0.12)',
  border: '1px solid rgba(229,56,59,0.25)',
  color: '#E5383B',
  fontSize: 16,
  cursor: 'pointer',
  padding: '6px 12px',
  borderRadius: 8,
  fontWeight: 700,
}

const cardStyle: React.CSSProperties = {
  background: '#0C0C0C',
  border: '1px solid #1A1A1A',
  borderRadius: 14,
  padding: 16,
  marginBottom: 12,
}

const cardHeaderStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  fontWeight: 600,
  color: '#555',
  letterSpacing: 1.5,
  marginBottom: 14,
}

const primaryTagStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  fontWeight: 600,
  color: '#E5383B',
  background: '#E5383B20',
  borderRadius: 6,
  padding: '3px 8px',
  letterSpacing: 0.5,
  textTransform: 'uppercase',
}

const secondaryTagStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  fontWeight: 600,
  color: '#F59E0B',
  background: '#F59E0B20',
  borderRadius: 6,
  padding: '3px 8px',
  letterSpacing: 0.5,
  textTransform: 'uppercase',
}

const setHeaderRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  marginBottom: 6,
  paddingBottom: 6,
  borderBottom: '1px solid #1A1A1A',
}

const setColStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 8,
  fontWeight: 600,
  color: '#333',
  textTransform: 'uppercase',
  letterSpacing: 1,
  textAlign: 'center',
}

const setRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  marginBottom: 4,
}

const numInputStyle: React.CSSProperties = {
  height: 32,
  background: '#111',
  border: '1px solid #1A1A1A',
  borderRadius: 8,
  color: '#fff',
  fontFamily: 'var(--font-mono)',
  fontSize: 13,
  fontWeight: 600,
  textAlign: 'center',
  outline: 'none',
  padding: '0 4px',
}

const addSetBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#E5383B',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  padding: '10px 0 2px',
  letterSpacing: 0.5,
}

const timingLabelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 8,
  fontWeight: 600,
  color: '#444',
  letterSpacing: 1,
  textTransform: 'uppercase',
}

const incrementBtnStyle: React.CSSProperties = {
  background: '#111',
  border: '1px solid #1A1A1A',
  borderRadius: 8,
  color: '#888',
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  fontWeight: 600,
  cursor: 'pointer',
  padding: '6px 8px',
}

const textareaStyle: React.CSSProperties = {
  width: '100%',
  background: '#111',
  border: '1px solid #1A1A1A',
  borderRadius: 10,
  color: '#fff',
  fontFamily: 'Inter, sans-serif',
  fontSize: 13,
  padding: '10px 12px',
  outline: 'none',
  resize: 'vertical',
  lineHeight: 1.5,
  boxSizing: 'border-box',
}

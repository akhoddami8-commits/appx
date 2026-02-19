import { useState, useMemo, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { addExerciseToDay } from '../store/slices/programSlice'
import type { ProgramExercise, MuscleGroup } from '../types/program'
import { EXERCISE_LIBRARY, searchExercises, getExercisesByMuscle } from '../data/exerciseLibrary'

const MUSCLE_FILTER_PILLS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'ALL' },
  { key: 'lats', label: 'BACK' },
  { key: 'chest', label: 'CHEST' },
  { key: 'quads', label: 'LEGS' },
  { key: 'front_delts', label: 'SHOULDERS' },
  { key: 'biceps', label: 'ARMS' },
  { key: 'abs', label: 'CORE' },
]

const MUSCLE_GRID: { key: MuscleGroup; label: string; emoji: string }[] = [
  { key: 'chest', label: 'Chest', emoji: '🫁' },
  { key: 'lats', label: 'Back', emoji: '🔙' },
  { key: 'quads', label: 'Legs', emoji: '🦵' },
  { key: 'front_delts', label: 'Shoulders', emoji: '💪' },
  { key: 'biceps', label: 'Arms', emoji: '💪' },
  { key: 'abs', label: 'Core', emoji: '🧘' },
  { key: 'glutes', label: 'Glutes', emoji: '🍑' },
  { key: 'hamstrings', label: 'Hamstrings', emoji: '🦵' },
]

export default function ExercisePickerScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { programId, dayNumber } = useParams<{ programId: string; dayNumber: string }>()

  const program = useAppSelector(s => s.program.programs.find(p => p.id === programId))
  const day = program?.days.find(d => d.day_number === Number(dayNumber))

  const [searchQuery, setSearchQuery] = useState('')
  const [activeMuscle, setActiveMuscle] = useState<string>('ALL')
  const [toast, setToast] = useState<string | null>(null)

  const filteredExercises = useMemo(() => {
    let results: ProgramExercise[]

    if (searchQuery.trim()) {
      results = searchExercises(searchQuery)
      if (activeMuscle !== 'ALL') {
        results = results.filter(
          ex =>
            ex.primary_muscles.includes(activeMuscle as MuscleGroup) ||
            ex.secondary_muscles.includes(activeMuscle as MuscleGroup),
        )
      }
    } else if (activeMuscle !== 'ALL') {
      results = getExercisesByMuscle(activeMuscle as MuscleGroup)
    } else {
      results = EXERCISE_LIBRARY
    }

    return results
  }, [searchQuery, activeMuscle])

  const handleAdd = useCallback(
    (exercise: ProgramExercise) => {
      if (!programId || !day) return
      dispatch(addExerciseToDay({ programId, dayId: day.id, exercise }))
      setToast(`${exercise.name} added`)
      setTimeout(() => setToast(null), 1500)
    },
    [dispatch, programId, day],
  )

  const handleMuscleFilter = useCallback((key: string) => {
    setActiveMuscle(prev => (prev === key ? 'ALL' : key))
  }, [])

  return (
    <div style={styles.container}>
      {/* Toast */}
      {toast && (
        <div style={styles.toast}>
          <span style={styles.toastIcon}>✓</span> {toast}
        </div>
      )}

      {/* Top Bar */}
      <header style={styles.header}>
        <button type="button" onClick={() => navigate(-1)} style={styles.closeBtn}>
          ✕
        </button>
        <span style={styles.headerTitle}>ADD EXERCISE</span>
        <div style={{ width: 36 }} />
      </header>

      <div style={styles.body}>
        {/* Search Bar */}
        <div style={styles.searchWrapper}>
          <span style={styles.searchIcon}>🔍</span>
          <input
            type="text"
            placeholder="Search exercises..."
            value={searchQuery}
            onChange={e => {
              setSearchQuery(e.target.value)
            }}
            style={styles.searchInput}
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} style={styles.clearBtn}>
              ✕
            </button>
          )}
        </div>

        {/* Muscle Group Filter Pills */}
        <div style={styles.pillRow}>
          {MUSCLE_FILTER_PILLS.map(pill => {
            const isActive = activeMuscle === pill.key
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => handleMuscleFilter(pill.key)}
                style={{
                  ...styles.pill,
                  background: isActive ? '#E5383B' : '#0C0C0C',
                  borderColor: isActive ? '#E5383B' : '#1A1A1A',
                  color: isActive ? '#FFFFFF' : '#666666',
                }}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        {/* Muscle Group Visual Grid — shown when no search and ALL selected */}
        {!searchQuery && activeMuscle === 'ALL' && (
          <div style={styles.muscleGrid}>
            {MUSCLE_GRID.map(mg => {
              const isSelected = activeMuscle === (mg.key as string)
              return (
                <button
                  key={mg.key}
                  type="button"
                  onClick={() => handleMuscleFilter(mg.key)}
                  style={{
                    ...styles.muscleCard,
                    borderColor: isSelected ? '#E5383B' : '#1A1A1A',
                    background: isSelected ? 'rgba(229,56,59,0.08)' : '#0C0C0C',
                  }}
                >
                  <span style={styles.muscleEmoji}>{mg.emoji}</span>
                  <span style={styles.muscleLabel}>{mg.label}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Results meta */}
        <div style={styles.resultsMeta}>
          <span style={styles.resultsCount}>
            {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
          </span>
          {activeMuscle !== 'ALL' && (
            <button
              type="button"
              onClick={() => setActiveMuscle('ALL')}
              style={styles.clearFilter}
            >
              Clear filter
            </button>
          )}
        </div>

        {/* Exercise Results List */}
        <div style={styles.exerciseList}>
          {filteredExercises.map(exercise => (
            <div key={exercise.id} style={styles.exerciseRow}>
              <div style={styles.exerciseIcon}>
                <span style={{ fontSize: 18 }}>{exercise.emoji}</span>
              </div>
              <div style={styles.exerciseInfo}>
                <div style={styles.exerciseName}>{exercise.name}</div>
                <div style={styles.exerciseMeta}>
                  {exercise.category} · {exercise.equipment} ·{' '}
                  {exercise.primary_muscles
                    .map(m => m.replace('_', ' '))
                    .join(', ')}
                </div>
              </div>
              <button type="button" onClick={() => handleAdd(exercise)} style={styles.addBtn}>
                +
              </button>
            </div>
          ))}

          {filteredExercises.length === 0 && (
            <div style={styles.emptyState}>
              <span style={{ fontSize: 28, marginBottom: 8 }}>🔍</span>
              <span style={styles.emptyText}>No exercises found</span>
              <span style={styles.emptySubtext}>Try a different search or filter</span>
            </div>
          )}
        </div>

        {/* Create Custom Exercise */}
        <button type="button" onClick={() => {
          setToast('Custom exercises coming soon')
          setTimeout(() => setToast(null), 1500)
        }} style={styles.createCustom}>
          ✏️ CREATE CUSTOM EXERCISE
        </button>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    background: '#000000',
    paddingBottom: 40,
    animation: 'pageFadeIn 0.35s ease-out',
    position: 'relative',
  },
  toast: {
    position: 'fixed',
    top: 70,
    left: '50%',
    transform: 'translateX(-50%)',
    background: 'rgba(34,197,94,0.15)',
    border: '1px solid rgba(34,197,94,0.3)',
    borderRadius: 10,
    padding: '8px 20px',
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    fontWeight: 600,
    color: '#22C55E',
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    animation: 'pageFadeIn 0.2s ease-out',
    pointerEvents: 'none',
  },
  toastIcon: {
    fontSize: 14,
    fontWeight: 700,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    position: 'sticky',
    top: 0,
    zIndex: 10,
    background: '#000000',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#FFFFFF',
    fontSize: 18,
    cursor: 'pointer',
    padding: '4px 8px',
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontWeight: 700,
    fontSize: 14,
    letterSpacing: 2,
    color: '#FFFFFF',
  },
  body: {
    padding: '0 20px',
  },
  searchWrapper: {
    position: 'relative',
    marginBottom: 14,
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    top: '50%',
    transform: 'translateY(-50%)',
    fontSize: 14,
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 12,
    padding: '12px 40px 12px 40px',
    fontSize: 14,
    fontFamily: 'Inter, sans-serif',
    color: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box',
  },
  clearBtn: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    color: '#666',
    fontSize: 14,
    cursor: 'pointer',
    padding: 4,
  },
  pillRow: {
    display: 'flex',
    gap: 8,
    overflowX: 'auto',
    paddingBottom: 4,
    marginBottom: 16,
    scrollbarWidth: 'none',
  },
  pill: {
    flexShrink: 0,
    padding: '6px 14px',
    borderRadius: 20,
    border: '1px solid #1A1A1A',
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: 1,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap',
  },
  muscleGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 10,
    marginBottom: 20,
  },
  muscleCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '18px 12px',
    borderRadius: 14,
    border: '1px solid #1A1A1A',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  muscleEmoji: {
    fontSize: 28,
  },
  muscleLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: 1,
    color: '#AAAAAA',
    textTransform: 'uppercase',
  },
  resultsMeta: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  resultsCount: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#444444',
    letterSpacing: 1,
  },
  clearFilter: {
    background: 'none',
    border: 'none',
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#E5383B',
    cursor: 'pointer',
    padding: 0,
  },
  exerciseList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  exerciseRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '10px 12px',
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 14,
    cursor: 'default',
  },
  exerciseIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: '#1A1A1A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  exerciseInfo: {
    flex: 1,
    minWidth: 0,
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#FFFFFF',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  exerciseMeta: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#555555',
    marginTop: 2,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: 'rgba(229,56,59,0.12)',
    border: '1px solid rgba(229,56,59,0.25)',
    color: '#E5383B',
    fontSize: 20,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    transition: 'all 0.15s ease',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
  },
  emptyText: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    fontWeight: 600,
    color: '#444444',
  },
  emptySubtext: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    color: '#333333',
    marginTop: 4,
  },
  createCustom: {
    width: '100%',
    marginTop: 16,
    padding: '14px 0',
    background: 'transparent',
    border: '2px dashed #1A1A1A',
    borderRadius: 14,
    color: '#555555',
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 1,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
}

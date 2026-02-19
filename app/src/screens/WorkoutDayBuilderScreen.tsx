import { useState, useMemo, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import {
  reorderExercises,
  removeExerciseFromDay,
  updateDayName,
  calculateDayVolume,
  calculateMuscleActivation,
  saveProgramThunk,
} from '../store/slices/programSlice'
import { startWorkoutDirect } from '../store/slices/workoutSlice'
import type { ProgramDayExercise, SetConfigType } from '../types/program'
import type { WorkoutExercise } from '../types'

const SET_TYPE_COLORS: Record<
  SetConfigType,
  { bg: string; border: string; text: string; label: string }
> = {
  W: { bg: 'rgba(234,179,8,0.10)', border: 'rgba(234,179,8,0.25)', text: '#EAB308', label: 'W' },
  S: { bg: 'rgba(59,130,246,0.10)', border: 'rgba(59,130,246,0.25)', text: '#3B82F6', label: 'S' },
  F: { bg: 'rgba(229,56,59,0.10)', border: 'rgba(229,56,59,0.25)', text: '#E5383B', label: 'F' },
}

function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  return `${minutes} min`
}

function formatTonnage(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toFixed(1)}t`
  return `${kg} kg`
}

function getExerciseSummary(entry: ProgramDayExercise): string {
  const sets = entry.sets_config
  if (sets.length === 0) return 'No sets'
  const firstWeight = sets[0].weight
  const firstReps = sets[0].reps
  return `${sets.length} × ${firstReps}${firstWeight > 0 ? ` · ${firstWeight} lb` : ''}`
}

function getPrimarySetType(entry: ProgramDayExercise): SetConfigType {
  const working = entry.sets_config.filter(s => s.type === 'S')
  if (working.length > 0) return 'S'
  const failure = entry.sets_config.filter(s => s.type === 'F')
  if (failure.length > 0) return 'F'
  return 'W'
}

export default function WorkoutDayBuilderScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { programId, dayNumber } = useParams<{ programId: string; dayNumber: string }>()

  const program = useAppSelector(s => s.program.programs.find(p => p.id === programId))
  const day = program?.days.find(d => d.day_number === Number(dayNumber))

  const [nameValue, setNameValue] = useState(day?.name ?? '')

  const exercises = useMemo(() => {
    if (!day) return []
    return [...day.exercises].sort((a, b) => a.order_index - b.order_index)
  }, [day])

  const volume = useMemo(() => calculateDayVolume(exercises), [exercises])
  const muscleActivation = useMemo(() => calculateMuscleActivation(exercises), [exercises])

  const topMuscles = useMemo(
    () => muscleActivation.slice(0, 3).map(m => m.muscle.replace('_', ' ')),
    [muscleActivation],
  )

  const focusTags = useMemo(() => {
    const tags: { label: string; color: string; bg: string; border: string }[] = []
    if (day?.focus) {
      tags.push({
        label: day.focus.toUpperCase(),
        color: '#E5383B',
        bg: 'rgba(229,56,59,0.10)',
        border: 'rgba(229,56,59,0.25)',
      })
    }
    if (program?.goal) {
      tags.push({
        label: program.goal.toUpperCase(),
        color: '#A855F7',
        bg: 'rgba(168,85,247,0.10)',
        border: 'rgba(168,85,247,0.25)',
      })
    }
    if (volume.estimatedDuration > 0) {
      tags.push({
        label: `~${formatDuration(volume.estimatedDuration)}`,
        color: '#22C55E',
        bg: 'rgba(34,197,94,0.10)',
        border: 'rgba(34,197,94,0.25)',
      })
    }
    return tags
  }, [day?.focus, program?.goal, volume.estimatedDuration])

  const handleNameBlur = useCallback(() => {
    if (!programId || !day) return
    if (nameValue.trim() !== day.name) {
      dispatch(updateDayName({ programId, dayId: day.id, name: nameValue.trim() || day.name }))
    }
  }, [dispatch, programId, day, nameValue])

  const handleMoveUp = useCallback(
    (index: number) => {
      if (!programId || !day || index <= 0) return
      const ids = exercises.map(e => e.id)
      const temp = ids[index]
      ids[index] = ids[index - 1]
      ids[index - 1] = temp
      dispatch(reorderExercises({ programId, dayId: day.id, exerciseIds: ids }))
    },
    [dispatch, programId, day, exercises],
  )

  const handleMoveDown = useCallback(
    (index: number) => {
      if (!programId || !day || index >= exercises.length - 1) return
      const ids = exercises.map(e => e.id)
      const temp = ids[index]
      ids[index] = ids[index + 1]
      ids[index + 1] = temp
      dispatch(reorderExercises({ programId, dayId: day.id, exerciseIds: ids }))
    },
    [dispatch, programId, day, exercises],
  )

  const handleRemove = useCallback(
    (exerciseEntryId: string) => {
      if (!programId || !day) return
      dispatch(removeExerciseFromDay({ programId, dayId: day.id, exerciseEntryId }))
    },
    [dispatch, programId, day],
  )

  const handleStartWorkout = useCallback(() => {
    if (!day || exercises.length === 0) return
    const SET_TYPE_MAP: Record<string, 'warmup' | 'working' | 'failure'> = { W: 'warmup', S: 'working', F: 'failure' }
    const converted: WorkoutExercise[] = exercises.map((entry, idx) => ({
      id: `we-${Date.now()}-${idx}`,
      exerciseId: entry.exercise_id,
      exercise: {
        id: entry.exercise_id,
        name: entry.exercise.name,
        category: entry.exercise.category,
        muscleGroups: [...entry.exercise.primary_muscles, ...entry.exercise.secondary_muscles],
        equipment: entry.exercise.equipment,
      },
      order: idx + 1,
      restBetweenSets: entry.rest_seconds || 120,
      sets: entry.sets_config.map((s, si) => ({
        id: `s-${Date.now()}-${idx}-${si}`,
        setNumber: s.set_num,
        type: SET_TYPE_MAP[s.type] || 'working',
        weight: s.weight,
        weightUnit: 'lbs' as const,
        reps: s.reps,
        rpe: s.rpe ?? undefined,
        completed: false,
      })),
    }))
    dispatch(startWorkoutDirect({ name: day.name || `Day ${day.day_number}`, exercises: converted }))
    navigate('/workout/warmup')
  }, [day, exercises, dispatch, navigate])

  if (!program || !day) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ color: '#444', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          Day not found
        </span>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      {/* Top Bar */}
      <header style={styles.header}>
        <button type="button" onClick={() => navigate(-1)} style={styles.backBtn}>
          ‹
        </button>
        <span style={styles.headerTitle}>
          DAY {dayNumber} · {day.focus ? day.focus.toUpperCase() : 'WORKOUT'}
        </span>
        <button
          type="button"
          onClick={() => programId && dispatch(saveProgramThunk(programId) as any)}
          style={styles.saveBtn}
          title="Save program"
        >
          💾
        </button>
      </header>

      <div style={styles.body}>
        {/* Workout Name Input */}
        <input
          type="text"
          value={nameValue}
          onChange={e => setNameValue(e.target.value)}
          onBlur={handleNameBlur}
          placeholder="Workout name..."
          style={styles.nameInput}
        />

        {/* Auto-Generated Tags */}
        {focusTags.length > 0 && (
          <div style={styles.tagRow}>
            {focusTags.map((tag, i) => (
              <span
                key={i}
                style={{
                  ...styles.tag,
                  color: tag.color,
                  background: tag.bg,
                  borderColor: tag.border,
                }}
              >
                {tag.label}
              </span>
            ))}
          </div>
        )}

        {/* Duration Estimate Strip */}
        {exercises.length > 0 && (
          <div style={styles.durationStrip}>
            <span style={styles.durationText}>
              Est.{' '}
              <strong style={{ color: '#FFFFFF' }}>
                {formatDuration(volume.estimatedDuration)}
              </strong>
              {' · '}
              {volume.exerciseCount} exercise{volume.exerciseCount !== 1 ? 's' : ''}
              {' · '}
              {volume.totalSets} sets
            </span>
          </div>
        )}

        {/* Exercise List */}
        <div style={styles.exerciseList}>
          {exercises.map((entry, index) => {
            const setType = getPrimarySetType(entry)
            const typeStyle = SET_TYPE_COLORS[setType]
            const isInSuperset = entry.superset_group !== null
            const nextEntry = exercises[index + 1]
            const showSupersetLink =
              isInSuperset && nextEntry && nextEntry.superset_group === entry.superset_group

            return (
              <div key={entry.id}>
                <div
                  style={{
                    ...styles.exerciseRow,
                    ...(isInSuperset ? styles.supersetRow : {}),
                    cursor: 'pointer',
                  }}
                  onClick={() =>
                    navigate(
                      `/programs/${programId}/day/${dayNumber}/exercise/${entry.id}`,
                    )
                  }
                >
                  {/* Icon */}
                  <div style={styles.exerciseIcon}>
                    <span style={{ fontSize: 18 }}>{entry.exercise.emoji}</span>
                  </div>

                  {/* Info */}
                  <div style={styles.exerciseInfo}>
                    <div style={styles.exerciseName}>{entry.exercise.name}</div>
                    <div style={styles.exerciseMeta}>
                      {getExerciseSummary(entry)} ·{' '}
                      {entry.exercise.primary_muscles
                        .map(m => m.replace('_', ' '))
                        .join(', ')}
                    </div>
                  </div>

                  {/* Set type badge + controls */}
                  <div style={styles.exerciseControls}>
                    <span
                      style={{
                        ...styles.setTypeBadge,
                        background: typeStyle.bg,
                        borderColor: typeStyle.border,
                        color: typeStyle.text,
                      }}
                    >
                      {typeStyle.label}
                    </span>

                    <div style={styles.reorderControls}>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation()
                          handleMoveUp(index)
                        }}
                        style={{
                          ...styles.reorderBtn,
                          opacity: index === 0 ? 0.2 : 1,
                        }}
                        disabled={index === 0}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation()
                          handleMoveDown(index)
                        }}
                        style={{
                          ...styles.reorderBtn,
                          opacity: index === exercises.length - 1 ? 0.2 : 1,
                        }}
                        disabled={index === exercises.length - 1}
                      >
                        ↓
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation()
                        handleRemove(entry.id)
                      }}
                      style={styles.removeBtn}
                    >
                      ✕
                    </button>

                    <span style={styles.dragHandle}>⋮⋮</span>
                  </div>
                </div>

                {/* Superset Chain Link */}
                {showSupersetLink && (
                  <div style={styles.supersetConnector}>
                    <div style={styles.supersetLine} />
                    <span style={styles.supersetIcon}>🔗</span>
                    <div style={styles.supersetLine} />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Empty state when no exercises */}
        {exercises.length === 0 && (
          <div style={styles.emptyState}>
            <span style={{ fontSize: 36, marginBottom: 10 }}>🏋️</span>
            <span style={styles.emptyText}>No exercises yet</span>
            <span style={styles.emptySubtext}>Tap below to start building your workout</span>
          </div>
        )}

        {/* Add Exercise Button */}
        <button
          type="button"
          onClick={() => navigate(`/programs/${programId}/day/${dayNumber}/add-exercise`)}
          style={styles.addExerciseBtn}
        >
          + ADD EXERCISE
        </button>

        {/* Volume Summary Card */}
        {exercises.length > 0 && (
          <div style={styles.volumeCard}>
            <div style={styles.volumeHeader}>VOLUME SUMMARY</div>
            <div style={styles.volumeGrid}>
              <div style={styles.volumeStat}>
                <div style={styles.volumeValue}>{volume.exerciseCount}</div>
                <div style={styles.volumeLabel}>Exercises</div>
              </div>
              <div style={styles.volumeStat}>
                <div style={styles.volumeValue}>{volume.totalSets}</div>
                <div style={styles.volumeLabel}>Total Sets</div>
              </div>
              <div style={styles.volumeStat}>
                <div style={styles.volumeValue}>{volume.totalReps}</div>
                <div style={styles.volumeLabel}>Total Reps</div>
              </div>
              <div style={styles.volumeStat}>
                <div style={styles.volumeValue}>{formatTonnage(volume.estimatedTonnage)}</div>
                <div style={styles.volumeLabel}>Est. Tonnage</div>
              </div>
            </div>
          </div>
        )}

        {/* Muscle Map Preview */}
        {exercises.length > 0 && (
          <div
            style={styles.muscleMapCard}
            onClick={() => navigate(`/programs/${programId}/day/${dayNumber}/muscle-map`)}
          >
            <div style={styles.muscleMapHeader}>🔥 MUSCLE MAP</div>
            <div style={styles.muscleMapText}>
              {topMuscles.length > 0
                ? `Top activated: ${topMuscles.join(', ')}`
                : 'Add exercises to see activation'}
            </div>
            <span style={styles.muscleMapArrow}>›</span>
          </div>
        )}

        {/* Start Workout Button */}
        {exercises.length > 0 && (
          <button
            type="button"
            onClick={handleStartWorkout}
            style={styles.startWorkoutBtn}
          >
            START WORKOUT
          </button>
        )}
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
  backBtn: {
    background: 'none',
    border: 'none',
    color: '#FFFFFF',
    fontSize: 24,
    cursor: 'pointer',
    padding: '0 4px',
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1,
  },
  headerTitle: {
    fontWeight: 700,
    fontSize: 14,
    letterSpacing: 2,
    color: '#FFFFFF',
  },
  saveBtn: {
    background: 'none',
    border: 'none',
    fontSize: 18,
    cursor: 'pointer',
    padding: 4,
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: '0 20px',
  },
  nameInput: {
    width: '100%',
    background: 'transparent',
    border: 'none',
    borderBottom: '1px solid #1A1A1A',
    padding: '12px 0',
    fontSize: 20,
    fontWeight: 700,
    fontFamily: 'Inter, sans-serif',
    color: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box',
    marginBottom: 12,
  },
  tagRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  tag: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: 1,
    padding: '4px 10px',
    borderRadius: 8,
    border: '1px solid',
  },
  durationStrip: {
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 12,
    padding: '10px 14px',
    marginBottom: 18,
  },
  durationText: {
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    color: '#888888',
  },
  exerciseList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 0,
    marginBottom: 14,
  },
  exerciseRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 12px',
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 14,
    marginBottom: 6,
  },
  supersetRow: {
    borderLeft: '2px solid rgba(229,56,59,0.19)',
    paddingLeft: 10,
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
  exerciseControls: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  setTypeBadge: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 700,
    padding: '3px 7px',
    borderRadius: 6,
    border: '1px solid',
    letterSpacing: 0.5,
  },
  reorderControls: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  reorderBtn: {
    background: 'none',
    border: 'none',
    color: '#555',
    fontSize: 10,
    cursor: 'pointer',
    padding: '0 2px',
    lineHeight: 1,
  },
  removeBtn: {
    background: 'none',
    border: 'none',
    color: '#444',
    fontSize: 10,
    cursor: 'pointer',
    padding: '2px 4px',
  },
  dragHandle: {
    color: '#333333',
    fontSize: 14,
    letterSpacing: -2,
    cursor: 'grab',
    userSelect: 'none',
    padding: '0 2px',
  },
  supersetConnector: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: '2px 0',
    margin: '0 20px',
  },
  supersetLine: {
    flex: 1,
    height: 1,
    background: 'rgba(229,56,59,0.2)',
  },
  supersetIcon: {
    fontSize: 12,
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 20px',
  },
  emptyText: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 15,
    fontWeight: 600,
    color: '#444444',
  },
  emptySubtext: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    color: '#333333',
    marginTop: 4,
  },
  addExerciseBtn: {
    width: '100%',
    padding: '14px 0',
    background: 'transparent',
    border: '2px dashed #1A1A1A',
    borderRadius: 14,
    color: '#E5383B',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: 1,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    marginBottom: 20,
  },
  volumeCard: {
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  volumeHeader: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 700,
    color: '#555555',
    letterSpacing: 2,
    marginBottom: 14,
  },
  volumeGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr 1fr',
    gap: 10,
  },
  volumeStat: {
    textAlign: 'center',
  },
  volumeValue: {
    fontFamily: 'var(--font-mono)',
    fontSize: 18,
    fontWeight: 700,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  volumeLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    color: '#555555',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  muscleMapCard: {
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 14,
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    position: 'relative',
  },
  muscleMapHeader: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    fontWeight: 700,
    color: '#E5383B',
    letterSpacing: 1,
    whiteSpace: 'nowrap',
  },
  muscleMapText: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    color: '#666666',
    flex: 1,
  },
  muscleMapArrow: {
    color: '#444444',
    fontSize: 18,
    fontWeight: 300,
    flexShrink: 0,
  },
  startWorkoutBtn: {
    width: '100%',
    padding: '16px 0',
    marginTop: 20,
    marginBottom: 20,
    background: '#22C55E',
    border: 'none',
    borderRadius: 14,
    color: '#000000',
    fontFamily: 'var(--font-mono)',
    fontSize: 15,
    fontWeight: 700,
    letterSpacing: 2,
    cursor: 'pointer',
    transition: 'opacity 0.15s',
  },
}

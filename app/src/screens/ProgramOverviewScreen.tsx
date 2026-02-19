import { useMemo, useCallback, useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import {
  calculateMuscleActivation,
  calculateDayVolume,
  updateProgram,
  saveProgramThunk,
} from '../store/slices/programSlice'
import { startWorkoutDirect } from '../store/slices/workoutSlice'
import type { MuscleGroup, ProgramDay, ProgramDayExercise, ProgramGoal, ProgramLevel } from '../types/program'
import type { WorkoutExercise } from '../types'

function formatMuscle(m: string): string {
  return m
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
}

function convertDayToWorkout(day: ProgramDay): WorkoutExercise[] {
  const SET_TYPE_MAP: Record<string, 'warmup' | 'working' | 'failure'> = { W: 'warmup', S: 'working', F: 'failure' }
  return [...day.exercises]
    .sort((a, b) => a.order_index - b.order_index)
    .map((entry: ProgramDayExercise, idx: number) => ({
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
}

const GOAL_OPTIONS: ProgramGoal[] = ['hypertrophy', 'strength', 'endurance', 'powerlifting', 'general']
const LEVEL_OPTIONS: ProgramLevel[] = ['beginner', 'intermediate', 'advanced']

export default function ProgramOverviewScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { programId } = useParams<{ programId: string }>()
  const program = useAppSelector(s =>
    s.program.programs.find(p => p.id === programId)
  )
  const [editMode, setEditMode] = useState(false)
  const [editName, setEditName] = useState(program?.name ?? '')
  const [editGoal, setEditGoal] = useState<ProgramGoal>(program?.goal ?? 'general')
  const [editLevel, setEditLevel] = useState<ProgramLevel>(program?.level ?? 'intermediate')

  useEffect(() => {
    if (program) {
      setEditName(program.name)
      setEditGoal(program.goal)
      setEditLevel(program.level)
    }
  }, [program?.id, program?.name, program?.goal, program?.level])

  const handleSaveEdit = useCallback(() => {
    if (!programId || !program) return
    dispatch(updateProgram({
      programId,
      updates: { name: editName.trim() || program.name, goal: editGoal, level: editLevel },
    }))
    dispatch(saveProgramThunk(programId) as any)
    setEditMode(false)
  }, [dispatch, programId, program, editName, editGoal, editLevel])

  const handleStartDay = useCallback((day: ProgramDay) => {
    if (day.exercises.length === 0) return
    const exercises = convertDayToWorkout(day)
    dispatch(startWorkoutDirect({ name: day.name || `Day ${day.day_number}`, exercises }))
    navigate('/workout/warmup')
  }, [dispatch, navigate])

  const totalExercises = useMemo(
    () => program?.days.reduce((sum, d) => sum + d.exercises.length, 0) ?? 0,
    [program]
  )

  const weeklySets = useMemo(
    () =>
      program?.days.reduce(
        (sum, d) =>
          sum + d.exercises.reduce((s, e) => s + e.sets_config.length, 0),
        0
      ) ?? 0,
    [program]
  )

  const weeklyActivation = useMemo(() => {
    if (!program) return []
    const allExercises = program.days.flatMap(d => d.exercises)
    return calculateMuscleActivation(allExercises)
  }, [program])

  const maxSets = useMemo(
    () => Math.max(...weeklyActivation.map(a => a.sets), 1),
    [weeklyActivation]
  )

  if (!program) {
    return (
      <div style={styles.container}>
        <header style={styles.header}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            style={styles.backBtn}
          >
            ‹
          </button>
          <span style={styles.headerTitle}>NOT FOUND</span>
          <div style={{ width: 36 }} />
        </header>
        <div style={styles.emptyMsg}>Program not found</div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      {/* ── Top Bar ──────────────────────────────────────── */}
      <header style={styles.header}>
        <button
          type="button"
          onClick={() => navigate(-1)}
          style={styles.backBtn}
        >
          ‹
        </button>
        <span style={styles.headerTitle}>
          {program.name.toUpperCase()}
        </span>
        <button
          type="button"
          onClick={() => editMode ? handleSaveEdit() : setEditMode(true)}
          style={styles.editBtn}
          title={editMode ? 'Save changes' : 'Edit program'}
        >
          {editMode ? '✓' : '✎'}
        </button>
      </header>

      <div style={styles.body}>
        {/* ── Program Summary Card ───────────────────────── */}
        <div style={styles.summaryCard}>
          {editMode ? (
            <>
              <input
                type="text"
                value={editName}
                onChange={e => setEditName(e.target.value)}
                placeholder="Program name"
                style={{ ...styles.summaryName, background: '#111', border: '1px solid #333', borderRadius: 8, padding: '8px 12px', width: '100%', boxSizing: 'border-box', marginBottom: 12 }}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 12 }}>
                <select
                  value={editGoal}
                  onChange={e => setEditGoal(e.target.value as ProgramGoal)}
                  style={{ ...styles.goalTag, cursor: 'pointer', border: '1px solid #333', padding: '6px 10px' }}
                >
                  {GOAL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                <select
                  value={editLevel}
                  onChange={e => setEditLevel(e.target.value as ProgramLevel)}
                  style={{ ...styles.levelTag, cursor: 'pointer', border: '1px solid #333', padding: '6px 10px' }}
                >
                  {LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </>
          ) : (
            <>
              <div style={styles.summaryName}>{program.name}</div>
              <div style={styles.tagRow}>
                <span style={styles.goalTag}>{program.goal}</span>
                <span style={styles.levelTag}>{program.level}</span>
              </div>
            </>
          )}
          <div style={styles.summaryStats}>
            {program.rotation_days}-day rotation · {totalExercises} total
            exercises · {weeklySets} weekly sets
          </div>
        </div>

        {/* ── Day Cards ──────────────────────────────────── */}
        {program.days.map(day => {
          const hasExercises = day.exercises.length > 0
          const vol = calculateDayVolume(day.exercises)

          const primaryMuscles = new Set<MuscleGroup>()
          const secondaryMuscles = new Set<MuscleGroup>()
          day.exercises.forEach(ex => {
            ex.exercise.primary_muscles.forEach(m => primaryMuscles.add(m))
            ex.exercise.secondary_muscles.forEach(m =>
              secondaryMuscles.add(m)
            )
          })
          primaryMuscles.forEach(m => secondaryMuscles.delete(m))

          const allMuscleNames = [
            ...Array.from(primaryMuscles),
            ...Array.from(secondaryMuscles),
          ]
            .map(formatMuscle)
            .join(', ')

          return (
            <div
              key={day.id}
              style={{
                ...styles.dayCard,
                borderLeftColor: hasExercises ? '#E5383B' : '#333',
              }}
              onClick={() =>
                navigate(`/programs/${programId}/day/${day.day_number}`)
              }
            >
              <div style={styles.dayCardInner}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      ...styles.dayLabel,
                      color: hasExercises ? '#E5383B' : '#555',
                    }}
                  >
                    DAY {day.day_number}
                  </div>
                  <div
                    style={{
                      ...styles.dayName,
                      color: hasExercises ? '#FFF' : '#888',
                    }}
                  >
                    {day.name}
                  </div>
                  {hasExercises && (
                    <div style={styles.dayMuscles}>{allMuscleNames}</div>
                  )}
                </div>
                {hasExercises && (
                  <div style={styles.dayRight}>
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); handleStartDay(day) }}
                      style={styles.startDayBtn}
                    >
                      ▶
                    </button>
                    <span style={styles.dayExCount}>
                      {vol.exerciseCount} ex
                    </span>
                    <span style={styles.daySetCount}>
                      {vol.totalSets} sets
                    </span>
                  </div>
                )}
              </div>

              {/* Muscle group mini-tags */}
              {hasExercises &&
                (primaryMuscles.size > 0 || secondaryMuscles.size > 0) && (
                  <div style={styles.muscleTags}>
                    {Array.from(primaryMuscles).map(m => (
                      <span key={m} style={styles.primaryTag}>
                        {formatMuscle(m)}
                      </span>
                    ))}
                    {Array.from(secondaryMuscles).map(m => (
                      <span key={m} style={styles.secondaryTag}>
                        {formatMuscle(m)}
                      </span>
                    ))}
                  </div>
                )}
            </div>
          )
        })}

        {/* ── Weekly Volume Distribution ─────────────────── */}
        {weeklyActivation.length > 0 && (
          <div style={styles.volumeCard}>
            <div style={styles.volumeHeader}>
              WEEKLY VOLUME DISTRIBUTION
            </div>
            <div style={styles.volumeGrid}>
              {weeklyActivation
                .filter(a => a.sets > 0)
                .map(a => {
                  const barColor =
                    a.sets >= 20
                      ? '#E5383B'
                      : a.sets >= 14
                      ? '#F59E0B'
                      : '#22C55E'
                  return (
                    <div key={a.muscle} style={styles.volumeItem}>
                      <div style={styles.volumeRowTop}>
                        <span style={styles.volumeMuscleName}>
                          {formatMuscle(a.muscle)}
                        </span>
                        <span style={styles.volumeSetCount}>
                          {a.sets}
                        </span>
                      </div>
                      <div style={styles.volumeBarTrack}>
                        <div
                          style={{
                            width: `${(a.sets / maxSets) * 100}%`,
                            height: 3,
                            borderRadius: 1.5,
                            background: barColor,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    background: '#000',
    paddingBottom: 40,
    animation: 'pageFadeIn 0.35s ease-out',
  },

  /* ── Top Bar ─────────────────────────────────────────── */
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    position: 'sticky',
    top: 0,
    zIndex: 10,
    background: '#000',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: '#FFF',
    fontSize: 24,
    cursor: 'pointer',
    padding: 0,
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Inter, sans-serif',
    fontWeight: 700,
    fontSize: 14,
    color: '#FFF',
    letterSpacing: 2,
  },
  editBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    color: '#FFF',
    fontSize: 16,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  body: {
    padding: '0 20px',
  },
  emptyMsg: {
    textAlign: 'center',
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    color: '#555',
    marginTop: 60,
  },

  /* ── Program Summary Card ────────────────────────────── */
  summaryCard: {
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    textAlign: 'center',
  },
  summaryName: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 20,
    fontWeight: 700,
    color: '#FFF',
    marginBottom: 6,
  },
  summaryStats: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#555',
    marginBottom: 12,
  },
  tagRow: {
    display: 'flex',
    justifyContent: 'center',
    gap: 8,
  },
  goalTag: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: 0.5,
    padding: '4px 10px',
    borderRadius: 6,
    background: '#E5383B20',
    color: '#E5383B',
  },
  levelTag: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: 0.5,
    padding: '4px 10px',
    borderRadius: 6,
    background: '#22C55E20',
    color: '#22C55E',
  },

  /* ── Day Cards ───────────────────────────────────────── */
  dayCard: {
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 14,
    borderLeft: '3px solid #333',
    padding: '14px 14px 12px',
    marginBottom: 10,
    cursor: 'pointer',
  },
  dayCardInner: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  dayLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    fontWeight: 700,
    letterSpacing: 1,
    marginBottom: 2,
  },
  dayName: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    fontWeight: 600,
    marginBottom: 2,
  },
  dayMuscles: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#555',
    marginTop: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  dayRight: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    flexShrink: 0,
    marginLeft: 12,
  },
  startDayBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: '#22C55E',
    border: 'none',
    color: '#000',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  dayExCount: {
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    color: '#888',
  },
  daySetCount: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#444',
  },

  /* ── Muscle Mini-Tags ────────────────────────────────── */
  muscleTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 8,
  },
  primaryTag: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    fontWeight: 600,
    padding: '2px 7px',
    borderRadius: 4,
    background: '#E5383B20',
    color: '#E5383B',
  },
  secondaryTag: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    fontWeight: 600,
    padding: '2px 7px',
    borderRadius: 4,
    background: '#F59E0B20',
    color: '#F59E0B',
  },

  /* ── Weekly Volume Distribution ──────────────────────── */
  volumeCard: {
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 16,
    padding: '16px 16px 12px',
    marginTop: 24,
  },
  volumeHeader: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    color: '#444',
    letterSpacing: 1.5,
    marginBottom: 14,
  },
  volumeGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 12,
  },
  volumeItem: {
    width: 'calc(50% - 6px)',
    minWidth: 0,
  },
  volumeRowTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 3,
  },
  volumeMuscleName: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    color: '#888',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  volumeSetCount: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    color: '#555',
    flexShrink: 0,
    marginLeft: 6,
  },
  volumeBarTrack: {
    height: 3,
    borderRadius: 1.5,
    background: '#111',
    overflow: 'hidden',
  },
}

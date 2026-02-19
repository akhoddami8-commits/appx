import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { useAISuggestion } from '../hooks/useAISuggestion'
import { updateCustomSplit, assignWorkoutToDay, startWorkoutDirect } from '../store/slices/workoutSlice'
import type { WorkoutExercise } from '../types'
import type { ProgramDayExercise } from '../types/program'

/* ─── Quick Label Options (fallback when no program) ─── */
const QUICK_LABELS = [
  { label: 'PUSH', desc: 'Chest, Shoulders, Triceps', icon: '💪' },
  { label: 'PULL', desc: 'Back, Biceps, Rear Delts', icon: '🏋️' },
  { label: 'LEGS', desc: 'Quads, Hamstrings, Glutes', icon: '🦵' },
  { label: 'UPPER', desc: 'Full Upper Body', icon: '💪' },
  { label: 'LOWER', desc: 'Full Lower Body', icon: '🦵' },
  { label: 'ARMS', desc: 'Biceps, Triceps, Forearms', icon: '💪' },
  { label: 'BACK', desc: 'Lats, Traps, Rhomboids', icon: '🏋️' },
  { label: 'CHEST', desc: 'Bench, Flys, Dips', icon: '💪' },
  { label: 'SHLDS', desc: 'Shoulders & Delts', icon: '💪' },
  { label: 'FULL', desc: 'Full Body Session', icon: '🏋️' },
  { label: 'CORE', desc: 'Abs & Stability', icon: '🧘' },
  { label: 'REST', desc: 'Recovery Day', icon: '😴' },
]

/* ─── Helpers ─── */

function splitLabel(name: string): string {
  const l = name.toLowerCase()
  if (l.includes('leg') || l.includes('squat')) return 'LEGS'
  if (l.includes('push') || l.includes('chest')) return 'PUSH'
  if (l.includes('pull') || l.includes('back') || l.includes('row')) return 'PULL'
  if (l.includes('upper')) return 'UPPER'
  if (l.includes('lower')) return 'LOWER'
  return name.split(' ')[0].toUpperCase().slice(0, 5)
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function relativeDay(dateStr: string): string {
  const d = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now.getTime() - d.getTime()) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return DAY_NAMES[d.getDay()]
  return `Last ${DAY_NAMES[d.getDay()]}`
}

function toMinutes(d?: number): number {
  if (!d) return 0
  return d > 300 ? Math.round(d / 60) : d
}

function mondayOfThisWeek(): Date {
  const now = new Date()
  const dow = now.getDay()
  const mon = new Date(now)
  mon.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1))
  mon.setHours(0, 0, 0, 0)
  return mon
}

export default function StrengthDashboardScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)
  const templates = useAppSelector(s => s.workout.templates)
  const customSplit = useAppSelector(s => s.workout.customSplit)

  const [editingDay, setEditingDay] = useState<number | null>(null)
  const activeProgram = useAppSelector(s => s.program.activeProgram)

  const recColor = recovery.overall >= 70 ? '#22C55E' : recovery.overall >= 35 ? '#F59E0B' : '#E5383B'

  const strengthWorkouts = useMemo(
    () => recentWorkouts.filter(w => w.type === 'strength' && w.status === 'completed'),
    [recentWorkouts],
  )

  const totalSessions = strengthWorkouts.length
  const weeklyAvg = useMemo(() => {
    if (strengthWorkouts.length < 2) return strengthWorkouts.length
    const ts = strengthWorkouts
      .map(w => new Date(w.completedAt || w.startedAt || '').getTime())
      .filter(t => !isNaN(t))
      .sort((a, b) => a - b)
    if (ts.length < 2) return strengthWorkouts.length
    const weeks = Math.max(1, (ts[ts.length - 1] - ts[0]) / 604_800_000)
    return Math.round(ts.length / weeks)
  }, [strengthWorkouts])

  /* 6-day split rotation — uses customSplit from Redux if set, else derives from templates */
  const split = useMemo(() => {
    const defaultLabels = templates.length > 0
      ? templates.map(t => splitLabel(t.name))
      : ['LEGS', 'PUSH', 'PULL']
    const rotation: string[] = []
    for (let i = 0; i < 6; i++) {
      const custom = customSplit[i]
      if (custom) {
        rotation.push(custom)
      } else {
        rotation.push(defaultLabels[i % defaultLabels.length])
      }
    }

    const week = mondayOfThisWeek()
    const thisWeekDone = strengthWorkouts.filter(w => {
      const d = new Date(w.completedAt || w.startedAt || '')
      return d >= week
    }).length

    return rotation.map((label, i) => ({
      day: i + 1,
      label,
      status: (i < thisWeekDone ? 'done' : i === thisWeekDone ? 'current' : 'upcoming') as 'done' | 'current' | 'upcoming',
    }))
  }, [templates, strengthWorkouts, customSplit])

  /* 3 most recent strength sessions */
  const recent = useMemo(() => {
    const src = strengthWorkouts.length > 0
      ? strengthWorkouts
      : recentWorkouts.filter(w => w.status === 'completed')
    return src.slice(0, 3).map(w => ({
      name: w.name,
      meta: `${relativeDay(w.completedAt || w.startedAt || '')} · ${toMinutes(w.duration)}m`,
      strain: `+${w.strainAdded.toFixed(1)}`,
    }))
  }, [strengthWorkouts, recentWorkouts])

  const currentSplit = split.find(s => s.status === 'current')
  const currentDayNum = currentSplit?.day ?? 1
  const currentDayLabel = currentSplit?.label ?? 'PUSH'
  const currentTemplate = templates.length > 0
    ? templates[(currentDayNum - 1) % templates.length]
    : null
  const suggestedName = currentTemplate ? currentTemplate.name : `${currentDayLabel} Day`
  const estDuration = currentTemplate?.estimatedDuration ?? 45

  const lastWorkout = strengthWorkouts[0]
  const lastDaysAgo = lastWorkout?.completedAt
    ? Math.max(0, Math.floor((Date.now() - new Date(lastWorkout.completedAt).getTime()) / 86_400_000))
    : null

  const aiSugg = useAISuggestion({
    screen: 'strength-dashboard',
    context: `Recovery: ${recovery.overall}%. Current split day: ${currentDayNum} ${currentDayLabel}. Recent: ${recent.map(r => r.name).join(', ')}.`,
    fallback: 'Volume reduced ~15% based on recovery. Keeping intensity, fewer sets.',
  })

  const allPrograms = useAppSelector(s => s.program.programs)
  const dayAssignments = useAppSelector(s => s.workout.dayAssignments)

  const handleStartDay = useCallback(() => {
    const dayIdx = currentDayNum - 1
    const assignment = dayAssignments[dayIdx]
    if (assignment) {
      const prog = allPrograms.find(p => p.id === assignment.programId)
      const day = prog?.days.find(d => d.id === assignment.programDayId)
      if (day && day.exercises.length > 0) {
        const SET_TYPE_MAP: Record<string, 'warmup' | 'working' | 'failure'> = { W: 'warmup', S: 'working', F: 'failure' }
        const exercises: WorkoutExercise[] = [...day.exercises]
          .sort((a: ProgramDayExercise, b: ProgramDayExercise) => a.order_index - b.order_index)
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
        dispatch(startWorkoutDirect({ name: day.name || `Day ${day.day_number}`, exercises }))
        navigate('/workout/warmup')
        return
      }
    }
    navigate('/workout/preview')
  }, [currentDayNum, dayAssignments, allPrograms, dispatch, navigate])

  const allProgramDays = useMemo(() => {
    const days: { programId: string; programName: string; dayId: string; dayName: string; focus: string; exerciseCount: number }[] = []
    for (const prog of allPrograms) {
      for (const day of prog.days) {
        days.push({
          programId: prog.id,
          programName: prog.name,
          dayId: day.id,
          dayName: day.name,
          focus: day.focus,
          exerciseCount: day.exercises.length,
        })
      }
    }
    if (activeProgram && !allPrograms.find(p => p.id === activeProgram.id)) {
      for (const day of activeProgram.days) {
        days.push({
          programId: activeProgram.id,
          programName: activeProgram.name,
          dayId: day.id,
          dayName: day.name,
          focus: day.focus,
          exerciseCount: day.exercises.length,
        })
      }
    }
    return days
  }, [allPrograms, activeProgram])

  function handleAssignWorkout(dayIndex: number, pd: typeof allProgramDays[0]) {
    const shortLabel = pd.dayName.split(' ')[0].toUpperCase().slice(0, 5)
    dispatch(assignWorkoutToDay({
      dayIndex,
      programId: pd.programId,
      programDayId: pd.dayId,
      dayName: pd.dayName,
      label: shortLabel,
    }))
    setEditingDay(null)
  }

  function handleQuickLabel(dayIndex: number, label: string) {
    dispatch(updateCustomSplit({ dayIndex, label }))
    setEditingDay(null)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      <style>{`
        @keyframes pageSlideInRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes heroGlow {
          0%, 100% { box-shadow: 0 0 8px rgba(229,56,59,0.15), 0 0 20px rgba(229,56,59,0.05); border-color: rgba(229,56,59,0.35); }
          50% { box-shadow: 0 0 16px rgba(229,56,59,0.3), 0 0 40px rgba(229,56,59,0.1); border-color: rgba(229,56,59,0.55); }
        }
        @keyframes fadeScaleIn { from { opacity: 0; transform: scale(0.95) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}</style>

      {/* Top bar */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>STRENGTH</span>
        <div style={{
          width: 28, height: 28, borderRadius: 8, background: '#0C0C0C', border: '1px solid #1A1A1A',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#888888" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </div>
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Stats line */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333', marginBottom: 14 }}>
          {totalSessions} sessions · {weeklyAvg}x/week
        </div>

        {/* Goal Card */}
        <div style={{
          ...C, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          borderColor: 'rgba(229,56,59,0.2)',
        }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>YOUR GOAL</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>315 lb squat · 225 lb bench</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: recColor }}>{recovery.overall}%</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 0.5 }}>RECOVERY</div>
          </div>
        </div>

        {/* Day Rotation Pills — CLICKABLE */}
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1 }}>WEEKLY SPLIT</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>Tap to customize</span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {split.map((d, i) => {
              const isDone = d.status === 'done'
              const isCurrent = d.status === 'current'
              const isEditing = editingDay === i
              return (
                <div
                  key={d.day}
                  onClick={() => setEditingDay(isEditing ? null : i)}
                  style={{
                    flex: 1, padding: '8px 0', borderRadius: 10, textAlign: 'center',
                    cursor: 'pointer', transition: 'all 0.15s', position: 'relative',
                    background: isEditing
                      ? 'rgba(229,56,59,0.15)'
                      : isDone ? 'rgba(34,197,94,0.06)' : isCurrent ? 'rgba(229,56,59,0.08)' : '#0C0C0C',
                    border: isEditing
                      ? '1px solid rgba(229,56,59,0.6)'
                      : isDone ? '1px solid rgba(34,197,94,0.2)' : isCurrent ? '1px solid rgba(229,56,59,0.3)' : '1px solid #1A1A1A',
                    animation: isCurrent && !isEditing ? 'heroGlow 2.5s ease-in-out infinite' : 'none',
                    transform: isEditing ? 'scale(1.05)' : 'scale(1)',
                  }}
                >
                  <div style={{
                    fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700,
                    color: isEditing ? '#E5383B' : isDone ? '#22C55E' : isCurrent ? '#E5383B' : '#333333',
                  }}>{d.day}</div>
                  <div style={{
                    fontSize: 10, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase',
                    color: isEditing ? '#E5383B' : isDone ? '#22C55E' : isCurrent ? '#E5383B' : '#333333',
                  }}>{d.label}</div>
                  {/* Assigned indicator — dot shows this day has a real workout */}
                  {dayAssignments[i] && !isDone && (
                    <div style={{
                      position: 'absolute', top: -3, right: -3,
                      width: 6, height: 6, borderRadius: '50%',
                      background: '#E5383B',
                      border: '1px solid #000',
                    }} />
                  )}
                  {/* Edit indicator */}
                  {isEditing && !dayAssignments[i] && (
                    <div style={{
                      position: 'absolute', top: -3, right: -3,
                      width: 8, height: 8, borderRadius: '50%',
                      background: '#E5383B',
                      border: '1.5px solid #000',
                      transition: 'all 0.15s',
                    }} />
                  )}
                </div>
              )
            })}
          </div>

          {/* Workout Assignment Dropdown */}
          {editingDay !== null && (
            <div style={{
              position: 'absolute', left: 0, right: 0, top: '100%', zIndex: 20,
              marginTop: 4, animation: 'fadeScaleIn 0.15s ease-out',
            }}>
              <div style={{
                background: '#0C0C0C', border: '1px solid #333', borderRadius: 14,
                padding: 8, maxHeight: 400, overflowY: 'auto',
                boxShadow: '0 8px 32px rgba(0,0,0,0.8)',
              }}>
                <div style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666',
                  letterSpacing: 1, padding: '6px 8px 4px', textTransform: 'uppercase',
                }}>
                  Day {editingDay + 1} — Assign Workout
                </div>

                {/* Program workouts */}
                {allProgramDays.length > 0 ? (
                  <>
                    <div style={{
                      fontFamily: 'var(--font-mono)', fontSize: 9, color: '#E5383B',
                      letterSpacing: 1, padding: '6px 8px 4px', textTransform: 'uppercase',
                    }}>Your Workouts</div>
                    {allProgramDays.map(pd => {
                      const assigned = dayAssignments[editingDay]
                      const isAssigned = assigned?.programDayId === pd.dayId
                      return (
                        <div
                          key={pd.dayId}
                          onClick={(e) => { e.stopPropagation(); handleAssignWorkout(editingDay, pd) }}
                          style={{
                            padding: '12px 10px', borderRadius: 10, cursor: 'pointer',
                            marginBottom: 4, transition: 'all 0.1s',
                            background: isAssigned ? 'rgba(229,56,59,0.12)' : 'rgba(255,255,255,0.02)',
                            border: isAssigned ? '1px solid rgba(229,56,59,0.4)' : '1px solid #1A1A1A',
                            display: 'flex', alignItems: 'center', gap: 10,
                          }}
                        >
                          <div style={{
                            width: 34, height: 34, borderRadius: 8,
                            background: isAssigned ? 'rgba(229,56,59,0.2)' : 'rgba(255,255,255,0.04)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 15, flexShrink: 0,
                          }}>🏋️</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontSize: 13, fontWeight: 700,
                              color: isAssigned ? '#E5383B' : '#FFFFFF',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            }}>{pd.dayName}</div>
                            <div style={{ fontSize: 10, color: '#555', marginTop: 1 }}>
                              {pd.focus}{pd.exerciseCount > 0 ? ` · ${pd.exerciseCount} exercises` : ''}
                            </div>
                          </div>
                          <div style={{
                            fontFamily: 'var(--font-mono)', fontSize: 9, color: '#333',
                            textAlign: 'right', flexShrink: 0,
                          }}>{pd.programName}</div>
                          {isAssigned && <span style={{ color: '#22C55E', fontSize: 14, flexShrink: 0 }}>✓</span>}
                        </div>
                      )
                    })}

                    {/* Edit program link */}
                    <div
                      onClick={(e) => { e.stopPropagation(); setEditingDay(null); navigate('/programs') }}
                      style={{
                        padding: '10px', borderRadius: 8, cursor: 'pointer', marginTop: 4,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        background: 'rgba(255,255,255,0.02)', border: '1px dashed #333',
                      }}
                    >
                      <span style={{ fontSize: 12 }}>+</span>
                      <span style={{ fontSize: 11, color: '#666' }}>Edit Programs</span>
                    </div>
                  </>
                ) : (
                  /* No programs — CTA to create */
                  <div
                    onClick={(e) => { e.stopPropagation(); setEditingDay(null); navigate('/programs') }}
                    style={{
                      padding: '16px 10px', borderRadius: 10, cursor: 'pointer',
                      margin: '4px 0 8px', textAlign: 'center',
                      background: 'linear-gradient(135deg, rgba(229,56,59,0.08), rgba(139,92,246,0.04))',
                      border: '1px solid rgba(229,56,59,0.25)',
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 6 }}>📋</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 4 }}>Create a Program</div>
                    <div style={{ fontSize: 11, color: '#666', lineHeight: 1.4 }}>
                      Build your workouts with exercises, sets & supersets — then assign them to days
                    </div>
                  </div>
                )}

                {/* Quick labels section */}
                <div style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9, color: '#444',
                  letterSpacing: 1, padding: '10px 8px 6px', textTransform: 'uppercase',
                  borderTop: '1px solid #1A1A1A', marginTop: 8,
                }}>
                  {allProgramDays.length > 0 ? 'Or quick-label' : 'Quick-assign a label'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                  {QUICK_LABELS.map(opt => {
                    const isSelected = split[editingDay].label === opt.label && !dayAssignments[editingDay]
                    return (
                      <div
                        key={opt.label}
                        onClick={(e) => { e.stopPropagation(); handleQuickLabel(editingDay, opt.label) }}
                        style={{
                          padding: '8px 10px', borderRadius: 10, cursor: 'pointer',
                          transition: 'all 0.1s',
                          background: isSelected ? 'rgba(229,56,59,0.12)' : 'rgba(255,255,255,0.02)',
                          border: isSelected ? '1px solid rgba(229,56,59,0.4)' : '1px solid #1A1A1A',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 13 }}>{opt.icon}</span>
                          <div>
                            <div style={{
                              fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700,
                              color: isSelected ? '#E5383B' : '#FFFFFF',
                            }}>{opt.label}</div>
                            <div style={{
                              fontSize: 9, color: '#555', marginTop: 1, lineHeight: 1.2,
                            }}>{opt.desc}</div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Backdrop to close picker */}
        {editingDay !== null && (
          <div
            onClick={() => setEditingDay(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 15, background: 'rgba(0,0,0,0.4)' }}
          />
        )}

        {/* AI Suggestion Card — GLOWING */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(229,56,59,0.06) 0%, #0C0C0C 100%)',
          border: '1px solid rgba(229,56,59,0.3)', borderRadius: 14, padding: 16, marginBottom: 16,
          animation: 'heroGlow 2.5s ease-in-out infinite', position: 'relative', zIndex: 1,
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>AI SUGGESTION</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#FFFFFF', marginBottom: 4 }}>Day {currentDayNum} — {suggestedName}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666666', marginBottom: 10 }}>
            {lastWorkout
              ? `Last: ${lastWorkout.name} · ${lastDaysAgo === 0 ? 'today' : lastDaysAgo === 1 ? 'yesterday' : `${lastDaysAgo} days ago`} / Next in rotation · adjusted for recovery`
              : 'Next in rotation · adjusted for recovery'}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, marginBottom: 10 }}>
            <span style={{ color: '#22C55E' }}>Recovery {recovery.overall}%</span>
            <span style={{ color: '#888888' }}> · ~{estDuration} min · </span>
            <span style={{ color: '#E5383B' }}>Est. +6-8</span>
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 10, marginBottom: 12,
            fontSize: 11, color: '#888888', lineHeight: 1.5,
          }} className={aiSugg.loading ? 'skeleton-shimmer' : ''}>
            💡 {aiSugg.text}
          </div>
          <button type="button" onClick={handleStartDay} style={{
            width: '100%', padding: '10px 0', borderRadius: 10, border: 'none',
            background: '#E5383B', color: '#FFFFFF', fontFamily: 'var(--font-mono)',
            fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer',
          }}>START DAY {currentDayNum}</button>
        </div>

        {/* Preferences */}
        <div style={{
          ...C, marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888888" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33" />
            </svg>
            <span style={{ fontSize: 13, color: '#888888' }}>Preferences</span>
          </div>
          <span style={{ color: '#333333', fontSize: 16 }}>›</span>
        </div>

        {/* Recent Sessions */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase' }}>RECENT SESSIONS</div>
        {recent.length === 0 && (
          <div style={{ textAlign: 'center', padding: 24, color: '#333', fontSize: 12 }}>
            No strength sessions yet. Start your first workout!
          </div>
        )}
        {recent.map((s, i) => (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '12px 0', borderBottom: i < recent.length - 1 ? '1px solid #111111' : 'none',
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#888888' }}>{s.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>{s.meta}</div>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#E5383B' }}>{s.strain}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const C: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16,
}
const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

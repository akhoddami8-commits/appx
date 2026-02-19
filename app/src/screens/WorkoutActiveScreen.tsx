import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import {
  logSet, tickElapsed, finishWorkoutThunk, fetchAISummary, setActiveExercise,
  addSetToExercise, removeSetFromExercise, addExerciseToWorkout,
  addDropSet, updateSetType,
  updateCompletedSetWeight, updateCompletedSetReps, redoSet,
  linkExercises, unlinkExercise,
} from '../store/slices/workoutSlice'
import { addStrain } from '../store/slices/recoverySlice'
import AddExerciseMenu from '../components/AddExerciseMenu'

/* ═══ HR Zones ═══ */
const HR_ZONES = [
  { zone: 1, label: 'REST',     min: 0,   max: 114, color: '#333333', throb: 0 },
  { zone: 2, label: 'FAT BURN', min: 114, max: 133, color: '#22C55E', throb: 1.8 },
  { zone: 3, label: 'CARDIO',   min: 133, max: 152, color: '#F59E0B', throb: 1.2 },
  { zone: 4, label: 'HARD',     min: 152, max: 171, color: '#E5383B', throb: 0.7 },
  { zone: 5, label: 'MAX',      min: 171, max: 220, color: '#E5383B', throb: 0.4 },
]
function getZone(hr: number) { return HR_ZONES.find(z => hr >= z.min && hr < z.max) ?? HR_ZONES[0] }
function fmt(s: number) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }

/** Real strain from volume (weight × reps), normalized to fitness level. */
function computeStrainFromSet(weight: number, reps: number, bodyScore: number): number {
  const volume = weight * reps
  const baseStrain = 0.2 + Math.min(0.6, volume / 2500)
  const fitnessFactor = 1 + (100 - Math.max(20, bodyScore)) / 200
  return Math.min(1.2, baseStrain * fitnessFactor)
}

const SET_TYPE_DISPLAY: Record<string, { l: string; c: string }> = {
  warmup: { l: 'W', c: '#F59E0B' },
  working: { l: 'S', c: '#22C55E' },
  dropset: { l: 'D', c: '#8B5CF6' },
  failure: { l: 'F', c: '#E5383B' },
}

/* ═══ Main ═══ */
export default function WorkoutActiveScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()

  const workout   = useAppSelector(s => s.workout.activeWorkout)
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)
  const bodyScore = useAppSelector(s => s.recovery.bodyScore)
  const exercises = workout?.exercises ?? []
  const currentIdx = useAppSelector(s => s.workout.currentExerciseIndex)
  const elapsed   = useAppSelector(s => s.workout.elapsedSeconds)

  // Phase state machine: READY → TUT → REST → READY ...
  type Phase = 'ready' | 'tut' | 'rest'
  const [phase, setPhase] = useState<Phase>('ready')
  const [tutTime, setTutTime] = useState(0)
  const [restTime, setRestTime] = useState(0)

  // HR simulation
  const [hr, setHr] = useState(72)
  const [hrHistory, setHrHistory] = useState<number[]>(Array(50).fill(72))
  const [hrBaseline] = useState(72)
  const [hrRecovered, setHrRecovered] = useState(false)

  // UI state
  const [showPicker, setShowPicker] = useState(false)
  const [prFlash, setPrFlash] = useState<string | null>(null)
  const [editingCell, setEditingCell] = useState<{ exIdx: number; sIdx: number; field: 'weight' | 'reps' } | null>(null)
  const [editValue, setEditValue] = useState('')
  const [typeMenu, setTypeMenu] = useState<{ exIdx: number; sIdx: number } | null>(null)
  const [closingIdx, setClosingIdx] = useState<number | null>(null)
  const [openingIdx, setOpeningIdx] = useState<number | null>(null)

  const currentExercise = exercises[currentIdx]
  const completedSets = currentExercise?.sets.filter(s => s.completed).length ?? 0
  const totalSets = currentExercise?.sets.length ?? 0
  const currentSetNum = completedSets + 1
  const zone = getZone(hr)

  const totalVolume = useMemo(() => {
    let v = 0; exercises.forEach(ex => ex.sets.filter(s => s.completed).forEach(s => { v += s.weight * s.reps })); return v
  }, [exercises, completedSets])
  const totalSetsAll = useMemo(() => {
    let c = 0, t = 0; exercises.forEach(ex => { t += ex.sets.length; c += ex.sets.filter(s => s.completed).length }); return { c, t }
  }, [exercises, completedSets])

  /** Last completed set per exercise from workout history (most recent first) */
  const lastSetByExercise = useMemo(() => {
    const map = new Map<string, { weight: number; reps: number; date: string }>()
    const completed = [...recentWorkouts].filter(w => w.status === 'completed')
      .sort((a, b) => new Date(b.completedAt || b.startedAt || 0).getTime() - new Date(a.completedAt || a.startedAt || 0).getTime())
    for (const w of completed) {
      const dateStr = (w.completedAt || w.startedAt || '').split('T')[0]
      for (const ex of w.exercises) {
        const eid = ex.exerciseId || ex.exercise?.id
        if (!eid || map.has(eid)) continue
        const completedSets = ex.sets.filter(s => s.completed && s.weight != null && s.reps != null)
        const lastSet = completedSets[completedSets.length - 1]
        if (lastSet) map.set(eid, { weight: lastSet.weight!, reps: lastSet.reps!, date: dateStr })
      }
    }
    return map
  }, [recentWorkouts])

  // ── Elapsed timer ──
  useEffect(() => {
    const t = setInterval(() => dispatch(tickElapsed()), 1000)
    return () => clearInterval(t)
  }, [dispatch])

  // ── TUT timer (counting UP while lifting) ──
  useEffect(() => {
    if (phase !== 'tut') return
    const t = setInterval(() => {
      setTutTime(p => p + 1)
      setHr(prev => {
        const next = Math.min(190, prev + Math.random() * 4 + 1)
        setHrHistory(h => [...h.slice(1), next])
        return Math.round(next)
      })
    }, 1000)
    return () => clearInterval(t)
  }, [phase])

  // ── REST timer (counting UP, monitoring HR recovery) ──
  useEffect(() => {
    if (phase !== 'rest') return
    setHrRecovered(false)
    const t = setInterval(() => {
      setRestTime(p => p + 1)
      setHr(prev => {
        const next = Math.max(60, prev - (Math.random() * 3 + 0.5))
        setHrHistory(h => [...h.slice(1), next])
        if (next <= hrBaseline + 15) setHrRecovered(true)
        return Math.round(next)
      })
    }, 1000)
    return () => clearInterval(t)
  }, [phase, hrBaseline])

  // ── Superset group helpers ──
  function getSupersetGroup(exIdx: number): number[] {
    if (!exercises[exIdx]) return [exIdx]
    const order = exercises[exIdx].order
    const group: number[] = []
    let start = exIdx
    while (start > 0 && exercises[start - 1].order === order) start--
    let end = exIdx
    while (end < exercises.length - 1 && exercises[end + 1].order === order) end++
    for (let i = start; i <= end; i++) group.push(i)
    return group
  }

  function getNextInSuperset(exIdx: number): number | null {
    const group = getSupersetGroup(exIdx)
    if (group.length <= 1) return null
    const posInGroup = group.indexOf(exIdx)
    if (posInGroup < group.length - 1) return group[posInGroup + 1]
    return null
  }

  // ── Phase handlers ──
  function handleGo() {
    setPhase('tut'); setTutTime(0); setHrRecovered(false)
  }

  function handleDone() {
    const curSet = currentExercise?.sets[completedSets]
    const w = curSet?.weight ?? 185
    const r = curSet?.reps ?? 8
    const strainDelta = computeStrainFromSet(w, r, bodyScore || 70)
    dispatch(logSet({ weight: w, reps: r, strainDelta }))
    dispatch(addStrain(strainDelta))
    if (Math.random() > 0.85) {
      setPrFlash(`Rep PR — ${currentExercise?.exercise.name}`)
      setTimeout(() => setPrFlash(null), 4000)
    }

    const wasLastSet = completedSets + 1 >= totalSets

    if (!wasLastSet) {
      // More sets to go — rest, next set loads automatically
      setPhase('rest'); setRestTime(0)
    } else {
      // All sets done — animate out and move on
      const nextInGroup = getNextInSuperset(currentIdx)
      if (nextInGroup !== null) {
        animateSwitch(nextInGroup, 'ready')
      } else {
        const group = getSupersetGroup(currentIdx)
        if (group.length > 1) {
          animateSwitch(group[0], 'rest')
        } else if (currentIdx < exercises.length - 1) {
          animateSwitch(currentIdx + 1, 'rest')
        } else {
          setPhase('rest'); setRestTime(0)
        }
      }
    }
  }

  function animateSwitch(toIdx: number, nextPhase: 'ready' | 'rest') {
    setClosingIdx(currentIdx)
    setOpeningIdx(toIdx)
    setTimeout(() => {
      dispatch(setActiveExercise(toIdx))
      if (nextPhase === 'ready') { setPhase('ready'); setTutTime(0) }
      else { setPhase('rest'); setRestTime(0) }
      setTimeout(() => { setClosingIdx(null); setOpeningIdx(null) }, 350)
    }, 300)
  }

  function handleRestDone() {
    setPhase('ready')
  }

  async function handleFinish() {
    await dispatch(finishWorkoutThunk() as any)
    dispatch(fetchAISummary() as any)
    navigate('/post-workout')
  }

  // ── Set type dropdown ──
  function selectSetType(exIndex: number, setIndex: number, type: 'warmup' | 'working' | 'dropset' | 'failure') {
    dispatch(updateSetType({ exerciseIndex: exIndex, setIndex, type }))
    setTypeMenu(null)
  }

  // ── Superset: chain link toggle ──
  function handleChainToggle(topIdx: number) {
    const bottomIdx = topIdx + 1
    if (bottomIdx >= exercises.length) return
    const isLinked = exercises[topIdx].order === exercises[bottomIdx].order
    if (isLinked) dispatch(unlinkExercise(bottomIdx))
    else dispatch(linkExercises({ indexA: topIdx, indexB: bottomIdx }))
  }

  // ── Ring drawing ──
  const ringSize = 100, ringStroke = 5
  const ringR = (ringSize - ringStroke) / 2
  const ringCirc = 2 * Math.PI * ringR

  // TUT fill: logarithmic curve
  const TUT_MAX = 60
  const tutFill = phase === 'tut'
    ? Math.min(1, Math.log(1 + tutTime * 3) / Math.log(1 + TUT_MAX * 3))
    : 0
  const tutOffset = ringCirc - tutFill * ringCirc

  if (!workout) {
    return (
      <div style={{ minHeight: '100vh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: '#888' }}>
          <p>No active workout</p>
          <button type="button" onClick={() => navigate('/train')} style={{ marginTop: 12, padding: '8px 20px', background: '#1A1A1A', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer' }}>Back to Train</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}
      onClick={() => { setTypeMenu(null) }}
    >
      <style>{`
        @keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes heroGlow { 0%, 100% { box-shadow: 0 0 12px rgba(229,56,59,0.15); } 50% { box-shadow: 0 0 30px rgba(229,56,59,0.3); } }
        @keyframes prPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
        @keyframes hrThrob {
          0%, 100% { box-shadow: 0 0 8px currentColor; }
          50% { box-shadow: 0 0 20px currentColor; }
        }
        @keyframes readyPulse {
          0%, 100% { box-shadow: 0 0 8px rgba(34,197,94,0.15); border-color: rgba(34,197,94,0.4); }
          50% { box-shadow: 0 0 20px rgba(34,197,94,0.35); border-color: rgba(34,197,94,0.7); }
        }
        @keyframes cardClose {
          0% { opacity: 1; max-height: 600px; transform: scale(1); }
          100% { opacity: 0; max-height: 60px; transform: scale(0.96) translateY(-8px); }
        }
        @keyframes cardOpen {
          0% { opacity: 0; max-height: 60px; transform: scale(0.96) translateY(8px); }
          100% { opacity: 1; max-height: 600px; transform: scale(1) translateY(0); }
        }
      `}</style>

      {/* ── Top Bar ── */}
      <div style={{
        padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        borderBottom: '1px solid #111',
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', letterSpacing: 2, fontWeight: 600 }}>TRAINING</div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{workout.name}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700 }}>{fmt(elapsed)}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>
            {totalSetsAll.c}/{totalSetsAll.t} sets · {totalVolume.toLocaleString()} lb
          </div>
        </div>
      </div>

      {/* ── State Cycle Annotation ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px 20px 0' }}>
        {(['ready', 'tut', 'rest'] as Phase[]).map((p, i) => {
          const isActive = p === phase
          const c = p === 'ready' ? '#22C55E' : p === 'tut' ? '#E5383B' : '#F59E0B'
          return (
            <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {i > 0 && <span style={{ color: '#222', fontSize: 10 }}>→</span>}
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 4,
                border: isActive ? `1px solid ${c}40` : '1px solid transparent',
                color: isActive ? c : '#333333',
              }}>{p.toUpperCase()}</span>
              {isActive && <span style={{ fontSize: 10, color: c }}>←</span>}
            </div>
          )
        })}
      </div>

      <div style={{ padding: '12px 20px' }}>
        {/* ── Exercise Cards ── */}
        {exercises.map((ex, exIdx) => {
          const isActive = exIdx === currentIdx
          const exCompleted = ex.sets.filter(s => s.completed).length
          const exTotal = ex.sets.length

          const isLinkedToNext = exIdx < exercises.length - 1 && exercises[exIdx].order === exercises[exIdx + 1].order
          const isLinkedFromPrev = exIdx > 0 && exercises[exIdx].order === exercises[exIdx - 1].order
          const isClosing = closingIdx === exIdx
          const isOpening = openingIdx === exIdx

          return (
            <div key={ex.id} style={{
              animation: isClosing ? 'cardClose 0.3s ease-in forwards'
                : isOpening ? 'cardOpen 0.35s ease-out forwards'
                : 'none',
              overflow: 'hidden',
            }}>
              {/* ── Chain link between exercises ── */}
              {exIdx > 0 && (
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  margin: isLinkedFromPrev ? '-1px 0' : '4px 0',
                  position: 'relative', zIndex: 2,
                }}>
                  {isLinkedFromPrev && <div style={{ width: 2, height: 14, background: 'rgba(96,165,250,0.5)' }} />}
                  <div
                    onClick={e => { e.stopPropagation(); handleChainToggle(exIdx - 1) }}
                    style={{
                      width: 32, height: 32, borderRadius: '50%', cursor: 'pointer',
                      background: '#0C0C0C',
                      border: isLinkedFromPrev ? '2px solid rgba(96,165,250,0.6)' : '2px solid #222',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'border-color 0.2s, box-shadow 0.2s',
                      boxShadow: isLinkedFromPrev ? '0 0 12px rgba(96,165,250,0.25)' : 'none',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                      stroke={isLinkedFromPrev ? '#60A5FA' : '#444'} strokeWidth="2.5" strokeLinecap="round">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </svg>
                  </div>
                  {isLinkedFromPrev && <div style={{ width: 2, height: 14, background: 'rgba(96,165,250,0.5)' }} />}
                </div>
              )}

              <div
                onClick={() => { if (!isActive) dispatch(setActiveExercise(exIdx)) }}
                style={{
                  background: '#0C0C0C',
                  border: isLinkedFromPrev || isLinkedToNext
                    ? '1px solid rgba(96,165,250,0.35)'
                    : isActive ? '1px solid rgba(229,56,59,0.3)' : '1px solid #1A1A1A',
                  borderRadius: isLinkedFromPrev && isLinkedToNext ? 0
                    : isLinkedFromPrev ? '0 0 14px 14px'
                    : isLinkedToNext ? '14px 14px 0 0'
                    : 14,
                  padding: 16, marginBottom: isLinkedToNext ? 0 : 8,
                  opacity: !isActive && exCompleted === exTotal && exTotal > 0 ? 0.4 : 1,
                  cursor: 'default',
                }}
              >
                {/* Exercise header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 17, fontWeight: 700, color: isActive ? '#FFFFFF' : '#888888' }}>{ex.exercise.name}</span>
                        {(isLinkedFromPrev || isLinkedToNext) && (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" style={{ opacity: 0.7 }}>
                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                          </svg>
                        )}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>
                        {ex.exercise.muscleGroups.join(' · ')}
                      </div>
                    </div>
                  </div>
                  <span style={{ color: '#444', fontSize: 18, cursor: 'pointer' }}>•••</span>
                </div>

                {/* LAST ghost row — real history or First time */}
                {(() => {
                  const eid = ex.exerciseId || ex.exercise?.id
                  const last = eid ? lastSetByExercise.get(eid) : null
                  return (
                    <div style={{
                      background: 'rgba(255,255,255,0.02)', border: '1px dashed #1A1A1A', borderRadius: 8,
                      padding: '8px 12px', marginBottom: 12,
                    }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333', letterSpacing: 1 }}>LAST</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', marginLeft: 8 }}>
                        {last
                          ? `${last.weight} × ${last.reps}${exTotal > 0 ? ` · ${exTotal} sets` : ''} · ${last.date ? new Date(last.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}`
                          : 'First time'}
                      </span>
                    </div>
                  )
                })()}

                {/* ═══ Active Exercise: TUT Ring + HR Box ═══ */}
                {isActive && (
                  <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                    {/* TUT / REST Ring — THE button */}
                    <div
                      onClick={() => {
                        if (phase === 'ready') handleGo()
                        else if (phase === 'tut') handleDone()
                        else if (phase === 'rest' && hrRecovered) { handleRestDone(); handleGo() }
                      }}
                      style={{
                        width: ringSize, height: ringSize, position: 'relative', flexShrink: 0,
                        cursor: (phase === 'ready' || phase === 'tut' || (phase === 'rest' && hrRecovered)) ? 'pointer' : 'default',
                      }}
                    >
                      <svg width={ringSize} height={ringSize}>
                        <circle cx={ringSize/2} cy={ringSize/2} r={ringR} fill="none" stroke="#1A1A1A" strokeWidth={ringStroke} />
                        <circle cx={ringSize/2} cy={ringSize/2} r={ringR} fill="none"
                          stroke={
                            phase === 'ready' ? '#22C55E'
                            : phase === 'tut' ? '#E5383B'
                            : hrRecovered ? '#22C55E' : '#E5383B'
                          }
                          strokeWidth={ringStroke}
                          strokeDasharray={`${ringCirc}`}
                          strokeDashoffset={
                            phase === 'ready' ? 0
                            : phase === 'tut' ? tutOffset
                            : 0
                          }
                          strokeLinecap="round"
                          transform={`rotate(-90 ${ringSize/2} ${ringSize/2})`}
                          style={{ transition: 'stroke-dashoffset 0.4s ease-out, stroke 0.3s' }}
                        />
                      </svg>
                      <div style={{
                        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        {phase === 'ready' && (
                          <>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 800, color: '#22C55E' }}>GO</div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', opacity: 0.7 }}>Set {currentSetNum}</div>
                          </>
                        )}
                        {phase === 'tut' && (
                          <>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: '#E5383B' }}>{fmt(tutTime)}</div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B' }}>DONE</div>
                          </>
                        )}
                        {phase === 'rest' && (
                          <>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: hrRecovered ? '#22C55E' : '#E5383B' }}>
                              {hrRecovered ? 'GO' : fmt(restTime)}
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: hrRecovered ? '#22C55E' : '#E5383B' }}>
                              {hrRecovered ? `Set ${currentSetNum}` : 'REST'}
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* HR Live Box */}
                    <div style={{
                      flex: 1, background: '#111111', border: `1px solid ${zone.color}30`, borderRadius: 12,
                      padding: '10px 14px', position: 'relative',
                      animation: zone.throb ? `hrThrob ${zone.throb}s ease-in-out infinite` : 'none',
                    }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: zone.color }}>{hr}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>
                        BPM{phase === 'rest' ? ' · recovering' : ''} · {zone.label}
                      </div>
                      <span style={{
                        position: 'absolute', top: 8, right: 10,
                        fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: zone.color,
                        background: `${zone.color}18`, border: `1px solid ${zone.color}30`, borderRadius: 4, padding: '2px 6px',
                      }}>Z{zone.zone}</span>
                      <svg width="100%" height="24" viewBox="0 0 200 24" preserveAspectRatio="none" style={{ marginTop: 4 }}>
                        <polyline fill="none"
                          stroke={phase === 'rest' ? '#22C55E' : zone.color}
                          strokeWidth="1.5"
                          points={hrHistory.map((v, i) => `${(i / 49) * 200},${24 - ((v - 60) / 130) * 24}`).join(' ')}
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {/* HR RECOVERED notification */}
                {isActive && phase === 'rest' && hrRecovered && (
                  <div style={{
                    background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 10,
                    padding: '10px 14px', marginBottom: 12, textAlign: 'center',
                    animation: 'readyPulse 2s ease-in-out infinite',
                  }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: '#22C55E' }}>
                      ✓ HR RECOVERED — YOU'RE READY
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>
                      ♥ {hr} bpm · Rested {fmt(restTime)}
                    </div>
                  </div>
                )}

                {isActive && phase === 'rest' && (
                  <button type="button" onClick={e => { e.stopPropagation(); handleRestDone(); handleGo() }} style={{
                    width: '100%', marginBottom: 12, padding: '10px 0', borderRadius: 10,
                    background: 'transparent', border: '1px solid #444', color: '#888',
                    fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  }}>Skip Rest</button>
                )}

                {/* PR Flash */}
                {isActive && prFlash && phase === 'rest' && (
                  <div style={{
                    background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 10,
                    padding: '12px 14px', marginBottom: 12, animation: 'prPulse 1.5s ease-in-out infinite',
                  }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: '#22C55E' }}>🏆 {prFlash}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginTop: 2 }}>New best this session</div>
                  </div>
                )}

                {/* ═══ Set Rows ═══ */}
                <div>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', padding: '0 4px', marginBottom: 4 }}>
                    <span style={{ ...colStyle, width: 28 }}>#</span>
                    <span style={{ ...colStyle, width: 28 }}></span>
                    <span style={{ ...colStyle, flex: 1 }}>WEIGHT</span>
                    <span style={{ ...colStyle, flex: 1 }}>REPS</span>
                    <span style={{ width: 24 }} />
                  </div>

                  {(() => {
                    let setNum = 0
                    const setNumbers = ex.sets.map(s => {
                      if (s.type === 'dropset') return null
                      setNum++; return setNum
                    })
                    return ex.sets.map((set, sIdx) => {
                      const isDone = set.completed
                      const isCurrent = isActive && sIdx === completedSets
                      const justDone = isActive && sIdx === completedSets - 1 && phase === 'rest'
                      const st = SET_TYPE_DISPLAY[set.type || 'working'] || SET_TYPE_DISPLAY.working
                      const isEditW = editingCell?.exIdx === exIdx && editingCell?.sIdx === sIdx && editingCell?.field === 'weight'
                      const isEditR = editingCell?.exIdx === exIdx && editingCell?.sIdx === sIdx && editingCell?.field === 'reps'
                      const isDropSet = set.type === 'dropset'
                      const showTypeMenu = typeMenu?.exIdx === exIdx && typeMenu?.sIdx === sIdx
                      const displayNum = setNumbers[sIdx]

                      return (
                        <div key={set.id} style={{
                          position: 'relative',
                          marginLeft: isDropSet ? 24 : 0,
                          marginBottom: 1,
                        }}>
                          <div style={{
                            display: 'flex', alignItems: 'center',
                            padding: isDropSet ? '5px 4px' : '8px 4px', borderRadius: 8,
                            background: justDone ? 'rgba(34,197,94,0.06)' : isCurrent ? 'rgba(255,255,255,0.03)' : 'transparent',
                            opacity: isDone && !isCurrent ? 0.6 : 1,
                          }}>
                            {isDropSet ? (
                              <span style={{ width: 32, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 2 }}>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#8B5CF6' }}>↳</span>
                                <span onClick={e => { e.stopPropagation(); setTypeMenu(showTypeMenu ? null : { exIdx, sIdx }) }}
                                  style={{
                                    fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, padding: '2px 4px', borderRadius: 4,
                                    background: `${st.c}18`, border: `1px solid ${st.c}30`, color: st.c, cursor: 'pointer',
                                  }}>{st.l}</span>
                              </span>
                            ) : (
                              <>
                                <span style={{ width: 28, flexShrink: 0, textAlign: 'center' }}>
                                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: justDone ? '#22C55E' : isCurrent ? '#FFFFFF' : '#666' }}>{displayNum}</span>
                                </span>
                                <span style={{ width: 28, flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
                                  <span onClick={e => { e.stopPropagation(); setTypeMenu(showTypeMenu ? null : { exIdx, sIdx }) }}
                                    style={{
                                      fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, padding: '3px 6px', borderRadius: 4,
                                      background: `${st.c}18`, border: `1px solid ${st.c}30`, color: st.c, cursor: 'pointer',
                                    }}>{st.l}</span>
                                </span>
                              </>
                            )}

                            {/* Weight — always editable */}
                            <span style={{ flex: 1, paddingLeft: 4 }}>
                              {isEditW ? (
                                <input type="number" autoFocus value={editValue}
                                  onChange={e => setEditValue(e.target.value)}
                                  onBlur={() => {
                                    const v = Number(editValue)
                                    if (v > 0) dispatch(updateCompletedSetWeight({ exerciseIndex: exIdx, setIndex: sIdx, weight: v }))
                                    setEditingCell(null)
                                  }}
                                  onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                                  style={inlineCellInput} />
                              ) : (
                                <span
                                  onClick={e => { e.stopPropagation(); setEditingCell({ exIdx, sIdx, field: 'weight' }); setEditValue(String(set.weight || '')) }}
                                  style={{
                                    fontFamily: 'var(--font-mono)', fontSize: isDropSet ? 13 : 16, fontWeight: 600,
                                    color: isDropSet ? '#aaa' : '#FFF', cursor: 'pointer',
                                  }}>{set.weight || '—'}</span>
                              )}
                            </span>

                            {/* Reps — always editable */}
                            <span style={{ flex: 1, paddingLeft: 4 }}>
                              {isEditR ? (
                                <input type="number" autoFocus value={editValue}
                                  onChange={e => setEditValue(e.target.value)}
                                  onBlur={() => {
                                    const v = Number(editValue)
                                    if (v > 0) dispatch(updateCompletedSetReps({ exerciseIndex: exIdx, setIndex: sIdx, reps: v }))
                                    setEditingCell(null)
                                  }}
                                  onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                                  style={inlineCellInput} />
                              ) : (
                                <span
                                  onClick={e => { e.stopPropagation(); setEditingCell({ exIdx, sIdx, field: 'reps' }); setEditValue(String(set.reps || '')) }}
                                  style={{
                                    fontFamily: 'var(--font-mono)', fontSize: isDropSet ? 13 : 16, fontWeight: 600,
                                    color: isDropSet ? '#aaa' : '#FFF', cursor: 'pointer',
                                  }}>{set.reps || '—'}</span>
                              )}
                            </span>

                            {/* Redo */}
                            <span
                              onClick={e => {
                                e.stopPropagation()
                                if (isDone) {
                                  dispatch(redoSet({ exerciseIndex: exIdx, setIndex: sIdx }))
                                  setPhase('ready'); setTutTime(0); setRestTime(0)
                                }
                              }}
                              style={{
                                width: 24, flexShrink: 0, textAlign: 'center',
                                fontSize: 12, color: isDone ? '#555' : 'transparent',
                                cursor: isDone ? 'pointer' : 'default',
                              }}
                            >{isDone ? '↺' : ''}</span>
                          </div>

                          {/* Type dropdown */}
                          {showTypeMenu && (
                            <div style={{
                              position: 'absolute', left: 28, top: '100%', zIndex: 30,
                              background: '#111', border: '1px solid #333', borderRadius: 10,
                              padding: 4, minWidth: 130, boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                            }}>
                              {([
                                { type: 'warmup' as const, label: 'Warm-up', c: '#F59E0B' },
                                { type: 'working' as const, label: 'Working Set', c: '#22C55E' },
                                { type: 'failure' as const, label: 'Failure', c: '#E5383B' },
                              ]).map(opt => (
                                <div key={opt.type}
                                  onClick={e => { e.stopPropagation(); selectSetType(exIdx, sIdx, opt.type) }}
                                  style={{
                                    padding: '8px 12px', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
                                    background: (set.type || 'working') === opt.type ? `${opt.c}12` : 'transparent',
                                  }}>
                                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: opt.c, flexShrink: 0 }} />
                                  <span style={{
                                    fontFamily: 'var(--font-mono)', fontSize: 11,
                                    color: (set.type || 'working') === opt.type ? opt.c : '#888',
                                    fontWeight: (set.type || 'working') === opt.type ? 700 : 400,
                                  }}>{opt.label}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Drop set actions */}
                          {isActive && !isDropSet && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingRight: 4, marginTop: -2, marginBottom: 1 }}>
                              <button type="button" onClick={e => { e.stopPropagation(); dispatch(addDropSet({ exerciseIndex: exIdx, afterSetIndex: sIdx })) }}
                                style={dropBtnStyle('#8B5CF6')}>+ DROP</button>
                            </div>
                          )}
                          {isDropSet && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingRight: 4, marginTop: -2, marginBottom: 1 }}>
                              <button type="button" onClick={e => { e.stopPropagation(); dispatch(removeSetFromExercise({ exerciseIndex: exIdx, setIndex: sIdx })) }}
                                style={dropBtnStyle('#E5383B')}>REMOVE</button>
                            </div>
                          )}
                        </div>
                      )
                    })
                  })()}

                  {/* Set controls */}
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button type="button" onClick={() => dispatch(addSetToExercise(exIdx))} style={setCtrl}>+ Set</button>
                    <button type="button" onClick={() => { if (ex.sets.length > 1) dispatch(removeSetFromExercise({ exerciseIndex: exIdx, setIndex: ex.sets.length - 1 })) }}
                      style={{ ...setCtrl, color: '#E5383B', borderColor: 'rgba(229,56,59,0.15)' }}>− Set</button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        {/* ── Add Exercise ── */}
        <div style={{ marginTop: 8 }}>
          <AddExerciseMenu onDirectory={() => setShowPicker(true)} />
        </div>

        {/* ── Bottom Controls ── */}
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button type="button" onClick={() => navigate('/train')} style={{
            flex: 1, padding: '12px 0', borderRadius: 12, background: 'transparent',
            border: '1px solid #1A1A1A', color: '#888888', fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}>Pause</button>
          <button type="button" onClick={handleFinish} style={{
            flex: 1, padding: '12px 0', borderRadius: 12, background: '#E5383B',
            border: 'none', color: '#FFFFFF', fontSize: 13, fontWeight: 700, cursor: 'pointer',
          }}>End Workout</button>
        </div>
      </div>

      {/* ── Exercise Picker Modal ── */}
      {showPicker && <ExercisePicker onClose={() => setShowPicker(false)} onAdd={id => { dispatch(addExerciseToWorkout(id)); setShowPicker(false) }} />}
    </div>
  )
}

/* ═══ Exercise Picker ═══ */
function ExercisePicker({ onClose, onAdd }: { onClose: () => void; onAdd: (id: string) => void }) {
  const allExercises = useAppSelector(s => s.workout.exercises)
  const [search, setSearch] = useState('')
  const filtered = search ? allExercises.filter(e => e.name.toLowerCase().includes(search.toLowerCase())) : allExercises

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: '#000000', overflowY: 'auto' }}>
      <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>ADD EXERCISE</span>
        <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: '#888', fontSize: 22, cursor: 'pointer' }}>✕</button>
      </div>
      <div style={{ padding: '0 20px' }}>
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
          style={{ ...inputStyle, width: '100%', marginBottom: 12, boxSizing: 'border-box' }} />
        {filtered.map(e => (
          <div key={e.id} onClick={() => onAdd(e.id)} style={{
            padding: '12px 0', borderBottom: '1px solid #111', cursor: 'pointer',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>{e.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>{e.muscleGroups.join(' · ')}</div>
            </div>
            <span style={{ color: '#333', fontSize: 18 }}>+</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ═══ Styles ═══ */
const inputStyle: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 8, padding: '10px 14px',
  fontFamily: 'var(--font-mono)', fontSize: 14, color: '#FFFFFF', outline: 'none',
}
const setCtrl: React.CSSProperties = {
  flex: 1, padding: '6px 0', borderRadius: 8, background: 'transparent',
  border: '1px solid #1A1A1A', color: '#555', fontFamily: 'var(--font-mono)',
  fontSize: 10, fontWeight: 600, cursor: 'pointer',
}
const inlineCellInput: React.CSSProperties = {
  background: '#111', border: '1px solid #E5383B', borderRadius: 8,
  padding: '4px 8px', fontFamily: 'var(--font-mono)', fontSize: 16,
  fontWeight: 600, color: '#FFFFFF', outline: 'none', boxSizing: 'border-box',
  width: '80%',
}
const colStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444',
  textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'left',
}
function dropBtnStyle(c: string): React.CSSProperties {
  return {
    background: 'transparent', border: `1px solid ${c}30`, borderRadius: 4,
    padding: '1px 8px', fontFamily: 'var(--font-mono)', fontSize: 10,
    fontWeight: 700, color: c, cursor: 'pointer', letterSpacing: 0.5,
  }
}

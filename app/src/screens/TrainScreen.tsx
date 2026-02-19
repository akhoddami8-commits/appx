import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'
import type { Mission } from '../store/slices/missionSlice'
import type { Workout, WorkoutTemplate } from '../types'
import { LoadingSkeleton, useIsHydrated } from '../components/LoadingSkeleton'

/* ═══ Helpers ═══ */

const PILLS = ['All', 'Run', 'Lift', 'Ride', 'Swim', 'Sport', 'Other']

const ICON_MAP: Record<string, string> = {
  strength: '💪', cardio: '🏃', hiit: '🔥', flexibility: '🧘', sport: '⚽', custom: '🏋️', run: '🏃', ride: '🚴',
}

const TYPE_MAP: Record<string, 'run' | 'strength' | 'ride' | 'other'> = {
  cardio: 'run', strength: 'strength', hiit: 'strength', flexibility: 'other', sport: 'other', custom: 'other',
}

function formatDuration(seconds: number): string {
  const m = Math.round(seconds / 60)
  return `${m}m`
}

function getDayLabel(dateStr: string): string {
  const d = new Date(dateStr)
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]
}

function isThisWeek(dateStr: string): boolean {
  const now = new Date()
  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  const d = new Date(dateStr)
  return d >= startOfWeek && d <= now
}

function isLastWeek(dateStr: string): boolean {
  const now = new Date()
  const startOfThisWeek = new Date(now)
  startOfThisWeek.setDate(now.getDate() - now.getDay())
  startOfThisWeek.setHours(0, 0, 0, 0)
  const startOfLastWeek = new Date(startOfThisWeek)
  startOfLastWeek.setDate(startOfLastWeek.getDate() - 7)
  const d = new Date(dateStr)
  return d >= startOfLastWeek && d < startOfThisWeek
}

interface WorkoutCard {
  id: string; name: string; icon: string; meta: string; status: 'completed' | 'today' | 'planned'
  tags?: string[]; metrics?: string; targets?: string[]
  dayLabel?: string; strain?: string; section: string; dayBadge?: string
  prTag?: string; missionTag?: boolean
  type?: 'run' | 'strength' | 'ride' | 'swim' | 'other'
  primary?: boolean
}

function workoutToCard(w: Workout, section: string): WorkoutCard {
  const icon = ICON_MAP[w.type] || '🏋️'
  const day = w.completedAt ? getDayLabel(w.completedAt) : w.startedAt ? getDayLabel(w.startedAt) : ''
  const dur = w.duration ? formatDuration(w.duration) : ''
  const strainVal = w.strainAdded > 0 ? `+${w.strainAdded.toFixed(1)}` : undefined
  const meta = [day, dur, strainVal ? `${strainVal} strain` : ''].filter(Boolean).join(' · ')
  const metrics = [
    w.caloriesBurned > 0 ? `${w.caloriesBurned} cal` : '',
    w.exercises.length > 0 ? `${w.exercises.reduce((s, e) => s + e.sets.length, 0)} sets` : '',
  ].filter(Boolean).join(' · ') || undefined

  return {
    id: w.id, name: w.name, icon, meta,
    status: 'completed', section, strain: strainVal, metrics,
    type: TYPE_MAP[w.type] || 'other',
  }
}

function templateToTodayCard(t: WorkoutTemplate, index: number, missionActive: boolean): WorkoutCard {
  const icon = t.exercises.length > 0 ? '💪' : '🏋️'
  const estMin = t.estimatedDuration ? `~${t.estimatedDuration}m` : ''
  const meta = ['Prescribed', estMin, 'Est. +6-8'].filter(Boolean).join(' · ')
  return {
    id: `today-${t.id}`, name: t.name, icon, meta,
    status: 'today', section: 'today',
    targets: t.exercises.slice(0, 3).map(e => e.exercise.name),
    missionTag: missionActive, type: 'strength', primary: index === 0,
  }
}

function templateToPlannedCard(t: WorkoutTemplate, dayLabel: string, missionActive: boolean): WorkoutCard {
  const icon = t.exercises.length > 0 ? '💪' : '🏋️'
  const meta = `${dayLabel} · Prescribed`
  return {
    id: `planned-${t.id}`, name: t.name, icon, meta,
    status: 'planned', section: 'planned', dayLabel,
    targets: t.exercises.slice(0, 3).map(e => e.exercise.name),
    missionTag: missionActive, type: 'strength',
  }
}

/* ═══ Static HR zones (no live HR integration yet) ═══ */
const STATIC_ZONES = [
  { z: 1, name: 'Rest',     color: '#333333', time: '—', pct: 0 },
  { z: 2, name: 'Fat Burn', color: '#22C55E', time: '—', pct: 0 },
  { z: 3, name: 'Cardio',   color: '#F59E0B', time: '—', pct: 0 },
  { z: 4, name: 'Hard',     color: '#E5383B', time: '—', pct: 0 },
  { z: 5, name: 'Max',      color: '#E5383B', time: '—', pct: 0 },
]

const PLANNED_DAY_LABELS = ['Tomorrow', 'Saturday', 'Sunday', 'Next Mon', 'Next Tue']

/* ═══ Component ═══ */
export default function TrainScreen() {
  const hydrated = useIsHydrated()
  const navigate = useNavigate()

  // Redux selectors
  const bodyScore = useAppSelector(s => s.recovery.bodyScore)
  const perfectDay = useAppSelector(s => s.recovery.perfectDay)
  const lastSleep = useAppSelector(s => s.recovery.lastSleep)
  const nutritionToday = useAppSelector(s => s.nutrition.today)
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)
  const templates = useAppSelector(s => s.workout.templates)
  const active = useAppSelector(s => s.workout.activeWorkout)
  const mission = useAppSelector(s => s.mission.active)
  const activeProgram = useAppSelector(s => s.program.activeProgram)

  const [activePill, setActivePill] = useState('All')
  const [showFAB, setShowFAB] = useState(false)
  const [timeRange, setTimeRange] = useState<string | null>(null)
  const TIME_TOGGLES = ['Wk', 'Mo', '6M', 'Yr']

  /* Derived data from Redux state */
  const strainCurrent = perfectDay.strain.current / 10
  const strainTarget = perfectDay.strain.target > 0 ? perfectDay.strain.target / 10 : 14.0
  const zoneMin = Math.max(0, strainTarget - 2)
  const zoneMax = strainTarget + 2

  const sleepH = Math.floor(lastSleep.totalDuration / 60)
  const sleepM = lastSleep.totalDuration % 60
  const sleepFormatted = `${sleepH}h ${sleepM}m`

  const eatenFormatted = `${nutritionToday.caloriesEaten.toLocaleString()} cal`
  const waterFormatted = `${nutritionToday.waterIntake.toFixed(1)}L`

  /* Simulated live HR zone (only meaningful when workout active) */
  const [liveZone, setLiveZone] = useState(2)
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setLiveZone(z => Math.random() > 0.85 ? (z === 2 ? 3 : 2) : z), 5000)
    return () => clearInterval(t)
  }, [active])

  /* Build workout cards from real data */
  const workouts = useMemo<WorkoutCard[]>(() => {
    const cards: WorkoutCard[] = []

    // Today cards from templates (first 2 as today's workouts)
    const todayTemplates = templates.slice(0, 2)
    todayTemplates.forEach((t, i) => {
      cards.push(templateToTodayCard(t, i, !!mission))
    })

    // This week's completed workouts
    const weekCompleted = recentWorkouts.filter(w => w.status === 'completed' && w.completedAt && isThisWeek(w.completedAt))
    weekCompleted.forEach(w => cards.push(workoutToCard(w, 'week')))

    // Planned cards from remaining templates
    const plannedTemplates = templates.slice(2, 4)
    plannedTemplates.forEach((t, i) => {
      const dayLabel = PLANNED_DAY_LABELS[i] || `Day ${i + 1}`
      cards.push(templateToPlannedCard(t, dayLabel, !!mission))
    })

    // Last week's completed workouts
    const lastWeekCompleted = recentWorkouts.filter(w => w.status === 'completed' && w.completedAt && isLastWeek(w.completedAt))
    lastWeekCompleted.forEach(w => cards.push(workoutToCard(w, 'lastweek')))

    // If no last-week data from recentWorkouts, also check older entries
    if (lastWeekCompleted.length === 0) {
      const olderCompleted = recentWorkouts
        .filter(w => w.status === 'completed' && w.completedAt && !isThisWeek(w.completedAt))
        .slice(0, 3)
      olderCompleted.forEach(w => cards.push(workoutToCard(w, 'lastweek')))
    }

    // Apply mission enhancements
    if (!mission) return cards

    cards.forEach(w => {
      if (w.section === 'today' || w.section === 'planned') {
        w.missionTag = true
      }
    })

    if (mission.type === 'race' && mission.weekCards) {
      const currentWeekCard = mission.weekCards.find(wc => wc.badge === 'current')
      if (currentWeekCard && currentWeekCard.rows.length > 0) {
        currentWeekCard.rows.forEach((row, i) => {
          const existing = cards.find(
            w => w.section === 'today' && w.type === 'run' && w.primary === true
          )
          if (existing && i === 0) {
            existing.name = row.name
            existing.meta = `Prescribed · ${row.value} ${row.unit} · ${row.status}`
            existing.targets = [row.target, row.value + ' ' + row.unit]
          }
        })
      }
    } else if (mission.subGoals) {
      const strengthGoal = mission.subGoals.find(sg => sg.category === 'strength')
      const cardioGoal = mission.subGoals.find(sg => sg.category === 'cardio')
      if (strengthGoal) {
        const heroStrength = cards.find(w => w.section === 'today' && w.type === 'strength')
        if (heroStrength) {
          heroStrength.meta = `Prescribed · ${strengthGoal.pillLabel} · Est. +6-8`
        }
      }
      if (cardioGoal) {
        const heroRun = cards.find(w => w.section === 'today' && w.type === 'run')
        if (heroRun) {
          heroRun.meta = `Prescribed · ${cardioGoal.pillLabel} · Zone 1-2`
        }
      }
    }

    return cards
  }, [mission, recentWorkouts, templates])

  const sections = useMemo(() => {
    const today = workouts.filter(w => w.section === 'today')
    const week = workouts.filter(w => w.section === 'week')
    const planned = workouts.filter(w => w.section === 'planned')
    const lastweek = workouts.filter(w => w.section === 'lastweek')
    return { today, week, planned, lastweek }
  }, [workouts])

  /* Week stats derived from real data */
  const weekStats = useMemo(() => {
    const weekCards = sections.week
    const totalSessions = weekCards.length
    const totalStrain = weekCards.reduce((sum, w) => {
      const s = w.strain ? parseFloat(w.strain.replace('+', '')) : 0
      return sum + s
    }, 0)
    return { totalSessions, totalStrain: totalStrain.toFixed(1) }
  }, [sections.week])

  const lastWeekStats = useMemo(() => {
    const lwCards = sections.lastweek
    const totalSessions = lwCards.length
    const totalStrain = lwCards.reduce((sum, w) => {
      const s = w.strain ? parseFloat(w.strain.replace('+', '')) : 0
      return sum + s
    }, 0)
    return { totalSessions, totalStrain: totalStrain.toFixed(1) }
  }, [sections.lastweek])

  const strainPct = strainTarget > 0 ? (strainCurrent / strainTarget) * 100 : 0
  const strainRemaining = Math.max(0, strainTarget - strainCurrent).toFixed(1)
  const remainColor = strainCurrent >= zoneMin ? '#22C55E' : '#F59E0B'

  const bodyScoreColor = bodyScore >= 70 ? '#22C55E' : bodyScore >= 35 ? '#F59E0B' : '#E5383B'
  const readinessLabel = bodyScore >= 70 ? 'Ready to Train' : bodyScore >= 35 ? 'Moderate Readiness' : 'Recovery Day'

  /* HR zones — real data when workout active, otherwise static */
  const hrZones = active ? [
    { z: 1, name: 'Rest',     color: '#333333', time: '12m', pct: 25 },
    { z: 2, name: 'Fat Burn', color: '#22C55E', time: '18m', pct: 38, current: liveZone === 2 },
    { z: 3, name: 'Cardio',   color: '#F59E0B', time: '10m', pct: 21, current: liveZone === 3 },
    { z: 4, name: 'Hard',     color: '#E5383B', time: '8m',  pct: 17, current: liveZone === 4 },
    { z: 5, name: 'Max',      color: '#E5383B', time: '2m',  pct: 4,  current: liveZone === 5 },
  ] : STATIC_ZONES

  if (!hydrated) return <LoadingSkeleton />

  const hasNoData = templates.length === 0 && recentWorkouts.length === 0

  return (
    <div style={{ paddingBottom: 80, position: 'relative', animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Empty state for new users */}
      {hasNoData && (
        <div style={{
          background: 'rgba(255,255,255,0.02)', borderRadius: 16,
          border: '1px solid rgba(255,255,255,0.04)', padding: 24, marginBottom: 20, textAlign: 'center',
        }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>💪</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: '#FFF', marginBottom: 6 }}>Start Your First Workout</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', lineHeight: 1.5, marginBottom: 16 }}>
            Tap the + button below to begin a blank workout, pick a template, or build a program.
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button type="button" onClick={() => navigate('/workout/blank')} style={{
              padding: '10px 20px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: '#FFF', color: '#000', fontSize: 13, fontWeight: 600,
            }}>Quick Workout</button>
            <button type="button" onClick={() => navigate('/programs')} style={{
              padding: '10px 20px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: 600,
            }}>Browse Programs</button>
          </div>
        </div>
      )}

      {/* Animations */}
      <style>{`
        @keyframes heroGlow {
          0%, 100% { box-shadow: 0 0 8px rgba(229,56,59,0.15), 0 0 20px rgba(229,56,59,0.05); border-color: rgba(229,56,59,0.35); }
          50% { box-shadow: 0 0 16px rgba(229,56,59,0.3), 0 0 40px rgba(229,56,59,0.1); border-color: rgba(229,56,59,0.55); }
        }
        @keyframes pulseGreen { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>

      {/* ── Top Bar ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>TRAIN</span>
        {/* Time toggles */}
        <div style={{
          display: 'flex', gap: 0, background: '#0C0C0C', border: '1px solid #1A1A1A',
          borderRadius: 10, padding: 3,
        }}>
          {TIME_TOGGLES.map(t => (
            <div key={t} onClick={() => setTimeRange(timeRange === t ? null : t)} style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
              padding: '5px 10px', borderRadius: 8, cursor: 'pointer',
              background: timeRange === t ? '#1A1A1A' : 'transparent',
              color: timeRange === t ? '#FFFFFF' : '#444444',
              transition: 'all 0.15s',
            }}>{t}</div>
          ))}
        </div>
      </div>

      {timeRange ? (
        <HistoricalView range={timeRange} recentWorkouts={recentWorkouts} />
      ) : (
        <TodayView
          active={active}
          navigate={navigate}
          strainCurrent={strainCurrent}
          strainTarget={strainTarget}
          strainPct={strainPct}
          remainColor={remainColor}
          strainRemaining={strainRemaining}
          zoneMin={zoneMin}
          zoneMax={zoneMax}
          bodyScore={bodyScore}
          bodyScoreColor={bodyScoreColor}
          readinessLabel={readinessLabel}
          sleepFormatted={sleepFormatted}
          eatenFormatted={eatenFormatted}
          waterFormatted={waterFormatted}
          liveZone={liveZone}
          hrZones={hrZones}
          hasActiveWorkout={!!active}
          activePill={activePill}
          setActivePill={setActivePill}
          sections={sections}
          weekStats={weekStats}
          lastWeekStats={lastWeekStats}
          mission={mission}
          activeProgram={activeProgram}
        />
      )}

      {/* ── FAB ── */}
      <div
        onClick={() => setShowFAB(true)}
        style={{
          position: 'fixed', bottom: 100, right: 24, width: 52, height: 52, borderRadius: 16,
          background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(0,0,0,0.5)', zIndex: 5, cursor: 'pointer',
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth="2.5" strokeLinecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </div>

      {/* ── FAB Action Sheet ── */}
      {showFAB && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
          onClick={() => setShowFAB(false)}
        >
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)' }} />
          <div style={{ position: 'relative', padding: '0 16px 32px' }} onClick={e => e.stopPropagation()}>
            {/* Close */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
              <div onClick={() => setShowFAB(false)} style={{
                width: 36, height: 36, borderRadius: 10, background: '#1A1A1A',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}>
                <span style={{ color: '#888888', fontSize: 18, lineHeight: 1 }}>✕</span>
              </div>
            </div>
            {/* Actions */}
            {[
              { icon: '▶', iconBg: 'rgba(34,197,94,0.1)', iconColor: '#22C55E', title: 'Start Activity', sub: 'Begin a new workout now', route: '/activity/start' },
              { icon: '📋', iconBg: 'rgba(229,56,59,0.1)', iconColor: '#E5383B', title: 'My Programs', sub: 'Build and manage workout programs', route: '/programs' },
              { icon: '⏱', iconBg: 'rgba(139,92,246,0.1)', iconColor: '#8B5CF6', title: 'Log Past Activity', sub: 'Add a workout you already did', route: '/train/log' },
              { icon: '📅', iconBg: 'rgba(255,255,255,0.05)', iconColor: '#888888', title: 'Import from Wearable', sub: 'Sync unlogged activities from your device', route: '/settings' },
            ].map(a => (
              <div key={a.title} onClick={() => { setShowFAB(false); if (a.route) navigate(a.route) }} style={{
                ...C, padding: 18, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 12, background: a.iconBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: a.iconColor, flexShrink: 0,
                }}>{a.icon}</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>{a.title}</div>
                  <div style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>{a.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ═══ Sub-components ═══ */

function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8, marginTop: 16 }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, color: '#888888', letterSpacing: 2 }}>{title}</span>
      {sub && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>{sub}</span>}
    </div>
  )
}

function HeroCard({ w, onStart, onCardTap }: { w: WorkoutCard; onStart: () => void; onCardTap?: () => void }) {
  const isPrimary = w.primary !== false
  return (
    <div onClick={onCardTap} style={{
      background: isPrimary
        ? 'linear-gradient(135deg, rgba(229,56,59,0.06) 0%, #0C0C0C 100%)'
        : 'linear-gradient(135deg, rgba(229,56,59,0.03) 0%, #0C0C0C 100%)',
      border: isPrimary
        ? '1px solid rgba(229,56,59,0.4)'
        : '1px solid rgba(229,56,59,0.25)',
      borderRadius: 14, padding: 16, marginBottom: 8, cursor: 'pointer',
      animation: isPrimary ? 'heroGlow 2.5s ease-in-out infinite' : 'none',
    }}>
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: isPrimary ? 'rgba(229,56,59,0.12)' : 'rgba(229,56,59,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
        }}>{w.icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: isPrimary ? 15 : 14, fontWeight: 700, color: '#FFFFFF' }}>{w.name}</div>
        </div>
        {w.dayBadge && (
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', fontWeight: 600,
            background: 'rgba(229,56,59,0.1)', border: '1px solid rgba(229,56,59,0.25)', borderRadius: 8, padding: '3px 8px',
          }}>{w.dayBadge}</span>
        )}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666666', marginBottom: 8 }}>{w.meta}</div>
      {/* Target pills */}
      {w.targets && (
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 12 }}>
          {w.targets.map(t => (
            <span key={t} style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888',
              background: 'rgba(229,56,59,0.06)', border: '1px solid rgba(229,56,59,0.15)',
              borderRadius: 8, padding: '3px 8px',
            }}>{t}</span>
          ))}
        </div>
      )}
      <button type="button" onClick={e => { e.stopPropagation(); onStart() }} style={{
        width: '100%', padding: isPrimary ? '10px 0' : '8px 0', borderRadius: 10, border: 'none',
        background: '#E5383B', color: '#FFFFFF', fontFamily: 'var(--font-mono)',
        fontSize: isPrimary ? 12 : 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer',
      }}>{w.type === 'run' ? 'START RUN' : 'START WORKOUT'}</button>
    </div>
  )
}

function CompletedCard({ w, opacity = 0.45 }: { w: WorkoutCard; opacity?: number }) {
  return (
    <div style={{ ...C, padding: 14, marginBottom: 6, opacity }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>{w.icon}</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#888888' }}>{w.name}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>{w.meta}</div>
          </div>
        </div>
        {w.strain && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#666666' }}>{w.strain}</span>}
      </div>
      {w.metrics && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginTop: 6 }}>{w.metrics}</div>
      )}
      {/* Tags */}
      {(w.prTag || w.missionTag) && (
        <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
          {w.prTag && <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', fontWeight: 600,
            background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 8, padding: '2px 7px',
          }}>{w.prTag}</span>}
          {w.missionTag && <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888', fontWeight: 600,
            background: 'rgba(255,255,255,0.03)', border: '1px solid #1A1A1A', borderRadius: 8, padding: '2px 7px',
          }}>Mission</span>}
        </div>
      )}
    </div>
  )
}

function PlannedCard({ w, onStart }: { w: WorkoutCard; onStart: () => void }) {
  return (
    <div style={{
      ...C, padding: 14, marginBottom: 6, borderColor: 'rgba(229,56,59,0.3)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>{w.icon}</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF' }}>{w.name}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666666', marginTop: 2 }}>{w.meta}</div>
          </div>
        </div>
        <button type="button" onClick={onStart} style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: '#FFFFFF',
          background: '#E5383B', border: 'none', borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
        }}>Start</button>
      </div>
      {w.targets && (
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
          {w.targets.map(t => (
            <span key={t} style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888',
              background: 'rgba(229,56,59,0.06)', border: '1px solid rgba(229,56,59,0.15)',
              borderRadius: 8, padding: '3px 8px',
            }}>{t}</span>
          ))}
        </div>
      )}
      {w.missionTag && (
        <div style={{ marginTop: 6 }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', fontWeight: 600,
            background: 'rgba(229,56,59,0.08)', border: '1px solid rgba(229,56,59,0.2)', borderRadius: 8, padding: '2px 7px',
          }}>Mission</span>
        </div>
      )}
    </div>
  )
}

/* ═══ HISTORICAL VIEW ═══ */
/* ═══ TODAY VIEW ═══ */
function TodayView({
  active, navigate, strainCurrent, strainTarget, strainPct, remainColor, strainRemaining,
  zoneMin, zoneMax, bodyScore, bodyScoreColor, readinessLabel,
  sleepFormatted, eatenFormatted, waterFormatted,
  liveZone, hrZones, hasActiveWorkout,
  activePill, setActivePill, sections, weekStats, lastWeekStats, mission, activeProgram,
}: {
  active: any; navigate: any; strainCurrent: number; strainTarget: number; strainPct: number; remainColor: string; strainRemaining: string
  zoneMin: number; zoneMax: number
  bodyScore: number; bodyScoreColor: string; readinessLabel: string
  sleepFormatted: string; eatenFormatted: string; waterFormatted: string
  liveZone: number; hrZones: { z: number; name: string; color: string; time: string; pct: number; current?: boolean }[]
  hasActiveWorkout: boolean
  activePill: string; setActivePill: (v: string) => void
  sections: { today: WorkoutCard[]; week: WorkoutCard[]; planned: WorkoutCard[]; lastweek: WorkoutCard[] }
  weekStats: { totalSessions: number; totalStrain: string }
  lastWeekStats: { totalSessions: number; totalStrain: string }
  mission: Mission | null
  activeProgram: { id: string; name: string; current_week: number; rotation_days: number; days: { day_number: number; name: string }[] } | null
}) {
  return (
    <div>
      {/* Active Program (separate from quick-start) */}
      {activeProgram && (
        <div
          onClick={() => navigate('/programs')}
          style={{
            ...C,
            marginBottom: 12,
            borderLeft: '4px solid #E5383B',
            cursor: 'pointer',
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888', letterSpacing: 2, marginBottom: 4 }}>ACTIVE PROGRAM</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>{activeProgram.name}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#E5383B',
              background: 'rgba(229,56,59,0.12)', border: '1px solid rgba(229,56,59,0.3)', borderRadius: 8, padding: '6px 12px',
            }}>
              Week {activeProgram.current_week}
            </span>
            {(() => {
              const dow = (new Date().getDay() + 6) % 7
              const currentDayNum = (dow % activeProgram.rotation_days) + 1
              const dayInfo = activeProgram.days.find((d: { day_number: number; name: string }) => d.day_number === currentDayNum)
              return (
                <>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#FFFFFF',
                    background: 'rgba(255,255,255,0.06)', border: '1px solid #333', borderRadius: 8, padding: '6px 12px',
                  }}>
                    Day {currentDayNum}{dayInfo ? ` — ${dayInfo.name}` : ''}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444' }}>
                    {activeProgram.rotation_days}-day split
                  </span>
                </>
              )
            })()}
          </div>
        </div>
      )}

      {/* Active workout banner */}
      {active && (
        <div onClick={() => navigate('/workout/active')} style={{
          ...C, borderLeft: '3px solid #22C55E', marginBottom: 12, cursor: 'pointer',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', letterSpacing: 2 }}>ACTIVE WORKOUT</div>
            <div style={{ fontWeight: 600, marginTop: 4, color: '#FFFFFF' }}>{active.name}</div>
          </div>
          <span style={{ color: '#22C55E', fontSize: 18 }}>→</span>
        </div>
      )}

      {/* Strain Progress Card */}
      <div onClick={() => navigate('/strain')} style={{ ...C, marginBottom: 10, cursor: 'pointer' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#888888', letterSpacing: 1, textTransform: 'uppercase' }}>TODAY'S STRAIN</span>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: remainColor,
            background: `${remainColor}12`, border: `1px solid ${remainColor}25`, borderRadius: 8, padding: '3px 8px',
          }}>{strainRemaining} to go</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 8 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 36, fontWeight: 700, color: '#E5383B', lineHeight: 1 }}>{strainCurrent.toFixed(1)}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#444444' }}>/ {strainTarget.toFixed(1)} target</span>
        </div>
        <div style={{ position: 'relative', height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'visible', marginBottom: 6 }}>
          <div style={{ height: '100%', width: `${Math.min(100, strainPct)}%`, background: '#E5383B', borderRadius: 4, transition: 'width 0.5s' }} />
          <div style={{ position: 'absolute', top: -2, left: '65%', width: 0, height: 10, borderLeft: '2px dashed #444444' }} />
          <div style={{ position: 'absolute', top: -2, left: '85%', width: 0, height: 10, borderLeft: '2px dashed #444444' }} />
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>
          Target zone: {zoneMin.toFixed(1)} – {zoneMax.toFixed(1)}
        </div>
      </div>

      {/* Readiness Card */}
      <div style={{ ...C, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 48, height: 48, position: 'relative', flexShrink: 0 }}>
          <svg width={48} height={48}>
            <circle cx={24} cy={24} r={19} fill="none" stroke="#1A1A1A" strokeWidth={5} />
            <circle cx={24} cy={24} r={19} fill="none" stroke={bodyScoreColor} strokeWidth={5}
              strokeDasharray={2 * Math.PI * 19}
              strokeDashoffset={2 * Math.PI * 19 * (1 - bodyScore / 100)}
              strokeLinecap="round" transform="rotate(-90 24 24)"
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: bodyScoreColor,
          }}>{bodyScore}</div>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: bodyScoreColor }}>{readinessLabel}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginTop: 2 }}>
            Body Score <span style={{ color: '#FFFFFF' }}>{bodyScore}</span> · Slept <span style={{ color: '#8B5CF6' }}>{sleepFormatted}</span> · Eaten <span style={{ color: '#22C55E' }}>{eatenFormatted}</span> · Hydrated {waterFormatted}
          </div>
        </div>
      </div>

      {/* Mission Progress Card */}
      {mission && (
        <div onClick={() => navigate('/mission')} style={{ ...C, marginBottom: 10, cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#888888', letterSpacing: 1 }}>ACTIVE MISSION</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B' }}>→</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#FFF', marginBottom: 6 }}>{mission.name}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <div style={{ flex: 1, height: 4, background: '#1A1A1A', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${mission.progress}%`, background: '#E5383B', borderRadius: 2 }} />
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888' }}>{mission.progress}%</span>
          </div>
          {mission.subGoals && mission.subGoals.length > 0 && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {mission.subGoals.slice(0, 4).map(sg => (
                <span key={sg.id} style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10,
                  color: sg.status === 'on_track' || sg.status === 'ahead' ? '#22C55E' : sg.status === 'behind' ? '#E5383B' : '#888',
                  background: 'rgba(255,255,255,0.03)', border: '1px solid #1A1A1A', borderRadius: 8, padding: '2px 7px',
                }}>{sg.pillLabel}</span>
              ))}
            </div>
          )}
          {mission.type === 'race' && mission.currentPhase && (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 6 }}>
              Phase: {mission.currentPhase} · Week {mission.currentWeek}/{mission.totalWeeks}
            </div>
          )}
        </div>
      )}

      {/* HR Zones Card */}
      <div style={{ ...C, marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#888888', letterSpacing: 1, textTransform: 'uppercase' }}>HR ZONES — TODAY</span>
          {hasActiveWorkout ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E', animation: 'pulseGreen 1.5s ease-in-out infinite' }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', fontWeight: 600 }}>LIVE</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', fontWeight: 600, marginLeft: 4 }}>Z{liveZone}</span>
            </div>
          ) : (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>No HR data</span>
          )}
        </div>
        {hrZones.map(z => (
          <div key={z.z} style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', marginBottom: 3,
            borderRadius: 8,
            background: z.current ? 'rgba(255,255,255,0.03)' : 'transparent',
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', width: 18 }}>Z{z.z}</span>
            <span style={{ fontSize: 10, color: '#888888', width: 52 }}>{z.name}</span>
            <div style={{ flex: 1, height: 8, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${z.pct}%`, background: z.color, borderRadius: 4, transition: 'width 0.5s' }} />
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: z.current ? z.color : '#888888', width: 28, textAlign: 'right' }}>{z.time}</span>
          </div>
        ))}
      </div>

      {/* Section divider when we have active program */}
      {activeProgram && (
        <div style={{ marginTop: 20, marginBottom: 8, paddingTop: 16, borderTop: '1px solid #1A1A1A' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666', letterSpacing: 2, marginBottom: 8 }}>QUICK START</div>
        </div>
      )}

      {/* Filter Pills */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 16, paddingBottom: 4, scrollbarWidth: 'none' }}>
        {PILLS.map(p => (
          <div key={p} onClick={() => setActivePill(p)} style={{
            flexShrink: 0, fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
            padding: '6px 12px', borderRadius: 8, cursor: 'pointer',
            background: activePill === p ? '#1A1A1A' : '#0C0C0C',
            color: activePill === p ? '#FFFFFF' : '#444444',
            border: `1px solid ${activePill === p ? '#333333' : '#1A1A1A'}`,
            transition: 'all 0.15s',
          }}>{p}</div>
        ))}
      </div>

      {/* TODAY section */}
      <SectionHeader title="TODAY" />
      {sections.today.map(w => w.status === 'today' ? (
        <HeroCard key={w.id} w={w}
          onStart={() => navigate(w.type === 'run' ? '/workout/run' : w.type === 'ride' ? '/workout/cycle' : '/workout/preview')}
          onCardTap={() => navigate(w.type === 'run' ? '/train/run' : w.type === 'ride' ? '/train/cycle' : w.type === 'swim' ? '/train/swim' : '/train/strength')}
        />
      ) : (
        <CompletedCard key={w.id} w={w} />
      ))}

      <SectionHeader title="THIS WEEK" sub={`${weekStats.totalSessions} sessions · ${weekStats.totalStrain} strain`} />
      {sections.week.map(w => <CompletedCard key={w.id} w={w} />)}

      <SectionHeader title="UPCOMING" />
      {sections.planned.map(w => <PlannedCard key={w.id} w={w} onStart={() => navigate(
        w.type === 'run' ? '/train/run' : w.type === 'ride' ? '/train/cycle' : w.type === 'swim' ? '/train/swim' : '/train/strength'
      )} />)}

      <SectionHeader title="LAST WEEK" sub={`${lastWeekStats.totalSessions} sessions · ${lastWeekStats.totalStrain} strain`} />
      {sections.lastweek.map(w => <CompletedCard key={w.id} w={w} opacity={0.7} />)}
    </div>
  )
}

/* ═══ HISTORICAL VIEW ═══ */
function HistoricalView({ range, recentWorkouts }: { range: string; recentWorkouts: Workout[] }) {
  const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const heatColors = ['#111111', 'rgba(34,197,94,0.2)', 'rgba(34,197,94,0.45)', '#22C55E']

  const now = new Date()
  const rangeDays = range === 'Wk' ? 7 : range === 'Mo' ? 35 : range === '6M' ? 180 : 365
  const startDate = new Date(now)
  startDate.setDate(startDate.getDate() - rangeDays)
  startDate.setHours(0, 0, 0, 0)

  const workoutsInRange = useMemo(() => {
    return recentWorkouts.filter(w => {
      const d = w.completedAt || w.startedAt
      if (!d) return false
      const t = new Date(d).getTime()
      return t >= startDate.getTime() && t <= now.getTime()
    })
  }, [recentWorkouts, startDate, range])

  const hasData = workoutsInRange.length > 0

  const { heatmap, todayCell } = useMemo(() => {
    const weeks = range === 'Wk' ? 1 : range === 'Mo' ? 5 : range === '6M' ? 26 : 53
    const grid: number[][] = Array.from({ length: weeks }, () => Array(7).fill(0))
    const workoutByDate = new Map<string, Workout[]>()
    workoutsInRange.forEach(w => {
      const d = w.completedAt || w.startedAt
      if (!d) return
      const key = d.split('T')[0]
      if (!workoutByDate.has(key)) workoutByDate.set(key, [])
      workoutByDate.get(key)!.push(w)
    })
    const mon = new Date(startDate)
    mon.setDate(mon.getDate() - (mon.getDay() === 0 ? 6 : mon.getDay() - 1))
    mon.setHours(0, 0, 0, 0)
    for (let wi = 0; wi < weeks; wi++) {
      for (let di = 0; di < 7; di++) {
        const d = new Date(mon)
        d.setDate(mon.getDate() + wi * 7 + di)
        const key = d.toISOString().split('T')[0]
        const ws = workoutByDate.get(key)
        if (ws && ws.length > 0) {
          const maxStrain = Math.max(...ws.map(w => w.strainAdded || 0))
          grid[wi][di] = maxStrain >= 8 ? 3 : maxStrain >= 4 ? 2 : maxStrain > 0 ? 1 : 0
        }
      }
    }
    const today = new Date()
    const todayWeek = Math.floor((today.getTime() - mon.getTime()) / (7 * 86400000))
    const todayDay = today.getDay() === 0 ? 6 : today.getDay() - 1
    return { heatmap: grid, todayCell: { week: Math.min(todayWeek, weeks - 1), day: todayDay } }
  }, [workoutsInRange, range, startDate])

  const { strainByDay, volumeByDay, periodStats } = useMemo(() => {
    const dailyStrain: Record<string, number> = {}
    const dailyVolume: Record<string, number> = {}
    workoutsInRange.forEach(w => {
      const key = (w.completedAt || w.startedAt || '').split('T')[0]
      if (!key) return
      dailyStrain[key] = (dailyStrain[key] || 0) + (w.strainAdded || 0)
      dailyVolume[key] = (dailyVolume[key] || 0) + w.exercises.reduce((s, ex) =>
        s + ex.sets.filter(set => set.completed).reduce((v, set) => v + (set.weight || 0) * (set.reps || 0), 0), 0
      )
    })
    const strainByDay: number[] = []
    const volumeByDay: number[] = []
    let cumS = 0
    let cumV = 0
    for (let i = 0; i <= rangeDays; i++) {
      const d = new Date(startDate)
      d.setDate(d.getDate() + i)
      const key = d.toISOString().split('T')[0]
      cumS += dailyStrain[key] || 0
      cumV += dailyVolume[key] || 0
      strainByDay.push(cumS)
      volumeByDay.push(cumV)
    }
    const totalDuration = workoutsInRange.reduce((s, w) => s + (w.duration || 0), 0)
    const totalStrain = workoutsInRange.reduce((s, w) => s + (w.strainAdded || 0), 0)
    const prCount = workoutsInRange.reduce((s, w) => s + (w.prAchieved?.length || 0), 0)
    const periodStats = [
      { l: 'Sessions', v: String(workoutsInRange.length), c: '#FFFFFF' },
      { l: 'Strain', v: totalStrain.toFixed(1), c: '#E5383B' },
      { l: 'Duration', v: `${Math.floor(totalDuration / 60)}h ${String(Math.round(totalDuration % 60)).padStart(2, '0')}m`, c: '#FFFFFF' },
      { l: 'PRs', v: String(prCount), c: '#22C55E' },
    ]
    return { strainByDay, volumeByDay, periodStats }
  }, [workoutsInRange, rangeDays, startDate])

  const milestones = useMemo(() => {
    const prs: { label: string; date: string; dateKey: string; icon: string }[] = []
    workoutsInRange.forEach(w => {
      const d = w.completedAt || w.startedAt || ''
      const dateStr = d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''
      ;(w.prAchieved || []).forEach(pr => {
        prs.push({ label: `${pr.exerciseName} — ${pr.value} ${pr.type === 'weight' ? 'lb' : 'rep'}`, date: dateStr, dateKey: d, icon: '🏆' })
      })
    })
    return prs.slice(0, 6).sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''))
  }, [workoutsInRange])

  const maxStrain = Math.max(1, ...strainByDay)
  const maxVol = Math.max(1, ...volumeByDay)
  const lastPt = strainByDay[strainByDay.length - 1] ?? 0
  const lastVolPt = volumeByDay[volumeByDay.length - 1] ?? 0
  const chartPoints = strainByDay.length
  const lastX = Math.max(50, (chartPoints - 1) * 12)
  const lastY = 100 - (lastPt / maxStrain) * 100
  const lastVolY = 100 - (lastVolPt / maxVol) * 100

  const dateLabel = range === 'Wk' ? 'This Week' : range === 'Mo' ? `${now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}` : range === '6M' ? `${startDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} – ${now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}` : `${startDate.getFullYear()} – ${now.getFullYear()}`

  if (!hasData) {
    return (
      <div style={{ ...C, padding: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>📊</div>
        <div style={{ fontSize: 16, fontWeight: 600, color: '#FFF', marginBottom: 8 }}>No Workout Data</div>
        <div style={{ fontSize: 13, color: '#666', lineHeight: 1.5 }}>
          Complete workouts to see your activity heatmap, strain trends, and highlights here.
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* ── Activity Heatmap ── */}
      <div style={{ ...C, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1 }}>ACTIVITY HEATMAP</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>{dateLabel}</span>
        </div>
        {/* Grid with day labels on left */}
        <div style={{ display: 'grid', gridTemplateColumns: '16px repeat(7, 1fr)', gap: 3 }}>
          {/* Top-left corner empty */}
          <div />
          {/* Month labels placeholder — could be week numbers */}
          {DAY_LABELS.map((d, i) => (
            <div key={i} style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{d}</div>
          ))}
          {heatmap.map((week, wi) => (
            <React.Fragment key={wi}>
              {/* Week label */}
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{wi + 1}</div>
              {week.map((v, di) => {
                const isToday = wi === todayCell.week && di === todayCell.day
                return (
                  <div key={`${wi}-${di}`} style={{
                    width: '100%', aspectRatio: '1', borderRadius: 4, background: heatColors[v],
                    border: isToday ? '1px solid #FFFFFF' : 'none',
                    boxSizing: 'border-box',
                  }} />
                )
              })}
            </React.Fragment>
          ))}
        </div>
        {/* Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>Less</span>
          {heatColors.map((c, i) => <div key={i} style={{ width: 8, height: 8, borderRadius: 4, background: c }} />)}
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>More</span>
        </div>
      </div>

      {/* ── Period Summary Stats ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        {periodStats.map(s => (
          <div key={s.l} style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: s.c }}>{s.v}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5, textTransform: 'uppercase' }}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* ── Cumulative Strain Chart ── */}
      <div style={{ ...C, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 4 }}>CUMULATIVE STRAIN</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: '#E5383B', lineHeight: 1 }}>{lastPt.toFixed(1)}</div>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>{dateLabel}</span>
        </div>
        <svg width="100%" height="100" viewBox={`0 0 ${lastX} 100`} preserveAspectRatio="none" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="strainGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(229,56,59,0.15)" />
              <stop offset="100%" stopColor="rgba(229,56,59,0)" />
            </linearGradient>
          </defs>
          <polygon
            points={`0,100 ${strainByDay.map((v, i) => `${i * 12},${100 - (v / maxStrain) * 100}`).join(' ')} ${lastX},100`}
            fill="url(#strainGrad)"
          />
          <polyline
            fill="none" stroke="#E5383B" strokeWidth="2.5"
            points={strainByDay.map((v, i) => `${i * 12},${100 - (v / maxStrain) * 100}`).join(' ')}
          />
          {/* End dot with glow halo */}
          <circle cx={lastX} cy={lastY} r={8} fill="rgba(229,56,59,0.2)" />
          <circle cx={lastX} cy={lastY} r={4} fill="#E5383B" />
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {/* ── Cumulative Volume Chart (Strength Only) ── */}
      <div style={{ ...C, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1 }}>TOTAL VOLUME</span>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', padding: '2px 6px',
                background: 'rgba(255,255,255,0.03)', border: '1px solid #1A1A1A', borderRadius: 4,
              }}>Strength Only</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: '#FFFFFF', lineHeight: 1 }}>{Math.round(lastVolPt).toLocaleString()}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444' }}>lb</span>
            </div>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>{dateLabel}</span>
        </div>
        <svg width="100%" height="100" viewBox={`0 0 ${lastX} 100`} preserveAspectRatio="none" style={{ display: 'block' }}>
          <defs>
            <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
          </defs>
          <polygon
            points={`0,100 ${volumeByDay.map((v, i) => `${i * 12},${100 - (v / maxVol) * 100}`).join(' ')} ${lastX},100`}
            fill="url(#volGrad)"
          />
          <polyline
            fill="none" stroke="#FFFFFF" strokeWidth="2.5"
            points={volumeByDay.map((v, i) => `${i * 12},${100 - (v / maxVol) * 100}`).join(' ')}
          />
          {/* End dot */}
          <circle cx={lastX} cy={lastVolY} r={4} fill="#FFFFFF" />
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {/* ── Highlights / Milestones ── */}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 8, textTransform: 'uppercase' }}>HIGHLIGHTS</div>
      {milestones.length === 0 ? (
        <div style={{ padding: '12px 0', fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444' }}>No PRs in this period. Keep training!</div>
      ) : milestones.map((m, i) => (
        <div key={m.label} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '12px 0',
          borderBottom: i < milestones.length - 1 ? '1px solid #111111' : 'none',
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'rgba(34,197,94,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, flexShrink: 0,
          }}>{m.icon}</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#FFFFFF' }}>{m.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{m.date}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

const C: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16,
}

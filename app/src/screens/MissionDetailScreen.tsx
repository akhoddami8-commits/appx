import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'
import type { SubGoal, MissionCategory, TrainingPhase, WeekCard } from '../store/slices/missionSlice'

/* ═══ Helpers ═══ */
function scoreColor(v: number) {
  if (v >= 70) return '#22C55E'
  if (v >= 35) return '#F59E0B'
  return '#E5383B'
}

function statusBadge(s: string): { label: string; color: string } {
  if (s === 'ahead') return { label: 'Ahead', color: '#22C55E' }
  if (s === 'on_track') return { label: 'On Track', color: '#22C55E' }
  if (s === 'behind') return { label: 'Behind', color: '#F59E0B' }
  return { label: 'Missed', color: '#E5383B' }
}

const catColor: Record<MissionCategory, string> = {
  nutrition: '#22C55E',
  cardio: '#E5383B',
  strength: '#E5383B',
  sleep: '#8B5CF6',
}

const catLabel: Record<MissionCategory, string> = {
  nutrition: 'NUTRITION',
  cardio: 'CARDIO',
  strength: 'STRENGTH',
  sleep: 'SLEEP',
}

/* ═══ Weight Trend Chart ═══ */
function WeightChart({ actual, projected, target, startLabel, endLabel }: {
  actual: { date: string; value: number }[]
  projected: { date: string; value: number }[]
  target: number
  startLabel: string
  endLabel: string
}) {
  const allVals = [...actual.map(d => d.value), ...projected.map(d => d.value), target]
  const mn = Math.min(...allVals) - 1
  const mx = Math.max(...allVals) + 1
  const W = 320, H = 80
  const totalPts = actual.length + projected.length - 1
  const toX = (i: number) => 10 + (i / (totalPts - 1)) * (W - 20)
  const toY = (v: number) => 6 + ((mx - v) / (mx - mn)) * (H - 16)

  const actualLine = actual.map((d, i) => `${i === 0 ? 'M' : 'L'}${toX(i)},${toY(d.value)}`).join(' ')
  const projStart = actual.length - 1
  const projLine = projected.map((d, i) => `${i === 0 ? 'M' : 'L'}${toX(projStart + i)},${toY(d.value)}`).join(' ')
  const targetY = toY(target)
  const lastActual = actual[actual.length - 1]
  const lastActualX = toX(actual.length - 1)
  const lastActualY = toY(lastActual.value)

  return (
    <div style={{ ...cardStyle, padding: 16, marginBottom: 12 }}>
      <div style={{ fontSize: 10, color: '#444444', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 10, fontFamily: 'var(--font-mono)' }}>
        WEIGHT TREND
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H }}>
        {/* Target line */}
        <line x1={10} y1={targetY} x2={W - 10} y2={targetY} stroke="#22C55E" strokeWidth={0.5} strokeDasharray="4 3" />
        <text x={W - 8} y={targetY - 4} fill="#22C55E" fontSize={7} fontFamily="var(--font-mono)" textAnchor="end">{target}</text>
        {/* Projected line */}
        <path d={projLine} fill="none" stroke="#444444" strokeWidth={1} strokeDasharray="4 3" />
        {/* Actual line */}
        <path d={actualLine} fill="none" stroke="#FFFFFF" strokeWidth={1.5} strokeLinejoin="round" />
        {/* Current dot */}
        <circle cx={lastActualX} cy={lastActualY} r={3.5} fill="#FFFFFF" />
        <circle cx={lastActualX} cy={lastActualY} r={6} fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.3} />
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>{startLabel}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#FFFFFF' }}>Today</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>{endLabel}</span>
      </div>
    </div>
  )
}

/* ═══ Progress Ring ═══ */
function ProgressRing({ progress, size = 90, stroke = 5 }: { progress: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (progress / 100) * circ
  const c = scoreColor(progress)

  return (
    <div style={{ width: size, height: size, position: 'relative', flexShrink: 0 }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1A1A1A" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 700, color: c, lineHeight: 1 }}>{progress}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888', marginTop: 1 }}>%</div>
      </div>
    </div>
  )
}

/* ═══ Sub-goal Card ═══ */
function SubGoalCard({ sg }: { sg: SubGoal }) {
  const badge = statusBadge(sg.status)
  const pct = Math.min(100, (sg.current / sg.target) * 100)

  return (
    <div style={{ ...cardStyle, padding: '14px 16px', marginBottom: 8 }}>
      {/* Name + badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF' }}>{sg.name}</div>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 8,
          background: `${badge.color}1F`, border: `1px solid ${badge.color}40`, color: badge.color,
        }}>{badge.label}</span>
      </div>
      {/* Values */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: badge.color }}>
          {sg.current}{sg.unit === 'cal' || sg.unit === 'g' ? '' : ''}{sg.unit !== 'sessions' && sg.unit !== 'h' && sg.unit !== 'h avg' ? sg.unit : ''}
          {sg.unit === 'sessions' ? '' : ''}{sg.unit === 'h' ? 'h' : ''}{sg.unit === 'h avg' ? 'h' : ''}
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444444' }}>
          / {sg.target}{sg.unit}
        </span>
      </div>
      {/* Detail */}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginBottom: 8 }}>{sg.detail}</div>
      {/* Progress bar */}
      <div style={{ height: 4, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`, background: badge.color, borderRadius: 4,
          transition: 'width 0.5s',
        }} />
      </div>
    </div>
  )
}

/* ═══ Phase Timeline Bar ═══ */
function PhaseTimeline({ phases }: { phases: TrainingPhase[] }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', height: 32, borderRadius: 6, overflow: 'hidden', gap: 2 }}>
        {phases.map((p, i) => (
          <div key={i} style={{
            flex: 1, background: `${p.color}30`,
            border: p.status === 'current' ? '2px solid #FFFFFF' : 'none',
            borderRadius: p.status === 'current' ? 6 : 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative',
          }}>
            <div style={{
              position: 'absolute', inset: 0, borderRadius: 'inherit',
              background: p.status === 'done' ? p.color : 'transparent', opacity: 0.5,
            }} />
            <span style={{
              position: 'relative', fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
              color: p.status === 'done' ? '#FFFFFF' : p.color,
              letterSpacing: 0.5,
            }}>{p.name}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 2, marginTop: 4 }}>
        {phases.map((p, i) => (
          <div key={i} style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>
              {p.status === 'done' ? '✓ Done' : p.status === 'current' ? '← Here' : p.weeks}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ═══ Week Card ═══ */
function WeekCardView({ wc }: { wc: WeekCard }) {
  const badgeStyles: Record<string, { bg: string; border: string; color: string }> = {
    current: { bg: 'rgba(255,255,255,0.1)', border: 'rgba(255,255,255,0.2)', color: '#FFFFFF' },
    completed: { bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.25)', color: '#22C55E' },
    upcoming: { bg: 'rgba(68,68,68,0.15)', border: 'rgba(68,68,68,0.3)', color: '#444444' },
  }
  const badge = badgeStyles[wc.badge] ?? badgeStyles.upcoming
  const isUpcoming = wc.badge === 'upcoming'

  return (
    <div style={{
      background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
      padding: 16, marginBottom: 8, opacity: isUpcoming ? 0.6 : 1,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF' }}>{wc.label}</span>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 8,
          background: badge.bg, border: `1px solid ${badge.border}`, color: badge.color,
        }}>
          {wc.badge === 'current' ? 'In Progress' : wc.badge === 'completed' ? 'Complete' : 'Upcoming'}
        </span>
      </div>
      {wc.rows.map((r, i) => {
        const rowColor = r.status === 'on_track' || r.status === 'ahead' ? '#22C55E'
          : r.status === 'behind' ? '#F59E0B'
          : isUpcoming ? '#444444' : '#FFFFFF'
        return (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '5px 0', borderTop: i > 0 ? '1px solid #111111' : 'none',
          }}>
            <span style={{ fontSize: 12, color: '#888888' }}>{r.name}</span>
            <div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: rowColor }}>
                {r.value}{r.unit ? ` ${r.unit}` : ''}
              </span>
              {r.target && r.value !== '—' && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>
                  {' '}/ {r.target}{r.unit ? ` ${r.unit}` : ''}
                </span>
              )}
              {r.value === '—' && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>
                  {' '}{r.target}{r.unit ? ` ${r.unit}` : ''}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ═══ Race Detail View ═══ */
function RaceDetailView() {
  const navigate = useNavigate()
  const mission = useAppSelector(s => s.mission.active)!
  const phaseColor = mission.phases?.find(p => p.status === 'current')?.color ?? '#FFFFFF'

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate('/')} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>MISSION</div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Header info */}
        <div style={{ marginBottom: 6 }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#FFFFFF' }}>{mission.name}</div>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', marginBottom: 4 }}>
          {mission.goalTime ? `Goal: ${mission.goalTime} · ` : ''}Week {mission.currentWeek} of {mission.totalWeeks}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#22C55E', marginBottom: 16 }}>
          {mission.currentPhase} Phase · On Track
        </div>

        {/* Phase Timeline */}
        {mission.phases && <PhaseTimeline phases={mission.phases} />}

        {/* AI Coach card */}
        {mission.aiCoach && (
          <div style={{
            ...cardStyle, padding: '14px 16px', marginBottom: 16,
            borderLeft: `3px solid ${phaseColor}`,
          }}>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
              textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8,
            }}>AI COACH</div>
            <div
              style={{ fontSize: 12, color: '#888888', lineHeight: 1.7 }}
              dangerouslySetInnerHTML={{ __html: mission.aiCoach }}
            />
          </div>
        )}

        {/* Week cards */}
        {mission.weekCards?.map((wc, i) => <WeekCardView key={i} wc={wc} />)}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   MISSION DETAIL SCREEN — routes to race or general
   ════════════════════════════════════════════════ */
export default function MissionDetailScreen() {
  const navigate = useNavigate()
  const mission = useAppSelector(s => s.mission.active)

  if (!mission) {
    navigate('/mission/new')
    return null
  }

  /* Race mission → race detail view */
  if (mission.type === 'race') {
    return <RaceDetailView />
  }

  /* General mission → original view */

  /* Group sub-goals by category */
  const grouped = mission.subGoals.reduce<Record<MissionCategory, SubGoal[]>>((acc, sg) => {
    if (!acc[sg.category]) acc[sg.category] = []
    acc[sg.category].push(sg)
    return acc
  }, {} as Record<MissionCategory, SubGoal[]>)

  const categoryOrder: MissionCategory[] = ['nutrition', 'cardio', 'strength', 'sleep']

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* A. Header */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate('/')} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>MISSION</div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* B. Name + timeline */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>
            {mission.name}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444' }}>
            Started {mission.startDate} · {mission.totalWeeks - mission.currentWeek} weeks remaining · {mission.totalWeeks} week plan
          </div>
        </div>

        {/* C. Progress ring + stats */}
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 20 }}>
          <ProgressRing progress={mission.progress} />
          {mission.startValue != null && (
            <div style={{ flex: 1 }}>
              {[
                { label: 'Start', value: `${mission.startValue} lbs`, color: '#FFFFFF' },
                { label: 'Current', value: `${mission.currentValue} lbs`, color: (mission.currentValue ?? 0) < (mission.startValue ?? 0) ? '#22C55E' : '#E5383B' },
                { label: 'Target', value: `${mission.targetValue} lbs`, color: '#FFFFFF' },
                { label: 'Rate', value: mission.rateLabel || '—', color: '#FFFFFF' },
              ].map((row, i) => (
                <div key={row.label} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '7px 0', borderBottom: i < 3 ? '1px solid #111111' : 'none',
                }}>
                  <span style={{ fontSize: 11, color: '#444444' }}>{row.label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: row.color }}>{row.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* D. Weight Trend Chart */}
        {mission.weightTrend && mission.projectedTrend && mission.targetValue && (
          <WeightChart
            actual={mission.weightTrend}
            projected={mission.projectedTrend}
            target={mission.targetValue}
            startLabel={mission.startDate}
            endLabel={mission.targetDate}
          />
        )}

        {/* E. AI Game Plan */}
        <div style={{
          ...cardStyle, padding: '14px 16px', marginBottom: 12,
          borderLeft: '3px solid #FFFFFF',
        }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
            textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8,
          }}>AI GAME PLAN</div>
          <div
            style={{ fontSize: 12, color: '#888888', lineHeight: 1.7 }}
            dangerouslySetInnerHTML={{ __html: mission.aiGamePlan }}
          />
        </div>

        {/* F. AI Adjustment */}
        {mission.aiAdjustment && (
          <div style={{ ...cardStyle, padding: '14px 16px', marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
                textTransform: 'uppercase', letterSpacing: 1.5,
              }}>AI ADJUSTMENT</span>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: '#8B5CF6',
                background: '#8B5CF612', border: '1px solid #8B5CF630', borderRadius: 4,
                padding: '2px 7px',
              }}>Auto-updated</span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF', marginBottom: 4 }}>
              {mission.aiAdjustment.title}
            </div>
            <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.6 }}>
              {mission.aiAdjustment.detail}
            </div>
          </div>
        )}

        {/* G. Sub-goals grouped by category */}
        {categoryOrder.map(cat => {
          const goals = grouped[cat]
          if (!goals || goals.length === 0) return null
          return (
            <div key={cat} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: catColor[cat] }} />
                <span style={{
                  fontSize: 11, fontWeight: 600, color: '#888888',
                  textTransform: 'uppercase', letterSpacing: 1.5,
                }}>{catLabel[cat]}</span>
              </div>
              {goals.map(sg => <SubGoalCard key={sg.id} sg={sg} />)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const cardStyle: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 12,
}
const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

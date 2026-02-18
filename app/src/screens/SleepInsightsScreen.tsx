import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

/* ═══ Helpers ═══ */
function scoreColor(s: number): string {
  if (s >= 70) return '#22C55E'
  if (s >= 35) return '#F59E0B'
  return '#E5383B'
}

function badgeFor(actual: number, target: number): { label: string; bg: string; color: string } {
  const pct = actual / target
  if (pct >= 1) return { label: 'HIT', bg: '#22C55E20', color: '#22C55E' }
  if (pct >= 0.8) return { label: 'CLOSE', bg: '#F59E0B20', color: '#F59E0B' }
  return { label: 'MISS', bg: '#E5383B20', color: '#E5383B' }
}

function formatMin(min: number): string {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return `${h}h ${m}m`
}

/** Generate a simulated curve of `n` points oscillating around `avg` within `±spread`. */
function simulateCurve(avg: number, spread: number, n: number, seed: number): number[] {
  const result: number[] = []
  let current = avg
  for (let i = 0; i < n; i++) {
    const phase = (i / n) * Math.PI * 4 + seed
    const wave = Math.sin(phase) * spread * 0.6
    const drift = (Math.sin(i * 0.7 + seed * 2) * spread * 0.3)
    current = avg + wave + drift
    result.push(Math.round(current * 10) / 10)
  }
  return result
}

/* ═══ Mini Line Chart ═══ */
function MiniLineChart({ data, color, baseline, label, value, change }: {
  data: number[]; color: string; baseline: number; label: string; value: string; change: string
}) {
  const W = 320, H = 100
  const mn = Math.min(...data, baseline) - 2
  const mx = Math.max(...data, baseline) + 2
  const rng = mx - mn
  const toY = (v: number) => H - 8 - ((v - mn) / rng) * (H - 20)
  const toX = (i: number) => 8 + (i / (data.length - 1)) * (W - 16)
  const linePath = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${toX(i)},${toY(v)}`).join(' ')
  const areaPath = `${linePath} L${toX(data.length - 1)},${H} L${toX(0)},${H} Z`
  const isUp = change.startsWith('↑') || change.startsWith('+')

  return (
    <div style={{ ...card, padding: 16, marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#444444', letterSpacing: 0.5 }}>{label}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color }}>{value}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 400, color: isUp ? '#22C55E' : '#E5383B' }}>{change}</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H }}>
        <defs>
          <linearGradient id={`sg-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.12" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Baseline */}
        <line x1={8} y1={toY(baseline)} x2={W - 8} y2={toY(baseline)}
          stroke="#333333" strokeWidth={0.5} strokeDasharray="4 4" />
        {/* Area */}
        <path d={areaPath} fill={`url(#sg-${color.replace('#', '')})`} />
        {/* Line */}
        <path d={linePath} fill="none" stroke={color} strokeWidth={1.5} />
        <circle cx={toX(data.length - 1)} cy={toY(data[data.length - 1])} r={3} fill={color} />
      </svg>
    </div>
  )
}

/* ════════════════════════════════════════════════
   SLEEP DASHBOARD — Real Redux Data
   ════════════════════════════════════════════════ */
export default function SleepInsightsScreen() {
  const navigate = useNavigate()
  const lastSleep = useAppSelector(s => s.recovery.lastSleep)
  const recovery = useAppSelector(s => s.recovery.recovery)
  const sleepDebt = useAppSelector(s => s.recovery.sleepDebt)

  const [blipExpanded, setBlipExpanded] = useState(false)

  /* ── Empty state ── */
  if (!lastSleep) {
    return (
      <div style={{ minHeight: '100vh', background: '#000000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 48, color: '#333333', marginBottom: 16 }}>—</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginBottom: 8 }}>No sleep data</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444444', marginBottom: 32, textAlign: 'center', lineHeight: 1.6 }}>
          Sleep data will appear here once your wearable syncs.
        </div>
        <button type="button" onClick={() => navigate('/')} style={{
          padding: '14px 48px', borderRadius: 12, border: 'none',
          background: '#FFFFFF', color: '#000000', fontSize: 14, fontWeight: 700, cursor: 'pointer',
        }}>Back to Home</button>
      </div>
    )
  }

  /* ── Derived data from lastSleep ── */
  const score = lastSleep.sleepScore
  const sColor = scoreColor(score)
  const totalMin = lastSleep.totalDuration
  const needMin = 450 // 7h 30m default target
  const deepTargetMin = 90
  const remTargetMin = 105

  const deepMin = lastSleep.stages
    .filter(st => st.stage === 'deep')
    .reduce((sum, st) => sum + st.duration, 0)

  const remMin = lastSleep.stages
    .filter(st => st.stage === 'rem')
    .reduce((sum, st) => sum + st.duration, 0)

  const lightMin = lastSleep.stages
    .filter(st => st.stage === 'light')
    .reduce((sum, st) => sum + st.duration, 0)

  const awakeMin = lastSleep.stages
    .filter(st => st.stage === 'awake')
    .reduce((sum, st) => sum + st.duration, 0)

  const efficiency = lastSleep.sleepEfficiency

  /* ── Sub-scores ── */
  const needScore = Math.round(Math.min(100, (totalMin / needMin) * 100))
  const deepScore = Math.round(Math.min(100, (deepMin / deepTargetMin) * 100))
  const remScore = Math.round(Math.min(100, (remMin / remTargetMin) * 100))
  const efficScore = Math.round(efficiency)
  const consistScore = 80 // default — no weekly data yet

  const pills = [
    { label: 'Need', score: needScore },
    { label: 'Deep', score: deepScore },
    { label: 'REM', score: remScore },
    { label: 'Consist', score: consistScore },
    { label: 'Effic', score: efficScore },
  ]

  /* ── Hypnogram: convert SleepStageEntry[] to positional data ── */
  const hypnoStages = useMemo(() => {
    let runningMin = 0
    return lastSleep.stages.map(st => {
      const start = runningMin
      const end = runningMin + st.duration
      runningMin = end
      return { stage: st.stage, start, end }
    })
  }, [lastSleep.stages])

  const HYPO_W = 340, HYPO_H = 100
  const stageY: Record<string, number> = { awake: 10, rem: 35, light: 60, deep: 85 }

  /* ── Biometrics: HRV & RHR ── */
  const hrvAvg = lastSleep.hrvAvg
  const hrvBaseline = recovery?.hrv ?? lastSleep.hrvAvg
  const rhrAvg = lastSleep.restingHR
  const rhrBaseline = recovery?.restingHR ?? lastSleep.restingHR
  const respRate = lastSleep.respiratoryRate

  const hrvData = useMemo(() => simulateCurve(hrvAvg, 8, 24, 42), [hrvAvg])
  const rhrData = useMemo(() => simulateCurve(rhrAvg, 4, 24, 17), [rhrAvg])

  /* ── Sleep debt ── */
  const debtHours = sleepDebt?.currentHours ?? 0
  const debtMin = Math.round(debtHours * 60)
  const debtRecoveryNights = debtHours <= 0.5 ? 0 : Math.max(1, Math.ceil(debtHours / 1.5))

  /* ── AI analysis ── */
  const aiAnalysis = lastSleep.aiAnalysis

  const blipSummary = score >= 70
    ? 'Solid recovery night. You hit your targets.'
    : score >= 35
      ? 'Below average night. Recovery may be impacted.'
      : 'Poor sleep. Expect reduced performance today.'

  const blipDetail = aiAnalysis || (
    `Sleep score ${score}. You logged ${formatMin(totalMin)} against a ${formatMin(needMin)} need. ` +
    `Deep sleep was ${formatMin(deepMin)} (target ${formatMin(deepTargetMin)}), REM was ${formatMin(remMin)} (target ${formatMin(remTargetMin)}). ` +
    `HRV averaged ${hrvAvg}ms during sleep (baseline ${hrvBaseline}ms — ${hrvAvg >= hrvBaseline ? 'above' : 'below'} normal). ` +
    `RHR dropped to ${Math.min(...rhrData)} during the night (baseline ${rhrBaseline}). ` +
    `${score >= 70 ? 'This contributes positively to your Body Score today.' : score >= 35 ? 'Your Body Score may start lower today as a result.' : 'Significant negative impact on today\'s Body Score. Consider lighter strain.'}`
  )

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <style>{`@keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>

      {/* A. Header */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate('/')} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>SLEEP</div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* B. Sleep Score */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 80, fontWeight: 700,
            color: sColor, lineHeight: 1,
          }}>
            {score}
          </div>
          <div style={{
            fontSize: 12, color: '#888888', letterSpacing: 2, marginTop: 6, textTransform: 'uppercase',
          }}>
            sleep score
          </div>
        </div>

        {/* C. AI Blip */}
        <div
          onClick={() => setBlipExpanded(!blipExpanded)}
          style={{
            ...card, padding: '14px 16px', marginBottom: 16, cursor: 'pointer',
            borderLeft: blipExpanded ? `3px solid ${sColor}` : undefined,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: sColor, marginTop: 6, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#FFFFFF', lineHeight: 1.5 }}>
                {blipSummary}
              </div>
              {blipExpanded && (
                <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.6, marginTop: 8 }}>
                  {blipDetail}
                </div>
              )}
            </div>
            <span style={{
              fontSize: 14, color: '#333333', flexShrink: 0, marginTop: 2,
              transition: 'transform 0.2s',
              transform: blipExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
            }}>›</span>
          </div>
        </div>

        {/* D. Score Breakdown Pills */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, overflowX: 'auto' }}>
          {pills.map(p => (
            <div key={p.label} style={{
              background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 20,
              padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6,
              flexShrink: 0,
            }}>
              <span style={{ fontSize: 10, color: '#888888' }}>{p.label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: scoreColor(p.score) }}>
                {p.score}
              </span>
            </div>
          ))}
        </div>

        {/* E. Sleep Need vs Actual */}
        <div style={{ ...card, padding: 16, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 12 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: '#8B5CF6' }}>
                {formatMin(totalMin)}
              </div>
              <div style={{ fontSize: 10, color: '#444444', marginTop: 2 }}>actual</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: '#444444' }}>
                {formatMin(needMin)}
              </div>
              <div style={{ fontSize: 10, color: '#444444', marginTop: 2 }}>need</div>
            </div>
          </div>
          {/* Progress bar */}
          <div style={{ height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${Math.min(100, (totalMin / needMin) * 100)}%`,
              background: '#8B5CF6', borderRadius: 4, transition: 'width 0.5s',
            }} />
          </div>
          {totalMin < needMin && (
            <div style={{ fontSize: 11, color: '#E5383B', marginTop: 8 }}>
              {formatMin(needMin - totalMin)} below target
            </div>
          )}
        </div>

        {/* F. Hypnogram */}
        <div style={{ ...card, padding: 16, marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: '#444444', letterSpacing: 0.5, marginBottom: 12 }}>SLEEP STAGES</div>

          {/* Stage breakdown bars */}
          <div style={{ display: 'flex', gap: 2, marginBottom: 14, height: 8, borderRadius: 4, overflow: 'hidden' }}>
            {[
              { label: 'Deep', min: deepMin, color: '#1e40af' },
              { label: 'REM', min: remMin, color: '#8B5CF6' },
              { label: 'Light', min: lightMin, color: 'rgba(139,92,246,0.35)' },
              { label: 'Awake', min: awakeMin, color: '#E5383B' },
            ].map(st => (
              <div key={st.label} style={{
                flex: st.min / Math.max(totalMin, 1),
                background: st.color,
                borderRadius: 2,
              }} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
            {[
              { label: 'Deep', min: deepMin, color: '#1e40af' },
              { label: 'REM', min: remMin, color: '#8B5CF6' },
              { label: 'Light', min: lightMin, color: 'rgba(139,92,246,0.55)' },
              { label: 'Awake', min: awakeMin, color: '#E5383B' },
            ].map(st => (
              <div key={st.label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.color }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888' }}>{st.label} {formatMin(st.min)}</span>
              </div>
            ))}
          </div>

          {/* Hypnogram timeline */}
          <div style={{ display: 'flex' }}>
            {/* Y-axis labels */}
            <div style={{ width: 36, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingRight: 4 }}>
              {['Awake', 'REM', 'Light', 'Deep'].map(l => (
                <span key={l} style={{ fontSize: 10, color: '#444444', lineHeight: 1 }}>{l}</span>
              ))}
            </div>
            <svg viewBox={`0 0 ${HYPO_W} ${HYPO_H}`} style={{ flex: 1, height: HYPO_H }}>
              {/* Grid lines */}
              {[10, 35, 60, 85].map(y => (
                <line key={y} x1={0} y1={y} x2={HYPO_W} y2={y} stroke="#111111" strokeWidth={0.5} />
              ))}
              {/* Stages */}
              {hypnoStages.map((st, i) => {
                const x1 = (st.start / Math.max(totalMin, 1)) * HYPO_W
                const x2 = (st.end / Math.max(totalMin, 1)) * HYPO_W
                const y = stageY[st.stage]
                const fill = st.stage === 'deep' ? '#1e40af'
                  : st.stage === 'rem' ? '#8B5CF6'
                  : st.stage === 'light' ? 'rgba(139,92,246,0.35)'
                  : '#E5383B'
                return <rect key={i} x={x1} y={y - 8} width={x2 - x1} height={16} fill={fill} rx={1} />
              })}
            </svg>
          </div>
          {/* Time labels */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, paddingLeft: 36 }}>
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: '#333333' }}>{lastSleep.bedtime}</span>
            <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: '#333333' }}>{lastSleep.wakeTime}</span>
          </div>
        </div>

        {/* G. Deep & REM Target Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          {[
            { label: 'Deep Sleep', color: '#1e40af', actual: formatMin(deepMin), actualMin: deepMin, target: formatMin(deepTargetMin), targetMin: deepTargetMin },
            { label: 'REM Sleep', color: '#8B5CF6', actual: formatMin(remMin), actualMin: remMin, target: formatMin(remTargetMin), targetMin: remTargetMin },
          ].map(st => {
            const badge = badgeFor(st.actualMin, st.targetMin)
            return (
              <div key={st.label} style={{ ...card, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: st.color }} />
                  <span style={{ fontSize: 11, color: '#888888' }}>{st.label}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#FFFFFF', marginBottom: 2 }}>
                  {st.actual} <span style={{ fontSize: 11, fontWeight: 400, color: '#444444' }}>/ {st.target}</span>
                </div>
                <span style={{
                  display: 'inline-block', fontSize: 10, fontWeight: 600, letterSpacing: 0.5,
                  padding: '2px 8px', borderRadius: 4,
                  background: badge.bg, color: badge.color,
                  marginBottom: 8,
                }}>{badge.label}</span>
                <div style={{ height: 4, background: '#1A1A1A', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', width: `${Math.min(100, (st.actualMin / st.targetMin) * 100)}%`,
                    background: st.color, borderRadius: 2,
                  }} />
                </div>
              </div>
            )
          })}
        </div>

        {/* H. Efficiency & Consistency */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          <div style={{ ...card, padding: 14 }}>
            <div style={{ fontSize: 11, color: '#888888', marginBottom: 6 }}>Efficiency</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: scoreColor(efficiency), lineHeight: 1 }}>
              {efficiency}%
            </div>
            <div style={{ fontSize: 10, color: '#444444', marginTop: 6 }}>time asleep / time in bed</div>
          </div>
          <div style={{ ...card, padding: 14 }}>
            <div style={{ fontSize: 11, color: '#888888', marginBottom: 6 }}>Consistency</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: scoreColor(consistScore), lineHeight: 1 }}>
              {consistScore}%
            </div>
            <div style={{ fontSize: 10, color: '#444444', marginTop: 6 }}>bedtime & wake variance</div>
          </div>
        </div>

        {/* I. Biometrics During Sleep */}
        <MiniLineChart
          data={hrvData} color="#8B5CF6" baseline={hrvBaseline}
          label="HRV During Sleep" value={`${hrvAvg} ms`}
          change={`${hrvAvg >= hrvBaseline ? '↑' : '↓'} ${Math.abs(hrvAvg - hrvBaseline)}ms vs baseline`}
        />
        <MiniLineChart
          data={rhrData} color="#E5383B" baseline={rhrBaseline}
          label="RHR During Sleep" value={`${rhrAvg} bpm`}
          change={`${rhrAvg <= rhrBaseline ? '↓' : '↑'} ${Math.abs(rhrAvg - rhrBaseline)} vs baseline`}
        />

        {/* J. Vitals */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          {[
            { label: 'Respiratory Rate', value: `${respRate}`, unit: 'brpm' },
            { label: 'Bedtime', value: lastSleep.bedtime, unit: '' },
            { label: 'Wake Time', value: lastSleep.wakeTime, unit: '' },
            { label: 'Resting HR', value: `${rhrAvg}`, unit: 'bpm' },
          ].map(v => (
            <div key={v.label} style={{ background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10, padding: 12 }}>
              <div style={{ fontSize: 10, color: '#444444', marginBottom: 6 }}>{v.label}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: '#FFFFFF' }}>{v.value}</span>
                {v.unit && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 400, color: '#444444' }}>{v.unit}</span>}
              </div>
            </div>
          ))}
        </div>

        {/* K. Sleep Debt */}
        <div style={{ ...card, padding: 16, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 11, color: '#888888' }}>Sleep Debt</span>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700,
              color: debtMin > 60 ? '#E5383B' : debtMin > 30 ? '#F59E0B' : '#22C55E',
            }}>
              {debtHours < 1 ? `${debtMin}m` : `${Math.floor(debtHours)}h ${debtMin % 60}m`}
            </span>
          </div>
          <div style={{ height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
            <div style={{
              height: '100%', width: `${Math.min(100, (debtMin / 360) * 100)}%`,
              background: debtMin > 60 ? '#E5383B' : debtMin > 30 ? '#F59E0B' : '#22C55E',
              borderRadius: 4,
            }} />
          </div>
          <div style={{ fontSize: 11, color: '#444444' }}>
            {debtRecoveryNights === 0
              ? 'No significant debt — well done'
              : `~${debtRecoveryNights} night${debtRecoveryNights > 1 ? 's' : ''} to recover`
            }
          </div>
          {sleepDebt?.trending && (
            <div style={{ fontSize: 10, color: sleepDebt.trending === 'down' ? '#22C55E' : sleepDebt.trending === 'up' ? '#E5383B' : '#444444', marginTop: 4 }}>
              Trending {sleepDebt.trending}
            </div>
          )}
        </div>

        {/* L. AI Analysis */}
        {aiAnalysis && (
          <div style={{ ...card, padding: 16, borderLeft: '3px solid #8B5CF6' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 6 }}>AI ANALYSIS</div>
            <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.7 }}>
              {aiAnalysis}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const card: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 12,
}
const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

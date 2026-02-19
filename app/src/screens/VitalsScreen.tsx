import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

/* ── Keyframes ── */
const styleId = 'vitals-live-styles'
if (typeof document !== 'undefined' && !document.getElementById(styleId)) {
  const s = document.createElement('style')
  s.id = styleId
  s.textContent = `
    @keyframes vPulse { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.12);opacity:.7} }
    @keyframes vGlow { 0%,100%{box-shadow:0 0 6px rgba(229,56,59,.1)} 50%{box-shadow:0 0 18px rgba(229,56,59,.25)} }
    @keyframes vBreath { 0%,100%{opacity:.6} 50%{opacity:1} }
  `
  document.head.appendChild(s)
}

/* ── Types ── */
type TimeRange = '7D' | '14D' | '30D' | '90D'

interface MetricDef {
  id: string
  label: string
  value: string
  unit: string
  color: string
  change: string
  changeUp: boolean
  sparkline: number[]
  chartData: number[]
  low: string
  avg: string
  high: string
  baseline?: number
  insight: string
}

/* ── Sparkline generator — uses real anchor value + small variation for chart ── */
function mockData(len: number, min: number, max: number, seed = 42): number[] {
  const arr: number[] = []
  let v = (min + max) / 2
  for (let i = 0; i < len; i++) {
    v += (Math.sin(seed + i * 0.7) * (max - min) * 0.1) + (Math.cos(seed * 3 + i) * (max - min) * 0.03)
    arr.push(Math.round(Math.max(min, Math.min(max, v)) * 10) / 10)
  }
  return arr
}
const rangeLen: Record<TimeRange, number> = { '7D': 7, '14D': 14, '30D': 30, '90D': 90 }

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/* ── Helpers ── */
function getWeekDates(): Date[] {
  const now = new Date()
  const dow = now.getDay()
  const mondayOffset = dow === 0 ? -6 : 1 - dow
  const monday = new Date(now)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(now.getDate() + mondayOffset)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/* ── ECG waveform ── */
function LiveECG({ color, width, height }: { color: string; width: number; height: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const bufRef = useRef<number[]>([])
  const tRef = useRef(0)

  const draw = useCallback(() => {
    const cvs = canvasRef.current
    if (!cvs) return
    const ctx = cvs.getContext('2d')
    if (!ctx) return
    tRef.current += 1
    const t = tRef.current
    const cycle = t % 60
    let y = 0.5
    if (cycle >= 20 && cycle < 23) y = 0.5 - (cycle - 20) * 0.12
    else if (cycle >= 23 && cycle < 26) y = 0.5 + (26 - cycle) * 0.04
    else if (cycle >= 28 && cycle < 30) y = 0.5 + (cycle - 28) * 0.05
    else if (cycle >= 30 && cycle < 33) y = 0.5 - 0.4 + (0.4 * 2 * Math.abs((cycle - 30) / 3 - 0.5))
    else if (cycle >= 33 && cycle < 36) y = 0.5 + (cycle - 33) * 0.03
    else if (cycle >= 40 && cycle < 48) y = 0.5 - Math.sin(((cycle - 40) / 8) * Math.PI) * 0.08
    y += (Math.random() - 0.5) * 0.015
    bufRef.current.push(y)
    if (bufRef.current.length > width) bufRef.current.shift()
    ctx.clearRect(0, 0, width, height)
    const buf = bufRef.current
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.lineJoin = 'round'
    for (let i = 0; i < buf.length; i++) {
      if (i === 0) ctx.moveTo(i, buf[i] * height)
      else ctx.lineTo(i, buf[i] * height)
    }
    ctx.stroke()
    if (buf.length > 1) {
      ctx.beginPath()
      ctx.arc(buf.length - 1, buf[buf.length - 1] * height, 2.5, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
  }, [color, width, height])

  useEffect(() => {
    const id = setInterval(draw, 33)
    return () => clearInterval(id)
  }, [draw])

  return <canvas ref={canvasRef} width={width} height={height} style={{ display: 'block', opacity: 0.9 }} />
}

/* ── Mini Sparkline (SVG) ── */
function Sparkline({ data, color, w = 60, h = 24 }: { data: number[]; color: string; w?: number; h?: number }) {
  if (data.length < 2) return null
  const mn = Math.min(...data)
  const mx = Math.max(...data)
  const rng = mx - mn || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - mn) / rng) * (h - 4) - 2}`).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ── Line Chart with area fill ── */
function LineChart({ data, color, baseline, range }: { data: number[]; color: string; baseline?: number; range: TimeRange }) {
  const W = 340, H = 120
  const mn = Math.min(...data, baseline ?? Infinity)
  const mx = Math.max(...data, baseline ?? -Infinity)
  const rng = mx - mn || 1
  const toY = (v: number) => H - 8 - ((v - mn) / rng) * (H - 20)
  const toX = (i: number) => 10 + (i / (data.length - 1)) * (W - 20)
  const linePath = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${toX(i)},${toY(v)}`).join(' ')
  const areaPath = `${linePath} L${toX(data.length - 1)},${H} L${toX(0)},${H} Z`

  const labels = range === '7D' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : range === '14D' ? Array.from({ length: 14 }, (_, i) => i % 2 === 0 ? `D${i + 1}` : '')
    : range === '30D' ? Array.from({ length: 30 }, (_, i) => (i + 1) % 5 === 0 ? `${i + 1}` : '')
    : Array.from({ length: 90 }, (_, i) => (i + 1) % 15 === 0 ? `${i + 1}` : '')

  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} style={{ width: '100%', height: H + 20 }}>
      <defs>
        <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Grid */}
      {[0, 0.25, 0.5, 0.75, 1].map(t => (
        <line key={t} x1={10} y1={H - 8 - t * (H - 20)} x2={W - 10} y2={H - 8 - t * (H - 20)}
          stroke="#111111" strokeWidth={0.5} />
      ))}
      {/* Baseline */}
      {baseline !== undefined && (
        <line x1={10} y1={toY(baseline)} x2={W - 10} y2={toY(baseline)}
          stroke="#FFFFFF" strokeWidth={0.5} strokeDasharray="4 4" opacity={0.2} />
      )}
      {/* Area */}
      <path d={areaPath} fill={`url(#grad-${color.replace('#', '')})`} />
      {/* Line */}
      <path d={linePath} fill="none" stroke={color} strokeWidth={1.5} />
      {/* Dot on last point */}
      <circle cx={toX(data.length - 1)} cy={toY(data[data.length - 1])} r={3} fill={color} />
      {/* X-axis labels */}
      {labels.map((l, i) => l ? (
        <text key={i} x={toX(i)} y={H + 14} textAnchor="middle"
          fill="#333333" fontSize={8} fontFamily="var(--font-mono)">{l}</text>
      ) : null)}
    </svg>
  )
}

/* ════════════════════════════════════════════════════
   VITALS SCREEN — merged Vitals + Dashboard
   ════════════════════════════════════════════════════ */
export default function VitalsScreen() {
  const navigate = useNavigate()
  const storeMetrics = useAppSelector(s => s.wearable.metrics)
  const recovery = useAppSelector(s => s.recovery.recovery)
  const recentWorkouts = useAppSelector(s => s.workout.recentWorkouts)
  const lastSleep = useAppSelector(s => s.recovery.lastSleep)

  const get = (key: string) => storeMetrics.find(m => m.metric === key)

  /* Live HR simulation */
  const [liveHR, setLiveHR] = useState(72)
  const [pulseFlash, setPulseFlash] = useState(false)
  const [liveResp] = useState(get('respiratory_rate')?.value ?? 14.2)

  useEffect(() => {
    const id = setInterval(() => {
      setLiveHR(prev => Math.round(Math.max(55, Math.min(95, prev + (Math.random() - 0.5) * 3))))
    }, 1500)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const beatMs = Math.round(60000 / liveHR)
    const id = setInterval(() => {
      setPulseFlash(true)
      setTimeout(() => setPulseFlash(false), 200)
    }, beatMs)
    return () => clearInterval(id)
  }, [liveHR])

  /* Time range */
  const [range, setRange] = useState<TimeRange>('7D')
  const len = rangeLen[range]

  /* Expandable state */
  const [expandedId, setExpandedId] = useState<string | null>(null)

  /* Derive today's calories from completed workouts */
  const todayCals = useMemo(() => {
    const now = new Date()
    return recentWorkouts
      .filter(w => w.status === 'completed' && w.completedAt && isSameDay(new Date(w.completedAt), now))
      .reduce((sum, w) => sum + w.caloriesBurned, 0)
  }, [recentWorkouts])

  /* Live HR section values from real data */
  const sleepMinHR = lastSleep.restingHR
  const workoutMaxHR = useMemo(() => {
    const peaks = recentWorkouts
      .filter(w => w.heartRatePeak != null)
      .map(w => w.heartRatePeak!)
    return peaks.length > 0 ? Math.max(...peaks) : 168
  }, [recentWorkouts])

  /* Metric definitions — seeded from real Redux values */
  const metrics: MetricDef[] = useMemo(() => {
    const rhr = recovery.restingHR
    const hrv = recovery.hrv

    return [
      {
        id: 'rhr', label: 'Resting Heart Rate', value: `${rhr}`, unit: 'bpm', color: '#E5383B',
        change: '-2 vs avg', changeUp: true,
        sparkline: mockData(7, rhr - 5, rhr + 5, 1),
        chartData: mockData(len, rhr - 5, rhr + 5, 1),
        low: `${rhr - 5}`, avg: `${rhr}`, high: `${rhr + 5}`, baseline: rhr,
        insight: `Your RHR has been trending downward this week — a sign of improving cardiovascular fitness. Keep sleep consistent to maintain this.`,
      },
      {
        id: 'hrv', label: 'HRV', value: `${hrv}`, unit: 'ms', color: '#8B5CF6',
        change: `+${Math.max(0, hrv - 42)} vs avg`, changeUp: hrv > 42,
        sparkline: mockData(7, Math.max(10, hrv - 15), hrv + 15, 2),
        chartData: mockData(len, Math.max(10, hrv - 15), hrv + 15, 2),
        low: `${Math.max(10, hrv - 14)}`, avg: `${hrv}`, high: `${hrv + 14}`, baseline: 42,
        insight: `HRV is ${hrv > 42 ? 'above' : 'below'} your baseline. ${hrv > 42 ? 'Your autonomic nervous system is well-recovered — good day for intensity.' : 'Consider lighter training today. Focus on sleep quality tonight.'}`,
      },
      {
        id: 'steps', label: 'Steps (Estimated)', value: '4,200', unit: 'steps', color: '#FFFFFF',
        change: '-1,600 vs avg', changeUp: false,
        sparkline: mockData(7, 3000, 8000, 3),
        chartData: mockData(len, 3000, 8000, 3),
        low: '2,800', avg: '5,800', high: '9,200', baseline: 10000,
        insight: `Step data is estimated — connect a pedometer for accurate counts. Try a 15-minute walk after lunch to boost your daily total.`,
      },
      {
        id: 'cal', label: 'Calories Burned', value: todayCals > 0 ? todayCals.toLocaleString() : '0', unit: 'cal', color: '#22C55E',
        change: todayCals > 1450 ? `+${todayCals - 1450} vs avg` : `${todayCals - 1450} vs avg`,
        changeUp: todayCals >= 1450,
        sparkline: mockData(7, Math.max(200, todayCals - 500), todayCals + 500, 4),
        chartData: mockData(len, Math.max(200, todayCals - 500), todayCals + 500, 4),
        low: `${Math.max(0, todayCals - 400)}`, avg: `${todayCals || '—'}`, high: `${todayCals + 400}`,
        insight: todayCals > 0
          ? `You've burned ${todayCals.toLocaleString()} cal from workouts today. On training days, you typically burn 1,800+.`
          : `No workout calories recorded yet today. Complete a workout to start tracking burn.`,
      },
      {
        id: 'weight', label: 'Weight', value: '75.0', unit: 'kg', color: '#FFFFFF',
        change: '−0.2 vs last week', changeUp: true,
        sparkline: mockData(7, 74.5, 75.5, 5),
        chartData: mockData(len, 74.5, 75.5, 5),
        low: '74.6', avg: '75.0', high: '75.4',
        insight: `Weight is stable within a 0.8kg range. No significant trend. Consistency is good — body composition may be shifting even without scale movement.`,
      },
      {
        id: 'vo2', label: 'VO\u2082 Max', value: '44', unit: 'ml/kg', color: '#22C55E',
        change: '-1 vs last month', changeUp: false,
        sparkline: mockData(7, 42, 46, 6),
        chartData: mockData(len, 42, 46, 6),
        low: '42', avg: '44', high: '46',
        insight: `VO₂ Max dropped slightly. This can be influenced by recent high-strain weeks. Incorporate 1–2 zone-2 cardio sessions per week to push this higher.`,
      },
    ]
  }, [recovery, len, todayCals])

  /* Weekly strain/recovery — built from real workouts */
  const strainRecoveryData = useMemo(() => {
    const weekDates = getWeekDates()
    return weekDates.map((date, i) => {
      const dayWorkouts = recentWorkouts.filter(w => {
        if (w.status !== 'completed' || !w.completedAt) return false
        return isSameDay(new Date(w.completedAt), date)
      })
      const strain = dayWorkouts.reduce((sum, w) => sum + w.strainAdded, 0)
      // Vary recovery slightly per day since we don't have daily history
      const recoveryVal = Math.max(0, Math.min(100, recovery.overall + Math.round(Math.sin(i * 1.3) * 8)))
      return {
        day: DAY_LABELS[i],
        strain: Math.round(strain * 10) / 10,
        recovery: recoveryVal,
      }
    })
  }, [recentWorkouts, recovery.overall])

  /* Weekly steps — still mock since we don't track steps yet */
  const weeklySteps = [
    { day: 'Mon', steps: 8200 },
    { day: 'Tue', steps: 4100 },
    { day: 'Wed', steps: 11200 },
    { day: 'Thu', steps: 6800 },
    { day: 'Fri', steps: 9500 },
    { day: 'Sat', steps: 12400 },
    { day: 'Sun', steps: 3200 },
  ]

  return (
    <div style={{ minHeight: '100vh', padding: '0 20px 40px', background: '#000000', animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 0 20px' }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <h1 style={{ fontSize: 14, fontWeight: 600, letterSpacing: 1.5, color: '#888888' }}>VITALS</h1>
        <span style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%', background: '#E5383B',
            animation: 'vPulse 1.5s ease-in-out infinite',
          }} />
          <span style={{
            fontSize: 10, color: '#E5383B', letterSpacing: 1, fontWeight: 600,
            animation: 'vBreath 2s ease-in-out infinite',
          }}>LIVE</span>
        </div>
      </header>

      {/* Time range toggles */}
      <div style={{
        display: 'flex', gap: 0, marginBottom: 20,
        background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10, overflow: 'hidden',
      }}>
        {(['7D', '14D', '30D', '90D'] as TimeRange[]).map(r => (
          <button key={r} type="button" onClick={() => setRange(r)} style={{
            flex: 1, padding: '8px 0', border: 'none', cursor: 'pointer',
            fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: range === r ? 700 : 400, letterSpacing: 0.5,
            background: range === r ? '#1A1A1A' : 'transparent',
            color: range === r ? '#FFFFFF' : '#444444',
            transition: 'all 0.2s',
          }}>{r}</button>
        ))}
      </div>

      {/* ═══ LIVE HR — always expanded, pinned ═══ */}
      <div style={{
        ...cardBase, marginBottom: 12, padding: 0, overflow: 'hidden',
        borderColor: pulseFlash ? '#E5383B44' : '#1A1A1A',
        transition: 'border-color 0.15s',
        animation: 'vGlow 2.5s ease-in-out infinite',
      }}>
        <div style={{ padding: '18px 18px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%', background: '#E5383B',
                animation: 'vPulse 0.8s ease-in-out infinite',
              }} />
              <span style={{ fontSize: 10, color: '#444444', letterSpacing: 1, fontWeight: 600 }}>HEART RATE</span>
              <span style={{
                fontSize: 10, color: '#E5383B', letterSpacing: 0.5, fontWeight: 600,
                padding: '1px 6px', background: '#E5383B15', borderRadius: 4,
              }}>LIVE</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 42, fontWeight: 700, color: '#E5383B',
                transition: 'all 0.3s', transform: pulseFlash ? 'scale(1.04)' : 'scale(1)',
              }}>{liveHR}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 400, color: '#444444' }}>bpm</span>
            </div>
          </div>
          <div style={{ textAlign: 'right', paddingTop: 4 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', marginBottom: 4 }}>
              Breathing
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}>
              {liveResp}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 400, color: '#333333' }}>br/min</div>
          </div>
        </div>
        <div style={{ padding: '10px 0 6px' }}>
          <LiveECG color="#E5383B" width={390} height={50} />
        </div>
        <div style={{ display: 'flex', borderTop: '1px solid #1A1A1A' }}>
          {[
            { label: 'Min (Sleep)', value: `${sleepMinHR}`, color: '#888888' },
            { label: 'Current', value: `${liveHR}`, color: '#E5383B' },
            { label: 'Max (Workout)', value: `${workoutMaxHR}`, color: '#E5383B' },
          ].map((s, i) => (
            <div key={s.label} style={{
              flex: 1, padding: '10px 0', textAlign: 'center',
              borderRight: i < 2 ? '1px solid #1A1A1A' : 'none',
            }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 10, color: '#333333', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══ EXPANDABLE METRIC CARDS ═══ */}
      {metrics.map(m => {
        const isExpanded = expandedId === m.id
        return (
          <div key={m.id} style={{
            ...cardBase, marginBottom: 8, padding: 0, overflow: 'hidden',
            borderColor: isExpanded ? '#333333' : '#1A1A1A',
            transition: 'border-color 0.2s',
          }}>
            {/* Collapsed row — always visible */}
            <button type="button" onClick={() => setExpandedId(isExpanded ? null : m.id)} style={{
              display: 'flex', alignItems: 'center', gap: 12, width: '100%',
              padding: '14px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
            }}>
              {/* Dot */}
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: m.color, flexShrink: 0, opacity: 0.8 }} />
              {/* Label */}
              <span style={{ flex: 1, fontSize: 13, color: '#888888', minWidth: 0 }}>{m.label}</span>
              {/* Value + unit */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 3, flexShrink: 0 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: '#FFFFFF' }}>{m.value}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 400, color: '#444444' }}>{m.unit}</span>
              </div>
              {/* Change */}
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 400,
                color: m.changeUp ? '#22C55E' : '#E5383B', flexShrink: 0, marginLeft: 4,
              }}>
                {m.changeUp ? '↑' : '↓'}
              </span>
              {/* Sparkline */}
              <div style={{ flexShrink: 0 }}>
                <Sparkline data={m.sparkline} color={m.color} />
              </div>
              {/* Chevron */}
              <span style={{
                fontSize: 14, color: '#333333', flexShrink: 0, marginLeft: 4,
                transition: 'transform 0.2s',
                transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
              }}>›</span>
            </button>

            {/* Expanded content */}
            {isExpanded && (
              <div style={{
                borderTop: '1px solid #1A1A1A', padding: '16px',
              }}>
                {/* Chart */}
                <LineChart data={m.chartData} color={m.color} baseline={m.baseline} range={range} />

                {/* Stats row */}
                <div style={{ display: 'flex', marginTop: 14 }}>
                  {[
                    { label: 'Low', value: m.low },
                    { label: 'Avg', value: m.avg },
                    { label: 'High', value: m.high },
                  ].map((s, i) => (
                    <div key={s.label} style={{
                      flex: 1, textAlign: 'center',
                      borderRight: i < 2 ? '1px solid #1A1A1A' : 'none',
                      padding: '4px 0',
                    }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: '#FFFFFF' }}>{s.value}</div>
                      <div style={{ fontSize: 10, color: '#333333', marginTop: 2 }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* AI insight */}
                <div style={{
                  marginTop: 14, padding: '12px 14px',
                  background: '#000000', border: '1px solid #1A1A1A', borderRadius: 10,
                  borderLeft: `3px solid ${m.color}`,
                }}>
                  <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.6 }}>
                    {m.insight}
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })}

      {/* ═══ BOTTOM CHART CARDS ═══ */}

      {/* Strain & Recovery (7D) */}
      <div style={{ ...cardBase, padding: 20, marginTop: 16, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#444444', letterSpacing: 1, fontWeight: 600 }}>STRAIN & SLEEP</div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 3, borderRadius: 2, background: '#E5383B' }} />
              <span style={{ fontSize: 10, color: '#444444' }}>Strain</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 3, borderRadius: 2, background: '#8B5CF6' }} />
              <span style={{ fontSize: 10, color: '#444444' }}>Recovery</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 100 }}>
          {strainRecoveryData.map(d => (
            <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 80 }}>
                <div style={{
                  width: '45%', height: Math.max(4, (d.strain / 21) * 80),
                  background: '#E5383B', borderRadius: '3px 3px 0 0',
                }} />
                <div style={{
                  width: '45%', height: Math.max(4, (d.recovery / 100) * 80),
                  background: '#8B5CF6', borderRadius: '3px 3px 0 0',
                }} />
              </div>
              <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: '#333333' }}>{d.day}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Steps */}
      <div style={{ ...cardBase, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#444444', letterSpacing: 1, fontWeight: 600 }}>WEEKLY STEPS</div>
          <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: '#333333' }}>Goal: 10,000</div>
        </div>
        <div style={{ position: 'relative' }}>
          {/* Goal line */}
          <div style={{
            position: 'absolute', top: `${100 - (10000 / 15000) * 80}px`, left: 0, right: 0,
            borderTop: '1px dashed #FFFFFF20', zIndex: 1,
          }} />
          <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 100 }}>
            {weeklySteps.map(d => {
              const h = Math.max(4, (d.steps / 15000) * 80)
              const isGoal = d.steps >= 10000
              return (
                <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{
                    width: '70%', height: h, borderRadius: '3px 3px 0 0',
                    background: isGoal ? '#22C55E' : '#444444',
                    transition: 'background 0.3s',
                  }} />
                  <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: '#333333' }}>{d.day}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

const cardBase: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
}
const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4 }

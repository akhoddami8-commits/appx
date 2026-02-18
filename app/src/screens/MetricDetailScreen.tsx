import { useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

/* ── Metric definitions (no emojis) ── */
interface MetricDef {
  id: string
  label: string
  unit: string
  color: string
  avgValue: number
  prevAvg: number
  typicalLow: number
  typicalHigh: number
  description: string
}

const METRICS: MetricDef[] = [
  { id: 'm1', label: 'Day Strain', unit: '', color: '#E5383B', avgValue: 13.1, prevAvg: 11.3, typicalLow: 8, typicalHigh: 16, description: 'Day Strain measures the cardiovascular load on your body throughout the day. Higher values indicate more physical demand.' },
  { id: 'm2', label: 'Weight', unit: 'kg', color: '#888888', avgValue: 75.0, prevAvg: 75.0, typicalLow: 73, typicalHigh: 77, description: 'Your body weight trend over time. Consistency suggests metabolic stability.' },
  { id: 'm3', label: 'Restorative Sleep', unit: '%', color: '#2563EB', avgValue: 54, prevAvg: 48, typicalLow: 40, typicalHigh: 65, description: 'Percentage of sleep spent in deep + REM stages. Higher restorative sleep means better recovery.' },
  { id: 'm4', label: 'Restorative Hours', unit: 'hrs', color: '#2563EB', avgValue: 2.93, prevAvg: 3.68, typicalLow: 2.5, typicalHigh: 4.0, description: 'Total hours of deep + REM sleep. Aim for at least 3 hours per night.' },
  { id: 'm5', label: 'Sleep Debt', unit: 'hrs', color: '#E5383B', avgValue: 1.33, prevAvg: 0.62, typicalLow: 0, typicalHigh: 2.0, description: 'Accumulated sleep deficit. Lower is better.' },
  { id: 'm6', label: 'Sleep Needed', unit: 'hrs', color: '#2563EB', avgValue: 7.85, prevAvg: 7.95, typicalLow: 7.0, typicalHigh: 8.5, description: 'How much sleep your body needs tonight based on recent activity and sleep debt.' },
  { id: 'm7', label: 'VO\u2082 Max', unit: 'ml/kg', color: '#22C55E', avgValue: 44, prevAvg: 45, typicalLow: 40, typicalHigh: 50, description: 'Maximum oxygen uptake — a key indicator of cardiovascular fitness.' },
  { id: 'm8', label: 'Time in Bed', unit: 'hrs', color: '#2563EB', avgValue: 5.38, prevAvg: 7.83, typicalLow: 6.0, typicalHigh: 9.0, description: 'Total time spent in bed from lights-out to wake.' },
  { id: 'm9', label: 'Sleep Efficiency', unit: '%', color: '#2563EB', avgValue: 96, prevAvg: 93, typicalLow: 85, typicalHigh: 98, description: 'Percentage of time in bed actually spent sleeping. Above 90% is excellent.' },
  { id: 'm10', label: 'Hours of Sleep', unit: 'hrs', color: '#2563EB', avgValue: 7.2, prevAvg: 7.23, typicalLow: 6.5, typicalHigh: 8.5, description: 'Actual hours of sleep per night, excluding time awake.' },
  { id: 'm11', label: 'HR Zones 1-3', unit: 'hrs', color: '#22C55E', avgValue: 2.98, prevAvg: 2.13, typicalLow: 1.5, typicalHigh: 4.0, description: 'Weekly time spent in heart rate zones 1-3.' },
  { id: 'm12', label: 'HR Zones 4-5', unit: 'hrs', color: '#E5383B', avgValue: 0.3, prevAvg: 0.12, typicalLow: 0.1, typicalHigh: 0.8, description: 'Weekly time in zones 4-5. Important for VO2 improvements.' },
  { id: 'm13', label: 'Sleep Consistency', unit: '%', color: '#2563EB', avgValue: 49, prevAvg: 49, typicalLow: 50, typicalHigh: 90, description: 'How consistent your bedtime and wake time are.' },
  { id: 'm14', label: 'Heart Rate Variability', unit: 'ms', color: '#2563EB', avgValue: 46, prevAvg: 48, typicalLow: 35, typicalHigh: 60, description: 'HRV measures variation between heartbeats. Higher generally indicates better recovery.' },
  { id: 'm15', label: 'Resting Heart Rate', unit: 'bpm', color: '#E5383B', avgValue: 52, prevAvg: 53, typicalLow: 45, typicalHigh: 60, description: 'Your heart rate at complete rest. Lower typically indicates better cardiovascular fitness.' },
  { id: 'm16', label: 'Sleep Performance', unit: '%', color: '#2563EB', avgValue: 88, prevAvg: 85, typicalLow: 70, typicalHigh: 100, description: 'Overall sleep performance based on duration, efficiency, and restorative stages.' },
  { id: 'm17', label: 'Steps', unit: '', color: '#22C55E', avgValue: 4200, prevAvg: 5800, typicalLow: 4000, typicalHigh: 10000, description: 'Daily step count.' },
  { id: 'm18', label: 'Calories', unit: 'cal', color: '#E5383B', avgValue: 1240, prevAvg: 1450, typicalLow: 1800, typicalHigh: 3000, description: 'Calories burned today from basal metabolism and activity.' },
  { id: 'm19', label: 'Stress Monitor', unit: '', color: '#E5383B', avgValue: 32, prevAvg: 28, typicalLow: 15, typicalHigh: 50, description: 'Physiological stress score derived from HRV patterns.' },
  { id: 'm20', label: 'Strain & Recovery', unit: '%', color: '#22C55E', avgValue: 78, prevAvg: 72, typicalLow: 50, typicalHigh: 100, description: 'Combined strain-recovery balance.' },
  { id: 'm21', label: 'Respiratory Rate', unit: 'rpm', color: '#2563EB', avgValue: 14.2, prevAvg: 14.5, typicalLow: 12, typicalHigh: 18, description: 'Breaths per minute during sleep.' },
]

type Range = 'W' | 'M' | '6M'
const rangeDays: Record<Range, number> = { W: 7, M: 30, '6M': 180 }

export default function MetricDetailScreen() {
  const { metricId } = useParams<{ metricId: string }>()
  const navigate = useNavigate()
  const [range, setRange] = useState<Range>('M')

  const metric = METRICS.find(m => m.id === metricId)
  if (!metric) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>Metric not found.</p>
          <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>&larr; Back</button>
        </div>
      </div>
    )
  }

  const days = rangeDays[range]
  const changePct = metric.prevAvg !== 0 ? ((metric.avgValue - metric.prevAvg) / metric.prevAvg * 100) : 0
  const isUp = changePct > 0

  const dataPoints = useMemo(() => {
    const points: number[] = []
    const spread = metric.typicalHigh - metric.typicalLow
    for (let i = 0; i < days; i++) {
      const progress = i / days
      const trend = metric.prevAvg + (metric.avgValue - metric.prevAvg) * progress
      const noise = (Math.random() - 0.5) * spread * 0.6
      points.push(Math.max(metric.typicalLow * 0.7, trend + noise))
    }
    return points
  }, [days, metric])

  const dataMax = Math.max(...dataPoints, metric.typicalHigh)
  const dataMin = Math.min(...dataPoints, metric.typicalLow * 0.7)
  const dataRange = dataMax - dataMin || 1

  const now = new Date()
  const startDate = new Date(now.getTime() - days * 86400000)
  const midDate = new Date(now.getTime() - (days / 2) * 86400000)
  const fmtDate = (d: Date) => `${d.toLocaleString('default', { month: 'short' })} ${d.getDate()}`

  const chartW = 360
  const chartH = 150
  const padX = 0
  const padY = 10

  const toX = (i: number) => padX + (i / (dataPoints.length - 1)) * (chartW - padX * 2)
  const toY = (v: number) => padY + (1 - (v - dataMin) / dataRange) * (chartH - padY * 2)

  const linePath = dataPoints.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`).join(' ')

  const typLowY = toY(metric.typicalLow)
  const typHighY = toY(metric.typicalHigh)
  const avgY = toY(metric.avgValue)

  return (
    <div style={{ minHeight: '100vh', padding: '0 20px 40px', background: 'var(--bg-primary)', animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 0 24px' }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>&larr;</button>
        <h1 style={{ fontSize: 14, fontWeight: 600, letterSpacing: 1.5, color: 'var(--text-secondary)' }}>TREND</h1>
      </header>

      {/* Metric pill */}
      <div style={{
        ...cardStyle, padding: '14px 18px', marginBottom: 24,
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: metric.color, opacity: 0.8 }} />
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: 0.3, flex: 1 }}>
          {metric.label}
        </span>
      </div>

      {/* Average + range toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: 0.5, marginBottom: 4 }}>Average</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 700, color: 'var(--text-primary)' }}>
              {metric.avgValue >= 100 ? Math.round(metric.avgValue).toLocaleString() : metric.avgValue}
            </span>
            {metric.unit && <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{metric.unit}</span>}
          </div>
          <div style={{
            fontSize: 12, fontWeight: 500, marginTop: 4,
            color: isUp ? '#22C55E' : changePct < 0 ? '#E5383B' : 'var(--text-muted)',
          }}>
            {isUp ? '\u2191' : changePct < 0 ? '\u2193' : '\u2022'} {Math.abs(changePct).toFixed(0)}% vs prior {range === 'W' ? 'week' : range === 'M' ? 'month' : '6 months'}
          </div>
        </div>

        <div style={{ display: 'flex', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
          {(['W', 'M', '6M'] as Range[]).map(r => (
            <button key={r} type="button" onClick={() => setRange(r)} style={{
              padding: '8px 14px', border: 'none', cursor: 'pointer',
              fontSize: 12, fontWeight: range === r ? 600 : 400,
              background: range === r ? 'var(--border-color)' : 'transparent',
              color: range === r ? 'var(--text-primary)' : 'var(--text-muted)',
              transition: 'all 0.15s',
            }}>{r}</button>
          ))}
        </div>
      </div>

      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 24 }}>
        {metric.description}
      </p>

      {/* Typical range legend */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginBottom: 6 }}>
        <div style={{ width: 12, height: 6, background: `${metric.color}18`, border: `1px solid ${metric.color}30`, borderRadius: 2 }} />
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Typical range</span>
      </div>

      {/* Chart */}
      <div style={{ ...cardStyle, padding: '16px 12px', marginBottom: 20, overflow: 'hidden' }}>
        <div style={{ position: 'relative', height: chartH }}>
          <svg width="100%" height={chartH} viewBox={`0 0 ${chartW} ${chartH}`} preserveAspectRatio="none" style={{ display: 'block' }}>
            <rect x={0} y={typHighY} width={chartW} height={typLowY - typHighY}
              fill={`${metric.color}0D`} stroke={`${metric.color}1A`} strokeWidth={0.5} rx={2} />

            <line x1={0} y1={avgY} x2={chartW} y2={avgY}
              stroke={metric.color} strokeWidth={0.8} strokeDasharray="3 3" opacity={0.35} />

            <path d={linePath} fill="none" stroke={metric.color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />

            <circle cx={toX(dataPoints.length - 1)} cy={toY(dataPoints[dataPoints.length - 1])} r={3.5}
              fill={metric.color} stroke="var(--bg-primary)" strokeWidth={2} />

            <text x={toX(dataPoints.length - 1) - 8} y={toY(dataPoints[dataPoints.length - 1]) - 10}
              fill={metric.color} fontSize={10} fontFamily="'JetBrains Mono', monospace" fontWeight={600}>
              {dataPoints[dataPoints.length - 1] >= 100 ? Math.round(dataPoints[dataPoints.length - 1]) : dataPoints[dataPoints.length - 1].toFixed(1)}
            </text>
          </svg>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, padding: '0 4px' }}>
          <span style={xLabel}>{fmtDate(startDate)}</span>
          <span style={xLabel}>{fmtDate(midDate)}</span>
          <span style={xLabel}>{fmtDate(now)}</span>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 20 }}>
        <MiniStat label="Current" value={metric.avgValue >= 100 ? Math.round(metric.avgValue).toString() : metric.avgValue.toString()} color={metric.color} />
        <MiniStat label="Previous" value={metric.prevAvg >= 100 ? Math.round(metric.prevAvg).toString() : metric.prevAvg.toString()} color="var(--text-muted)" />
        <MiniStat label="Change" value={`${changePct >= 0 ? '+' : ''}${changePct.toFixed(1)}%`} color={isUp ? '#22C55E' : '#E5383B'} />
      </div>

      {/* Typical range bar */}
      <div style={{ ...cardStyle, padding: 18, textAlign: 'left' }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: 0.5, marginBottom: 12 }}>Typical Range</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--border-color)', position: 'relative', overflow: 'visible' }}>
            <div style={{
              position: 'absolute',
              left: `${((metric.typicalLow - dataMin) / dataRange) * 100}%`,
              width: `${((metric.typicalHigh - metric.typicalLow) / dataRange) * 100}%`,
              height: '100%', borderRadius: 3, background: `${metric.color}30`,
            }} />
            <div style={{
              position: 'absolute',
              left: `${((metric.avgValue - dataMin) / dataRange) * 100}%`,
              top: -3, width: 12, height: 12, borderRadius: '50%',
              background: metric.color, border: '2px solid var(--bg-primary)',
              transform: 'translateX(-50%)',
            }} />
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>{metric.typicalLow}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>{metric.typicalHigh}</span>
        </div>
      </div>
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={cardStyle}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
    </div>
  )
}

const cardStyle: React.CSSProperties = {
  background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius)', padding: 14, textAlign: 'center',
}
const backBtnStyle: React.CSSProperties = { background: 'none', border: 'none', color: 'var(--text-primary)', fontSize: 20, cursor: 'pointer', padding: 4 }
const xLabel: React.CSSProperties = { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }

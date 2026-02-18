import { useState } from 'react'
import { useNavigate, type NavigateFunction } from 'react-router-dom'
import { useAppSelector } from '../store'

export default function DashboardScreen() {
  const navigate = useNavigate()

  return (
    <div style={{ minHeight: '100vh', padding: '0 20px 40px', background: 'var(--bg-primary)', animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 0 24px' }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>&larr;</button>
        <h1 style={{ fontSize: 14, fontWeight: 600, letterSpacing: 1.5, color: 'var(--text-secondary)' }}>DASHBOARD</h1>
      </header>

      <MetricsTab navigate={navigate} />
    </div>
  )
}

/* ═══════════════════════════════════════════════════════
   METRICS TAB — Clean data rows with colored dots
   ═══════════════════════════════════════════════════════ */
interface MetricRow {
  id: string
  label: string
  value: string
  prev?: string
  trend?: 'up' | 'down' | 'flat'
  color: string
}

function MetricsTab({ navigate }: { navigate: NavigateFunction }) {
  const recovery = useAppSelector(s => s.recovery.recovery)
  const sleep = useAppSelector(s => s.recovery.lastSleep)

  const allMetrics: MetricRow[] = [
    { id: 'm1', label: 'Day Strain', value: '13.1', prev: '11.3', trend: 'up', color: '#E5383B' },
    { id: 'm2', label: 'Weight', value: '75.0 kg', prev: '75.0', trend: 'flat', color: 'var(--text-secondary)' },
    { id: 'm3', label: 'Restorative Sleep', value: '54%', prev: '48%', trend: 'up', color: '#2563EB' },
    { id: 'm4', label: 'Restorative Hours', value: '2:56', prev: '3:41', trend: 'down', color: '#2563EB' },
    { id: 'm5', label: 'Sleep Debt', value: '1:20', prev: '0:37', trend: 'up', color: '#E5383B' },
    { id: 'm6', label: 'Sleep Needed', value: '7:51', prev: '7:57', trend: 'down', color: '#2563EB' },
    { id: 'm7', label: 'VO\u2082 Max', value: '44', prev: '45', trend: 'down', color: '#22C55E' },
    { id: 'm8', label: 'Time in Bed', value: '5:23', prev: '7:50', trend: 'down', color: '#2563EB' },
    { id: 'm9', label: 'Sleep Efficiency', value: '96%', prev: '93%', trend: 'up', color: '#2563EB' },
    { id: 'm10', label: 'Hours of Sleep', value: `${(sleep.totalDuration / 60).toFixed(1)}h`, prev: '7.2h', trend: 'down', color: '#2563EB' },
    { id: 'm11', label: 'HR Zones 1-3 (Weekly)', value: '2:59', prev: '2:08', trend: 'up', color: '#22C55E' },
    { id: 'm12', label: 'HR Zones 4-5 (Weekly)', value: '0:18', prev: '0:07', trend: 'up', color: '#E5383B' },
    { id: 'm13', label: 'Sleep Consistency', value: '49%', prev: '49%', trend: 'flat', color: '#2563EB' },
    { id: 'm14', label: 'Heart Rate Variability', value: `${recovery.hrv} ms`, prev: '42', trend: recovery.hrv > 42 ? 'up' : 'down', color: '#2563EB' },
    { id: 'm15', label: 'Resting Heart Rate', value: `${recovery.restingHR} bpm`, prev: '53', trend: recovery.restingHR < 53 ? 'up' : 'down', color: '#E5383B' },
    { id: 'm16', label: 'Sleep Performance', value: `${sleep.sleepScore}%`, prev: '85%', trend: sleep.sleepScore > 85 ? 'up' : 'down', color: '#2563EB' },
    { id: 'm17', label: 'Steps', value: '4,200', prev: '5,800', trend: 'down', color: '#22C55E' },
    { id: 'm18', label: 'Calories', value: '1,240', prev: '1,450', trend: 'down', color: '#E5383B' },
    { id: 'm19', label: 'Stress Monitor', value: '32', prev: '28', trend: 'up', color: '#E5383B' },
    { id: 'm20', label: 'Strain & Recovery', value: `${recovery.overall}%`, prev: '72%', trend: recovery.overall > 72 ? 'up' : 'down', color: '#22C55E' },
    { id: 'm21', label: 'Respiratory Rate', value: '14.2', prev: '14.5', trend: 'down', color: '#2563EB' },
  ]

  const [search, setSearch] = useState('')
  const filtered = search
    ? allMetrics.filter(m => m.label.toLowerCase().includes(search.toLowerCase()))
    : allMetrics

  return (
    <div>
      <input
        type="text" placeholder="Search metrics..."
        value={search} onChange={e => setSearch(e.target.value)}
        style={{
          width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)', marginBottom: 16,
          background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)',
          fontSize: 13, outline: 'none', boxSizing: 'border-box',
        }}
      />

      {filtered.map(m => (
        <div key={m.id} onClick={() => navigate(`/vitals/metric/${m.id}`)} style={{
          ...card, padding: '14px 16px', marginBottom: 6, textAlign: 'left',
          display: 'flex', alignItems: 'center', gap: 12,
          cursor: 'pointer', transition: 'border-color 0.15s',
        }}>
          {/* Colored dot instead of emoji */}
          <span style={{
            width: 8, height: 8, borderRadius: '50%', background: m.color,
            flexShrink: 0, opacity: 0.7,
          }} />
          <span style={{ flex: 1, fontSize: 13, fontWeight: 400, color: 'var(--text-secondary)', letterSpacing: 0.2 }}>{m.label}</span>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: m.color }}>{m.value}</div>
            {m.prev && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 2 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{m.prev}</span>
                {m.trend && m.trend !== 'flat' && (
                  <span style={{
                    fontSize: 10, fontWeight: 600,
                    color: m.trend === 'up' ? '#22C55E' : '#E5383B',
                  }}>{m.trend === 'up' ? '\u2191' : '\u2193'}</span>
                )}
                {m.trend === 'flat' && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>&bull;</span>}
              </div>
            )}
          </div>
          <span style={{ color: 'var(--border-color)', fontSize: 14, flexShrink: 0 }}>&rsaquo;</span>
        </div>
      ))}

      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontSize: 13 }}>
          No metrics match &ldquo;{search}&rdquo;
        </div>
      )}
    </div>
  )
}

const card: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 14, textAlign: 'center',
}
const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: 'var(--text-primary)', fontSize: 20, cursor: 'pointer', padding: 4 }

import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

export default function DashboardPreviewCard() {
  const navigate = useNavigate()
  const wearableMetrics = useAppSelector(s => s.wearable.metrics)
  const recovery = useAppSelector(s => s.recovery.recovery)

  const getValue = (key: string) => {
    const m = wearableMetrics.find(d => d.metric === key)
    return m ? m.value : null
  }

  const rhr = getValue('resting_heart_rate') ?? recovery.restingHR ?? 52
  const hrv = getValue('heart_rate_variability') ?? recovery.hrv ?? 45
  const steps = getValue('steps') ?? 4200
  const cal = getValue('calories_total') ?? 1240

  const compact = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : `${n}`

  const metrics = [
    { label: 'RHR', value: `${rhr}`, color: '#E5383B' },
    { label: 'HRV', value: `${hrv}`, color: '#FFFFFF' },
    { label: 'Steps', value: compact(Number(steps)), color: '#FFFFFF' },
    { label: 'Cal', value: compact(Number(cal)), color: '#FFFFFF' },
  ]

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate('/vitals')}
      onKeyDown={e => e.key === 'Enter' && navigate('/vitals')}
      style={{
        background: '#0C0C0C',
        border: '1px solid #1A1A1A',
        borderRadius: 14,
        padding: '16px 18px',
        marginBottom: 16,
        cursor: 'pointer',
        transition: 'border-color 0.2s',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: '#FFFFFF', letterSpacing: 0.5 }}>Vitals</span>
        <span style={{ fontSize: 10, color: '#888888', letterSpacing: 0.5 }}>View all →</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {metrics.map(m => (
          <div key={m.label} style={{ textAlign: 'center', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 700, color: '#FFFFFF', lineHeight: 1,
            }}>
              {m.value}
            </div>
            <div style={{ fontSize: 10, color: '#444444', marginTop: 6, letterSpacing: 0.5 }}>
              {m.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

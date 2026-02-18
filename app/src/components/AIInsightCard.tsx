import { useState } from 'react'
import { useAppSelector } from '../store'

export default function AIInsightCard() {
  const [expanded, setExpanded] = useState(false)
  const hrv = useAppSelector(s => s.recovery.lastSleep.hrvAvg)
  const recovery = useAppSelector(s => s.recovery.recovery)

  const headline = `Your HRV is trending up 8% this week — sitting at ${hrv}ms.`
  const detail = recovery.status === 'green'
    ? 'Recovery is green. Great day for high strain — push hard if you have a session planned.'
    : recovery.status === 'yellow'
    ? `Recovery is ${recovery.overall}%. Good for moderate intensity. Don't go all-out — save the max effort for a green day.`
    : 'Recovery is red. Consider a light session or active recovery today. Your body needs a break.'

  return (
    <div role="button" tabIndex={0} onClick={() => setExpanded(!expanded)} onKeyDown={e => e.key === 'Enter' && setExpanded(!expanded)} style={{
      background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
      padding: 20, marginBottom: 16, cursor: 'pointer', transition: 'border-color 0.2s',
    }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFFFFF', marginTop: 7, flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 500, marginBottom: 4, lineHeight: 1.4, color: '#FFFFFF' }}>{headline}</div>
          {expanded && (
            <div style={{ fontSize: 13, color: '#888888', lineHeight: 1.5, marginTop: 8 }}>{detail}</div>
          )}
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginTop: 8, letterSpacing: 1 }}>
            {expanded ? 'TAP TO COLLAPSE' : 'TAP TO EXPAND'}
          </div>
        </div>
      </div>
    </div>
  )
}

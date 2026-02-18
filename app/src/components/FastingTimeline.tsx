import type { FastingWindow } from '../types'

/**
 * FastingTimeline — 24h horizontal bar showing eating/fasting windows.
 */
export default function FastingTimeline({ fasting, onToggle }: {
  fasting: FastingWindow
  onToggle: () => void
}) {
  const { protocol, fastStartHour, fastEndHour, isCurrentlyEating } = fasting
  const currentHour = new Date().getHours() + new Date().getMinutes() / 60

  // Calculate the eating window as a percentage of 24h
  const eatStart = fastEndHour
  const eatEnd = fastStartHour
  const eatWidthPct = ((eatEnd - eatStart + 24) % 24) / 24 * 100
  const eatLeftPct = (eatStart / 24) * 100
  const nowPct = (currentHour / 24) * 100

  // Hours labels
  const labels = [0, 6, 12, 18]

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5 }}>FASTING WINDOW</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: '#FFFFFF' }}>{protocol}</span>
            <span style={{
              padding: '2px 8px', borderRadius: 10,
              background: isCurrentlyEating ? 'rgba(34,197,94,0.12)' : 'rgba(229,56,59,0.12)',
fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, letterSpacing: 1,
            color: isCurrentlyEating ? '#22C55E' : '#E5383B',
            }}>
              {isCurrentlyEating ? 'EATING' : 'FASTING'}
            </span>
          </div>
        </div>
        <button type="button" onClick={onToggle} style={{
          padding: '6px 12px', borderRadius: 8,
          background: isCurrentlyEating ? 'rgba(229,56,59,0.1)' : 'rgba(34,197,94,0.1)',
          border: `1px solid ${isCurrentlyEating ? 'rgba(229,56,59,0.2)' : 'rgba(34,197,94,0.2)'}`,
          color: isCurrentlyEating ? '#E5383B' : '#22C55E',
          fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, letterSpacing: 1,
          cursor: 'pointer',
        }}>
          {isCurrentlyEating ? 'START FAST' : 'BREAK FAST'}
        </button>
      </div>

      {/* Timeline bar */}
      <div style={{ position: 'relative', height: 28, marginBottom: 4 }}>
        {/* Fasting background (full bar) */}
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 6,
          background: 'rgba(184,92,92,0.08)', border: '1px solid rgba(184,92,92,0.1)',
        }} />
        {/* Eating window */}
        <div style={{
          position: 'absolute', top: 0, bottom: 0, borderRadius: 6,
          left: `${eatLeftPct}%`, width: `${eatWidthPct}%`,
          background: 'rgba(123,166,140,0.15)', border: '1px solid rgba(123,166,140,0.2)',
        }} />
        {/* Current time marker */}
        <div style={{
          position: 'absolute', top: -2, bottom: -2,
          left: `${nowPct}%`, width: 2, borderRadius: 1,
          background: '#FFFFFF',
          boxShadow: '0 0 6px rgba(232,232,236,0.3)',
        }} />
      </div>

      {/* Hour labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 2px' }}>
        {labels.map(h => (
          <span key={h} style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444',
          }}>
            {h === 0 ? '12A' : h < 12 ? `${h}A` : h === 12 ? '12P' : `${h - 12}P`}
          </span>
        ))}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>12A</span>
      </div>
    </div>
  )
}

const card: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16,
}

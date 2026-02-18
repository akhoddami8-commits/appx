import type { Supplement } from '../types'

const SIZE = 44
const STROKE = 3.5
const R = (SIZE - STROKE) / 2
const CIRC = 2 * Math.PI * R

export default function SupplementCard({ supplement, onToggle }: {
  supplement: Supplement
  onToggle: () => void
}) {
  const { name, dosage, taken, takenAt, color, icon } = supplement

  return (
    <button type="button" onClick={onToggle} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
      padding: '12px 6px', borderRadius: 12,
      background: taken ? `${color}08` : '#0C0C0C',
      border: `1px solid ${taken ? `${color}22` : '#1A1A1A'}`,
      cursor: 'pointer', transition: 'all 0.2s',
      minWidth: 0,
    }}>
      {/* Ring with icon */}
      <div style={{ position: 'relative', width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE}>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="#1A1A1A" strokeWidth={STROKE} />
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none"
            stroke={taken ? color : '#1A1A1A'} strokeWidth={STROKE} strokeLinecap="round"
            strokeDasharray={CIRC} strokeDashoffset={taken ? 0 : CIRC}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s' }}
          />
        </svg>
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {taken ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: '#444444' }}>{icon}</span>
          )}
        </div>
      </div>

      {/* Name + dosage */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 10, fontWeight: 600, color: taken ? '#FFFFFF' : '#888888',
          lineHeight: 1.2, transition: 'color 0.2s',
        }}>{name}</div>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginTop: 2,
        }}>{dosage}</div>
      </div>

      {/* Taken time */}
      {taken && takenAt && (
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, color: `${color}AA`,
        }}>
          {takenAt}
        </div>
      )}
    </button>
  )
}

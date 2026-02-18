/**
 * MacroRings — 3 circular rings for Protein / Carbs / Fat
 */

interface MacroRingData {
  label: string
  current: number
  target: number
  unit: string
  color: string
}

const SIZE = 72
const STROKE = 6
const R = (SIZE - STROKE) / 2
const CIRC = 2 * Math.PI * R

export default function MacroRings({ protein, carbs, fat }: {
  protein: { current: number; target: number }
  carbs: { current: number; target: number }
  fat: { current: number; target: number }
}) {
  const rings: MacroRingData[] = [
    { label: 'Protein', current: protein.current, target: protein.target, unit: 'g', color: '#E5383B' },
    { label: 'Carbs', current: carbs.current, target: carbs.target, unit: 'g', color: '#22C55E' },
    { label: 'Fat', current: fat.current, target: fat.target, unit: 'g', color: '#2563EB' },
  ]

  return (
    <div style={{ display: 'flex', justifyContent: 'space-around', padding: '4px 0' }}>
      {rings.map(r => {
        const pct = Math.min(1, r.current / r.target)
        const offset = CIRC * (1 - pct)
        return (
          <div key={r.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{ position: 'relative', width: SIZE, height: SIZE }}>
              <svg width={SIZE} height={SIZE}>
                <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="#1A1A1A" strokeWidth={STROKE} />
                <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none"
                  stroke={r.color} strokeWidth={STROKE} strokeLinecap="round"
                  strokeDasharray={CIRC} strokeDashoffset={offset}
                  transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                  style={{
                    transition: 'stroke-dashoffset 0.8s ease',
                    filter: pct > 0.8 ? `drop-shadow(0 0 4px ${r.color}44)` : 'none',
                  }}
                />
              </svg>
              <div style={{
                position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
              }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: r.color, lineHeight: 1 }}>
                  {Math.round(r.current)}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', lineHeight: 1, marginTop: 2 }}>
                  /{r.target}{r.unit}
                </div>
              </div>
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888', letterSpacing: 1 }}>
              {r.label.toUpperCase()}
            </div>
          </div>
        )
      })}
    </div>
  )
}

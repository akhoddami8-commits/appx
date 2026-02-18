import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'

const SIZE = 200
const STROKE = 12
const GAP = 3

function tipPosition(cx: number, cy: number, r: number, pct: number) {
  const angle = (Math.min(pct, 99.5) / 100) * 2 * Math.PI - Math.PI / 2
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
}

function lerpColor(a: string, b: string, t: number): string {
  const parse = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
  const ca = parse(a), cb = parse(b)
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t)
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t)
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t)
  return `#${[r, g, bl].map(v => v.toString(16).padStart(2, '0')).join('')}`
}

const RING_GREY = '#1A1A1A'

function dynamicColor(baseColor: string, pct: number): string {
  const t = Math.min(1, Math.max(0, pct / 100))
  const eased = t * t * (3 - 2 * t)
  return lerpColor(RING_GREY, baseColor, eased)
}

export default function PerfectDayRings() {
  const navigate = useNavigate()
  const pd = useAppSelector(s => s.recovery.perfectDay)
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    const t = requestAnimationFrame(() => setAnimated(true))
    return () => cancelAnimationFrame(t)
  }, [])

  const r1 = (SIZE - STROKE) / 2
  const r2 = r1 - STROKE - GAP
  const r3 = r2 - STROKE - GAP
  const svgSize = SIZE + 20
  const cx = svgSize / 2
  const cy = svgSize / 2
  const circ = (r: number) => 2 * Math.PI * r
  const off = (r: number, pct: number) => circ(r) * (1 - Math.min(pct / 100, 1))

  const perfectPct = Math.round((pd.nutrition.percentage + pd.recovery.percentage + pd.strain.percentage) / 3)

  const baseColors = { nut: '#22C55E', rec: '#2563EB', str: '#E5383B' }

  const rings = [
    { r: r1, pct: pd.nutrition.percentage, baseColor: baseColors.nut, color: dynamicColor(baseColors.nut, pd.nutrition.percentage), id: 'nut', label: 'Nutrition', closed: pd.nutrition.isClosed, onClick: () => navigate('/fuel') },
    { r: r2, pct: pd.recovery.percentage, baseColor: baseColors.rec, color: dynamicColor(baseColors.rec, pd.recovery.percentage), id: 'rec', label: 'Sleep', closed: pd.recovery.isClosed, onClick: () => navigate('/sleep') },
    { r: r3, pct: pd.strain.percentage, baseColor: baseColors.str, color: dynamicColor(baseColors.str, pd.strain.percentage), id: 'str', label: 'Strain', closed: pd.strain.isClosed, onClick: () => {} },
  ]

  return (
    <div style={{ textAlign: 'center', marginBottom: 16, position: 'relative' }}>
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <svg width={svgSize} height={svgSize}>
          {rings.map(ring => (
            <circle key={`bg-${ring.id}`} cx={cx} cy={cy} r={ring.r}
              fill="none" stroke={RING_GREY} strokeWidth={STROKE} />
          ))}
          {rings.map(ring => {
            const displayPct = animated ? ring.pct : 0
            const tip = tipPosition(cx, cy, ring.r, displayPct)
            return (
              <g key={`arc-${ring.id}`} style={{ cursor: 'pointer' }} onClick={ring.onClick}>
                <circle cx={cx} cy={cy} r={ring.r} fill="none"
                  stroke={ring.color} strokeWidth={STROKE}
                  strokeLinecap="round"
                  strokeDasharray={circ(ring.r)}
                  strokeDashoffset={off(ring.r, displayPct)}
                  transform={`rotate(-90 ${cx} ${cy})`}
                  style={{
                    transition: animated ? 'stroke-dashoffset 1.4s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
                  }}
                />
                {displayPct > 3 && (
                  <circle cx={tip.x} cy={tip.y} r={STROKE / 2 - 0.5}
                    fill={ring.baseColor}
                    style={{
                      transition: 'cx 1.4s cubic-bezier(0.4, 0, 0.2, 1), cy 1.4s cubic-bezier(0.4, 0, 0.2, 1)',
                      opacity: animated ? 0.9 : 0,
                    }}
                  />
                )}
              </g>
            )
          })}
        </svg>

        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center', pointerEvents: 'none',
        }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 700,
            color: '#FFFFFF', lineHeight: 1, letterSpacing: -1,
          }}>
            {perfectPct}
            <span style={{ fontSize: 16, fontWeight: 500, color: '#444444' }}>%</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 18, marginTop: 10 }}>
        {rings.map(ring => (
          <div key={ring.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: ring.closed ? ring.baseColor : RING_GREY,
              transition: 'background 0.6s',
            }} />
            <span style={{ fontSize: 11, color: '#444444', letterSpacing: 0.2 }}>
              {ring.closed ? `${ring.label}` : `${ring.label} ${ring.pct}%`}
            </span>
          </div>
        ))}
      </div>

      {pd.isPerfectDay && (
        <div style={{
          fontSize: 11, fontWeight: 600, color: '#FFFFFF',
          marginTop: 8, letterSpacing: 2,
        }}>
          PERFECT DAY
        </div>
      )}
    </div>
  )
}

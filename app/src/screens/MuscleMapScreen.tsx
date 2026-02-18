import { useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector } from '../store'
import { calculateMuscleActivation, calculateDayVolume } from '../store/slices/programSlice'
import type { MuscleGroup, MuscleActivation } from '../types/program'

// ─── Heat colors by level (0–5) ─────────────────────────────

const HEAT_COLORS = ['#1A1A1A', '#22C55E40', '#22C55E', '#F59E0B', '#E5383B', '#FF1A1A']

const HEAT_LABELS: Record<number, string> = {
  0: '',
  1: 'LOW',
  2: 'MOD',
  3: 'MOD',
  4: 'HIGH',
  5: 'MAX',
}

function heatColor(level: number): string {
  return HEAT_COLORS[Math.min(level, 5)]
}

// ─── Muscle ↔ SVG region definitions ────────────────────────

interface MuscleRegion {
  type: 'ellipse' | 'rect' | 'path'
  props: Record<string, string | number>
  labelX: number
  labelY: number
  side: 'left' | 'right' | 'center'
}

const FRONT_MUSCLES: Record<string, MuscleRegion> = {
  neck: { type: 'ellipse', props: { cx: 100, cy: 62, rx: 10, ry: 8 }, labelX: 100, labelY: 50, side: 'center' },
  traps: { type: 'path', props: { d: 'M80,70 L100,58 L120,70 L112,82 L88,82 Z' }, labelX: 28, labelY: 78, side: 'left' },
  front_delts: { type: 'ellipse', props: { cx: 65, cy: 92, rx: 14, ry: 11 }, labelX: 26, labelY: 95, side: 'left' },
  chest: { type: 'path', props: { d: 'M72,95 Q100,88 128,95 Q130,110 120,118 Q100,122 80,118 Q70,110 72,95 Z' }, labelX: 100, labelY: 106, side: 'center' },
  biceps: { type: 'ellipse', props: { cx: 52, cy: 128, rx: 9, ry: 18 }, labelX: 18, labelY: 130, side: 'left' },
  forearms: { type: 'ellipse', props: { cx: 46, cy: 168, rx: 7, ry: 16 }, labelX: 14, labelY: 170, side: 'left' },
  abs: { type: 'path', props: { d: 'M85,125 L115,125 L113,178 Q100,182 87,178 Z' }, labelX: 100, labelY: 152, side: 'center' },
  obliques: { type: 'path', props: { d: 'M77,135 L85,130 L87,175 L78,168 Z' }, labelX: 28, labelY: 155, side: 'left' },
  quads: { type: 'path', props: { d: 'M78,195 L92,190 L95,270 L75,270 Q72,230 78,195 Z' }, labelX: 30, labelY: 240, side: 'left' },
}

const BACK_MUSCLES: Record<string, MuscleRegion> = {
  traps: { type: 'path', props: { d: 'M80,68 L100,58 L120,68 L115,88 L85,88 Z' }, labelX: 100, labelY: 74, side: 'center' },
  rear_delts: { type: 'ellipse', props: { cx: 65, cy: 90, rx: 13, ry: 10 }, labelX: 24, labelY: 92, side: 'left' },
  upper_back: { type: 'path', props: { d: 'M78,90 L100,85 L122,90 L120,120 L80,120 Z' }, labelX: 100, labelY: 104, side: 'center' },
  lats: { type: 'path', props: { d: 'M72,105 L80,100 L85,145 L70,140 Z' }, labelX: 24, labelY: 125, side: 'left' },
  lower_back: { type: 'rect', props: { x: 86, y: 148, width: 28, height: 28, rx: 4 }, labelX: 100, labelY: 162, side: 'center' },
  triceps: { type: 'ellipse', props: { cx: 52, cy: 126, rx: 9, ry: 18 }, labelX: 18, labelY: 128, side: 'left' },
  glutes: { type: 'path', props: { d: 'M76,182 Q100,175 124,182 Q126,200 118,208 Q100,212 82,208 Q74,200 76,182 Z' }, labelX: 100, labelY: 196, side: 'center' },
  hamstrings: { type: 'path', props: { d: 'M78,215 L94,210 L96,280 L75,280 Q72,248 78,215 Z' }, labelX: 28, labelY: 250, side: 'left' },
  calves: { type: 'path', props: { d: 'M80,290 L92,288 L90,350 L78,350 Q76,320 80,290 Z' }, labelX: 30, labelY: 322, side: 'left' },
}

// Build region list including mirrored bilateral muscles
function getMirroredRegions(regions: Record<string, MuscleRegion>): [string, MuscleRegion, boolean][] {
  const result: [string, MuscleRegion, boolean][] = []
  const bilateral = new Set(['front_delts', 'rear_delts', 'biceps', 'triceps', 'forearms', 'quads', 'hamstrings', 'calves', 'obliques', 'lats'])

  for (const [name, region] of Object.entries(regions)) {
    result.push([name, region, false])
    if (bilateral.has(name)) {
      result.push([name, region, true])
    }
  }
  return result
}

// ─── Body outline SVG paths ─────────────────────────────────

const BODY_OUTLINE = `
  M100,8 Q120,8 125,25 Q128,35 124,50 L118,55 L120,68
  Q135,72 145,82 L150,95 L155,120 L158,150 L155,175 L148,185
  Q146,186 145,188 L138,185
  L130,190 Q126,210 126,240 L128,270 Q130,295 128,320
  L126,340 Q125,355 120,365 L108,370 L100,372
  L92,370 L80,365 Q75,355 74,340 L72,320 Q70,295 72,270
  L74,240 Q74,210 70,190 L62,185 Q54,186 52,185
  L45,175 L42,150 L45,120 L50,95 L55,82 Q65,72 80,68
  L82,55 L76,50 Q72,35 75,25 Q80,8 100,8 Z
`

// ─── Pulsing keyframe CSS ───────────────────────────────────

const pulseKeyframes = `
@keyframes pulseHeat {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
`

// ─── Component ──────────────────────────────────────────────

export default function MuscleMapScreen() {
  const navigate = useNavigate()
  const { programId, dayNumber } = useParams<{ programId: string; dayNumber: string }>()
  const [view, setView] = useState<'front' | 'back'>('front')

  const program = useAppSelector(s => s.program.programs.find(p => p.id === programId))
  const day = program?.days.find(d => d.day_number === Number(dayNumber))

  const activations = useMemo(
    () => calculateMuscleActivation(day?.exercises || []),
    [day?.exercises]
  )

  const volume = useMemo(
    () => calculateDayVolume(day?.exercises || []),
    [day?.exercises]
  )

  const activationMap = useMemo(() => {
    const map = new Map<string, MuscleActivation>()
    for (const a of activations) {
      map.set(a.muscle, a)
    }
    return map
  }, [activations])

  const getActivation = (muscle: string): MuscleActivation | undefined => activationMap.get(muscle as MuscleGroup)
  const maxScore = activations.length > 0 ? activations[0].score : 1

  // ─── Guard ──────────────────────────────────────────────

  if (!program || !day) {
    return (
      <div style={{ minHeight: '100vh', background: '#000', padding: 20, maxWidth: 480, margin: '0 auto' }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>‹</button>
        <p style={{ color: '#555', marginTop: 24, fontFamily: 'var(--font-mono)', fontSize: 13 }}>Day not found.</p>
      </div>
    )
  }

  // ─── SVG body rendering ─────────────────────────────────

  function renderBodySVG(muscles: Record<string, MuscleRegion>) {
    const regions = getMirroredRegions(muscles)

    return (
      <svg viewBox="0 0 200 400" style={{ width: 140, height: 260, display: 'block', margin: '0 auto' }}>
        {/* Body outline */}
        <path d={BODY_OUTLINE} fill="#111" stroke="#222" strokeWidth={0.8} />

        {/* Muscle regions */}
        {regions.map(([name, region, isMirrored], i) => {
          const activation = getActivation(name)
          const level = activation?.heatLevel ?? 0
          const color = heatColor(level)
          const isMax = level === 5

          const props = isMirrored ? mirrorRegionProps(region) : region.props

          const style: React.SVGAttributes<SVGElement>['style'] = {
            transition: 'fill 0.3s',
            ...(isMax ? {
              animation: 'pulseHeat 2s ease-in-out infinite',
              filter: 'drop-shadow(0 0 6px #E5383B80)',
            } : {}),
          }

          if (region.type === 'ellipse') {
            return <ellipse key={`${name}-${i}`} {...(props as any)} fill={color} style={style} />
          }
          if (region.type === 'rect') {
            return <rect key={`${name}-${i}`} {...(props as any)} fill={color} style={style} />
          }
          return <path key={`${name}-${i}`} {...(props as any)} fill={color} style={style} />
        })}
      </svg>
    )
  }

  function mirrorRegionProps(region: MuscleRegion): Record<string, string | number> {
    const p = { ...region.props }
    if (region.type === 'ellipse' && typeof p.cx === 'number') {
      return { ...p, cx: 200 - p.cx }
    }
    if (region.type === 'rect' && typeof p.x === 'number') {
      return { ...p, x: 200 - p.x - ((p.width as number) || 0) }
    }
    if (region.type === 'path' && typeof p.d === 'string') {
      return { ...p, d: mirrorSvgPath(p.d) }
    }
    return p
  }

  function mirrorSvgPath(d: string): string {
    return d.replace(/([\d.]+),([\d.]+)/g, (_match, x, y) => {
      return `${200 - parseFloat(x)},${y}`
    }).replace(/([MLQC])\s*([\d.]+)/g, (_match, cmd, x) => {
      return `${cmd}${200 - parseFloat(x)}`
    })
  }

  // ─── Floating labels ──────────────────────────────────────

  function renderLabels(muscles: Record<string, MuscleRegion>) {
    return Object.entries(muscles).map(([name, region]) => {
      const activation = getActivation(name)
      if (!activation || activation.heatLevel === 0) return null

      const color = heatColor(activation.heatLevel)
      const label = HEAT_LABELS[activation.heatLevel]
      const isLeft = region.side === 'left'
      const isCenter = region.side === 'center'

      const xPct = (region.labelX / 200) * 100
      const yPct = (region.labelY / 400) * 100

      return (
        <div
          key={name}
          style={{
            position: 'absolute',
            left: `${xPct}%`,
            top: `${yPct}%`,
            transform: isCenter ? 'translate(-50%, -50%)' : isLeft ? 'translate(-100%, -50%)' : 'translate(0, -50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {isLeft && (
            <>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, fontWeight: 600, color, letterSpacing: 0.5, textTransform: 'uppercase' }}>
                {name.replace('_', ' ')}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 7, color, opacity: 0.7 }}>
                {label}
              </span>
            </>
          )}
          {isCenter && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 7, fontWeight: 600, color, letterSpacing: 0.3, opacity: 0.8 }}>
              {label}
            </span>
          )}
        </div>
      )
    })
  }

  const currentMuscles = view === 'front' ? FRONT_MUSCLES : BACK_MUSCLES

  return (
    <div style={pageStyle}>
      <style>{pulseKeyframes}</style>

      {/* ─── Top Bar ──────────────────────────────────────── */}
      <header style={headerStyle}>
        <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>‹</button>
        <span style={headerTitleStyle}>MUSCLE MAP</span>
        <button type="button" onClick={() => setView(v => v === 'front' ? 'back' : 'front')} style={rotateBtnStyle}>↻</button>
      </header>

      {/* ─── Workout Label ────────────────────────────────── */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>{day.name}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#555', marginTop: 4 }}>
          {volume.exerciseCount} exercises · {volume.totalSets} sets · ~{volume.totalReps} reps
        </div>
      </div>

      {/* ─── Body SVG with Labels ─────────────────────────── */}
      <div style={{ position: 'relative', width: 200, margin: '0 auto', marginBottom: 12 }}>
        <div style={{ position: 'relative', width: '100%' }}>
          {renderBodySVG(currentMuscles)}
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {renderLabels(currentMuscles)}
          </div>
        </div>
      </div>

      {/* ─── View Indicator ───────────────────────────────── */}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#333', textAlign: 'center', letterSpacing: 2, marginBottom: 4 }}>
        {view === 'front' ? 'ANTERIOR VIEW' : 'POSTERIOR VIEW'}
      </div>

      {/* ─── Rotate Divider ───────────────────────────────── */}
      <div
        onClick={() => setView(v => v === 'front' ? 'back' : 'front')}
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          margin: '12px 0 16px', cursor: 'pointer',
        }}
      >
        <div style={{ flex: 1, height: 1, background: '#1A1A1A' }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#444', letterSpacing: 2 }}>TAP TO ROTATE</span>
        <div style={{ flex: 1, height: 1, background: '#1A1A1A' }} />
      </div>

      {/* ─── Heatmap Legend ────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', marginBottom: 20 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#555', marginRight: 4 }}>LOW</span>
        {HEAT_COLORS.map((c, i) => (
          <div key={i} style={{ width: 24, height: 10, borderRadius: 3, background: c, border: '1px solid #222' }} />
        ))}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#555', marginLeft: 4 }}>MAX</span>
      </div>

      {/* ─── Muscle Breakdown Card ────────────────────────── */}
      <div style={cardStyle}>
        <div style={cardHeaderStyle}>MUSCLE BREAKDOWN</div>
        {activations.length === 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#333', textAlign: 'center', padding: '12px 0' }}>
            No exercises added yet
          </div>
        )}
        {activations.map(a => {
          const color = heatColor(a.heatLevel)
          const barWidth = maxScore > 0 ? (a.score / maxScore) * 100 : 0

          return (
            <div key={a.muscle} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              {/* Muscle name */}
              <div style={{
                flex: '0 0 90px',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 600,
                color: '#aaa',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}>
                {a.muscle.replace('_', ' ')}
              </div>

              {/* Set count */}
              <div style={{
                flex: '0 0 36px',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 700,
                color,
                textAlign: 'right',
              }}>
                {a.sets}s
              </div>

              {/* Progress bar */}
              <div style={{ flex: 1, height: 4, background: '#111', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{
                  width: `${barWidth}%`,
                  height: '100%',
                  background: color,
                  borderRadius: 2,
                  transition: 'width 0.4s ease-out',
                }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom spacer */}
      <div style={{ height: 40 }} />
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#000',
  padding: '16px 20px',
  paddingBottom: 100,
  maxWidth: 480,
  margin: '0 auto',
  animation: 'pageFadeIn 0.35s ease-out',
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 20,
  position: 'sticky',
  top: 0,
  zIndex: 10,
  background: '#000',
  padding: '8px 0',
}

const headerTitleStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 13,
  fontWeight: 700,
  letterSpacing: 2,
  color: '#fff',
}

const backBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#fff',
  fontSize: 24,
  cursor: 'pointer',
  padding: '4px 8px',
  lineHeight: 1,
}

const rotateBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid #1A1A1A',
  color: '#888',
  fontSize: 18,
  cursor: 'pointer',
  padding: '4px 10px',
  borderRadius: 8,
  lineHeight: 1,
}

const cardStyle: React.CSSProperties = {
  background: '#0C0C0C',
  border: '1px solid #1A1A1A',
  borderRadius: 14,
  padding: 16,
  marginBottom: 12,
}

const cardHeaderStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  fontWeight: 600,
  color: '#555',
  letterSpacing: 1.5,
  marginBottom: 14,
}

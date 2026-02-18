import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

function fmt(s: number) {
  const m = Math.floor(s / 60); const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

const ZONES = [
  { z: 1, label: 'Z1', color: '#333333' },
  { z: 2, label: 'Z2', color: '#22C55E' },
  { z: 3, label: 'Z3', color: '#F59E0B' },
  { z: 4, label: 'Z4', color: '#E5383B' },
  { z: 5, label: 'Z5', color: '#E5383B' },
]

interface Split { km: number; pace: string; hr: number; pct: number }

export default function RunningActiveScreen() {
  const navigate = useNavigate()
  const [elapsed, setElapsed] = useState(0)
  const [hr, setHr] = useState(128)
  const [distance, setDistance] = useState(0)
  const [pace] = useState('6:12')
  const [currentZone, setCurrentZone] = useState(2)
  const [strain, setStrain] = useState(3.2)
  const [splits] = useState<Split[]>([
    { km: 1, pace: '6:05', hr: 132, pct: 80 },
    { km: 2, pace: '6:12', hr: 136, pct: 75 },
    { km: 3, pace: '6:08', hr: 134, pct: 78 },
  ])
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Simulate
  useEffect(() => {
    const t = setInterval(() => {
      setElapsed(p => p + 1)
      setHr(p => Math.round(Math.max(110, Math.min(170, p + (Math.random() - 0.45) * 3))))
      setDistance(p => p + 0.003 + Math.random() * 0.001)
      setStrain(p => Math.min(21, p + 0.002))
      if (Math.random() > 0.95) setCurrentZone(z => z === 2 ? 3 : 2)
    }, 1000)
    return () => clearInterval(t)
  }, [])

  // Map canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width, h = canvas.height
    ctx.fillStyle = '#0A0A0A'
    ctx.fillRect(0, 0, w, h)
    // Grid
    ctx.strokeStyle = '#111111'; ctx.lineWidth = 0.5
    for (let x = 0; x < w; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
    for (let y = 0; y < h; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
    // Route
    ctx.beginPath(); ctx.strokeStyle = '#E5383B'; ctx.lineWidth = 3; ctx.shadowColor = '#E5383B'; ctx.shadowBlur = 8
    const pts = [[40, 120], [80, 90], [120, 60], [160, 50], [200, 55], [240, 80], [270, 110], [290, 100]]
    ctx.moveTo(pts[0][0], pts[0][1])
    pts.forEach(([x, y]) => ctx.lineTo(x, y))
    ctx.stroke(); ctx.shadowBlur = 0
    // Start dot
    ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 4, 0, Math.PI * 2); ctx.fillStyle = '#22C55E'; ctx.fill()
    // Current dot
    const last = pts[pts.length - 1]
    ctx.beginPath(); ctx.arc(last[0], last[1], 5, 0, Math.PI * 2); ctx.fillStyle = '#E5383B'; ctx.fill()
    // GPS badge
    ctx.fillStyle = '#22C55E'; ctx.font = '9px monospace'; ctx.fillText('GPS ✓', w - 42, 16)
  }, [elapsed])

  const strainPct = (strain / 14) * 100

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <style>{`@keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } } @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>

      {/* LIVE badge + type */}
      <div style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 20, cursor: 'pointer' }}>←</button>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#E5383B', animation: 'pulse 1.5s ease-in-out infinite' }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', fontWeight: 600 }}>LIVE</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888' }}>Run · Easy</span>
      </div>

      {/* Map canvas */}
      <div style={{ padding: '0 20px', marginBottom: 12 }}>
        <canvas ref={canvasRef} width={350} height={160} style={{ width: '100%', height: 160, borderRadius: 14, border: '1px solid #1A1A1A' }} />
      </div>

      {/* Timer */}
      <div style={{ textAlign: 'center', marginBottom: 12 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 52, fontWeight: 700, color: '#FFFFFF' }}>{fmt(elapsed)}</div>
      </div>

      {/* Big stats card */}
      <div style={{ padding: '0 20px', marginBottom: 12 }}>
        <div style={{ ...C, display: 'flex', justifyContent: 'space-between' }}>
          {[
            { label: 'Distance', value: `${distance.toFixed(2)}`, unit: 'km', color: '#FFFFFF' },
            { label: 'Avg Pace', value: pace, unit: '/km', color: '#22C55E' },
            { label: 'Heart Rate', value: `${hr}`, unit: 'bpm', color: '#E5383B' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>{s.unit}</div>
              <div style={{ fontSize: 10, color: '#333', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* HR Zone strip */}
      <div style={{ padding: '0 20px', marginBottom: 12 }}>
        <div style={{ display: 'flex', height: 28, borderRadius: 8, overflow: 'hidden' }}>
          {ZONES.map(z => (
            <div key={z.z} style={{
              flex: 1, background: z.z === currentZone ? z.color : `${z.color}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: z.z === currentZone ? '1px solid #fff' : 'none',
              borderRadius: z.z === currentZone ? 4 : 0,
            }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: z.z === currentZone ? '#FFFFFF' : '#444' }}>{z.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Splits table */}
      <div style={{ padding: '0 20px', marginBottom: 12 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 6 }}>SPLITS</div>
        {splits.map(s => (
          <div key={s.km} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', width: 24 }}>{s.km}</span>
            <div style={{ flex: 1, height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${s.pct}%`, background: '#22C55E', borderRadius: 4 }} />
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', width: 40 }}>{s.pace}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', width: 28 }}>{s.hr}</span>
          </div>
        ))}
        {/* Incomplete split */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: 0.4 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', width: 24 }}>{splits.length + 1}</span>
          <div style={{ flex: 1, height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: '35%', background: '#22C55E', borderRadius: 4 }} />
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', width: 40 }}>—</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', width: 28 }}>—</span>
        </div>
      </div>

      {/* Strain card */}
      <div style={{ padding: '0 20px', marginBottom: 16 }}>
        <div style={{ ...C }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#E5383B' }}>+{strain.toFixed(1)}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>Today total: {strain.toFixed(1)} / 14</span>
          </div>
          <div style={{ height: 4, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.min(100, strainPct)}%`, background: '#E5383B', borderRadius: 4 }} />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div style={{ padding: '0 20px', display: 'flex', gap: 10 }}>
        <button type="button" onClick={() => navigate('/train')} style={{
          flex: 1, padding: '12px 0', borderRadius: 12, background: 'transparent',
          border: '1px solid #1A1A1A', color: '#888', fontSize: 13, fontWeight: 600, cursor: 'pointer',
        }}>Pause</button>
        <button type="button" onClick={() => { navigate('/post-workout') }} style={{
          flex: 1, padding: '12px 0', borderRadius: 12, background: '#E5383B',
          border: 'none', color: '#FFFFFF', fontSize: 13, fontWeight: 700, cursor: 'pointer',
        }}>End Run</button>
      </div>
    </div>
  )
}

const C: React.CSSProperties = { background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16 }

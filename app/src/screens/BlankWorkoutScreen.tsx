import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { hrZones } from '../data/referenceData'
import EnergyOverlay from '../components/EnergyOverlay'

function useBasicSimulation() {
  const [elapsed, setElapsed] = useState(0)
  const [hr, setHR] = useState(72)
  const [hrHistory, setHRHistory] = useState<number[]>(Array(60).fill(72))
  const [strain, setStrain] = useState(0)
  const [calories, setCalories] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(e => e + 1)
      setHR(prev => {
        const target = 120 + Math.sin(Date.now() / 30000) * 25 + (Math.random() - 0.5) * 8
        const next = Math.round(prev + (target - prev) * 0.06)
        setHRHistory(h => [...h.slice(-59), next])
        return next
      })
      setStrain(s => Math.min(21, s + 0.005 + Math.random() * 0.003))
      setCalories(c => c + 0.12 + Math.random() * 0.04)
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return { elapsed, hr, hrHistory, strain, calories: Math.round(calories) }
}

function formatTime(secs: number) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function getZone(bpm: number) {
  for (let i = hrZones.length - 1; i >= 0; i--) {
    if (bpm >= hrZones[i].minBpm) return hrZones[i]
  }
  return hrZones[0]
}

export default function BlankWorkoutScreen() {
  const navigate = useNavigate()
  const sim = useBasicSimulation()
  const zone = getZone(sim.hr)

  const strainPct = (sim.strain / 21) * 100
  const strainColor = strainPct < 40 ? '#444444' : '#E5383B'

  // Strain · Time · HR correlation display
  const intensity = sim.hr > 160 ? 'HIGH' : sim.hr > 140 ? 'MODERATE' : sim.hr > 120 ? 'LIGHT' : 'RECOVERY'
  const intensityColor = sim.hr > 160 ? '#E5383B' : sim.hr > 140 ? '#E5383B' : sim.hr > 120 ? '#22C55E' : '#444444'

  // Projected strain rate (strain per hour)
  const strainRate = sim.elapsed > 30 ? (sim.strain / (sim.elapsed / 3600)).toFixed(1) : '—'

  return (
    <div style={{ minHeight: '100vh', background: '#000000', position: 'relative', overflow: 'hidden', animation: 'pageFadeIn 0.35s ease-out' }}>
      <style>{`@keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
      <EnergyOverlay />
      {/* Zone ambient */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 300,
        background: `radial-gradient(ellipse at top, ${zone.color}08 0%, transparent 70%)`,
        pointerEvents: 'none', transition: 'background 1s',
      }} />

      {/* Strain bar */}
      <div style={{ height: 3, background: '#1A1A1A' }}>
        <div style={{
          height: '100%', width: `${strainPct}%`, borderRadius: 2,
          background: `linear-gradient(90deg, #333333, #E5383B)`,
          transition: 'width 1s',
        }} />
      </div>

      <div style={{ position: 'relative', zIndex: 1, padding: 20 }}>
        {/* Top bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <button type="button" onClick={() => navigate('/train')} style={backBtn}>←</button>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#555' }}>QUICK START</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: strainColor }}>
            {sim.strain.toFixed(1)}
          </div>
        </div>

        {/* Big timer */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 56, fontWeight: 900, color: '#fff',
            lineHeight: 1, letterSpacing: -2,
          }}>
            {formatTime(sim.elapsed)}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 12, color: intensityColor,
            marginTop: 8, letterSpacing: 2,
          }}>
            {intensity}
          </div>
        </div>

        {/* HR ring + zone */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <svg width={160} height={160}>
              {/* Track */}
              <circle cx={80} cy={80} r={68} fill="none" stroke="#1A1A1A" strokeWidth={10} />
              {/* Zone arc */}
              <circle cx={80} cy={80} r={68} fill="none"
                stroke={zone.color} strokeWidth={10} strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 68}
                strokeDashoffset={2 * Math.PI * 68 * (1 - Math.min(sim.hr / 200, 1))}
                transform="rotate(-90 80 80)"
                style={{ transition: 'stroke-dashoffset 1s, stroke 0.5s', filter: `drop-shadow(0 0 6px ${zone.color}44)` }}
              />
            </svg>
            <div style={{
              position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
              textAlign: 'center',
            }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 800, color: zone.color }}>{sim.hr}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555' }}>BPM</div>
            </div>
          </div>
        </div>

        {/* Zone bar */}
        <div style={{ ...card, marginBottom: 14, padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: zone.color, letterSpacing: 2 }}>ZONE {zone.zone} — {zone.name.toUpperCase()}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555' }}>{zone.minBpm}–{zone.maxBpm} bpm</span>
          </div>
          <div style={{ display: 'flex', gap: 3, height: 8, borderRadius: 4, overflow: 'hidden' }}>
            {hrZones.map(z => (
              <div key={z.zone} style={{
                flex: 1, background: z.zone <= zone.zone ? z.color : '#1A1A1A',
                opacity: z.zone === zone.zone ? 1 : z.zone < zone.zone ? 0.4 : 0.15,
                transition: 'all 0.3s',
                borderRadius: 2,
              }} />
            ))}
          </div>
        </div>

        {/* HR curve */}
        <div style={{ ...card, marginBottom: 14, padding: 14 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 8 }}>HR LIVE</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 44 }}>
            {sim.hrHistory.map((h, i) => {
              const min = Math.min(...sim.hrHistory)
              const max = Math.max(...sim.hrHistory)
              const range = max - min || 1
              const ht = ((h - min) / range) * 40
              const z = getZone(h)
              return <div key={i} style={{
                flex: 1, height: Math.max(2, ht), borderRadius: 1,
                background: i === sim.hrHistory.length - 1 ? z.color : `${z.color}33`,
              }} />
            })}
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 24 }}>
          <StatBox label="STRAIN" value={sim.strain.toFixed(1)} color={strainColor} />
          <StatBox label="CALORIES" value={`${sim.calories}`} color="#22C55E" />
          <StatBox label="STRAIN/HR" value={strainRate} color="#2563EB" />
        </div>

        {/* Stop */}
        <button type="button" onClick={() => navigate('/train')} style={{
          width: '100%', padding: 16, background: '#E5383B', color: '#fff',
          border: 'none', borderRadius: 12,
          fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 15, cursor: 'pointer',
        }}>Finish</button>
      </div>
    </div>
  )
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{
      background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10,
      padding: '12px 8px', textAlign: 'center',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginTop: 4 }}>{label}</div>
    </div>
  )
}

const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 4 }
const card: React.CSSProperties = { background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14 }

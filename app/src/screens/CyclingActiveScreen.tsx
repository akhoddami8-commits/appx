import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { hrZones } from '../data/referenceData'
import EnergyOverlay from '../components/EnergyOverlay'

function useCycleSimulation() {
  const [elapsed, setElapsed] = useState(0)
  const [hr, setHR] = useState(78)
  const [hrHistory, setHRHistory] = useState<number[]>(Array(60).fill(78))
  const [watts, setWatts] = useState(0)
  const [wattsHistory, setWattsHistory] = useState<number[]>(Array(30).fill(0))
  const [distance, setDistance] = useState(0)
  const [speed, setSpeed] = useState(0) // km/h
  const [cadence, setCadence] = useState(0)
  const [strain, setStrain] = useState(0)
  const [calories, setCalories] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(e => e + 1)
      setHR(prev => {
        const target = 145 + Math.sin(Date.now() / 25000) * 18 + (Math.random() - 0.5) * 6
        const next = Math.round(prev + (target - prev) * 0.1)
        setHRHistory(h => [...h.slice(-59), next])
        return next
      })
      setWatts(prev => {
        const target = 170 + Math.sin(Date.now() / 15000) * 30 + (Math.random() - 0.5) * 20
        const next = Math.round(prev + (target - prev) * 0.12)
        setWattsHistory(h => [...h.slice(-29), next])
        return Math.max(0, next)
      })
      setSpeed(Math.round((28 + Math.sin(Date.now() / 20000) * 6 + (Math.random() - 0.5) * 3) * 10) / 10)
      setDistance(d => d + 0.008 + Math.random() * 0.002) // ~30 km/h
      setCadence(Math.round(85 + (Math.random() - 0.5) * 8))
      setStrain(s => Math.min(21, s + 0.007 + Math.random() * 0.003))
      setCalories(c => c + 0.22 + Math.random() * 0.05)
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return { elapsed, hr, hrHistory, watts, wattsHistory, distance, speed, cadence, strain, calories: Math.round(calories) }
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

export default function CyclingActiveScreen() {
  const navigate = useNavigate()
  const sim = useCycleSimulation()
  const zone = getZone(sim.hr)
  const ftp = 175

  const strainPct = (sim.strain / 21) * 100
  const strainColor = strainPct < 40 ? '#444444' : '#E5383B'
  const wattsPct = Math.min(100, (sim.watts / (ftp * 1.2)) * 100)
  const wattsColor = sim.watts > ftp * 1.05 ? '#E5383B' : sim.watts > ftp * 0.88 ? '#E5383B' : '#22C55E'

  return (
    <div style={{ minHeight: '100vh', background: '#000000', position: 'relative', overflow: 'hidden', animation: 'pageFadeIn 0.35s ease-out' }}>
      <style>{`@keyframes pageFadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
      <EnergyOverlay />
      {/* Ambient glow */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 250,
        background: `radial-gradient(ellipse at top, ${wattsColor}08 0%, transparent 70%)`,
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <button type="button" onClick={() => navigate('/train/cycling')} style={backBtn}>←</button>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#555' }}>{formatTime(sim.elapsed)}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: strainColor }}>STRAIN {sim.strain.toFixed(1)}</div>
        </div>

        {/* Hero watts */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', letterSpacing: 2, marginBottom: 4 }}>POWER</div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 72, fontWeight: 900, lineHeight: 1,
            color: wattsColor, letterSpacing: -3, transition: 'color 0.5s',
          }}>
            {sim.watts}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#555', marginTop: 2 }}>watts</div>
          {/* FTP gauge */}
          <div style={{ maxWidth: 200, margin: '12px auto 0', height: 4, borderRadius: 2, background: '#1A1A1A', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: 2, width: `${wattsPct}%`,
              background: wattsColor, transition: 'width 0.5s, background 0.5s',
            }} />
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 4 }}>
            {Math.round((sim.watts / ftp) * 100)}% FTP ({ftp}W)
          </div>
        </div>

        {/* Power curve */}
        <div style={{ ...card, marginBottom: 14, padding: 14 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 8 }}>POWER LIVE</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 40 }}>
            {sim.wattsHistory.map((w, i) => {
              const max = ftp * 1.3
              const h = (w / max) * 36
              const c = w > ftp * 1.05 ? '#E5383B' : w > ftp * 0.88 ? '#E5383B' : '#22C55E'
              return <div key={i} style={{
                flex: 1, height: Math.max(2, h), borderRadius: 1,
                background: i === sim.wattsHistory.length - 1 ? c : `${c}44`,
              }} />
            })}
          </div>
          {/* FTP line */}
          <div style={{
            position: 'relative', marginTop: -40, height: 40, pointerEvents: 'none',
          }}>
            <div style={{
              position: 'absolute', bottom: `${(ftp / (ftp * 1.3)) * 100}%`, left: 0, right: 0,
              borderTop: '1px dashed rgba(255,184,0,0.3)',
            }} />
          </div>
        </div>

        {/* Metrics grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
          <MetricBox label="SPEED" value={`${sim.speed}`} unit="km/h" color="#FFFFFF" />
          <MetricBox label="DISTANCE" value={sim.distance.toFixed(1)} unit="km" color="#FFFFFF" />
          <MetricBox label="HEART RATE" value={`${sim.hr}`} unit="bpm" color="#E5383B" />
          <MetricBox label="CADENCE" value={`${sim.cadence}`} unit="rpm" color="#2563EB" />
          <MetricBox label="CALORIES" value={`${sim.calories}`} unit="cal" color="#E5383B" />
          <MetricBox label="AVG WATTS" value={`${Math.round(sim.wattsHistory.reduce((a, b) => a + b, 0) / sim.wattsHistory.length)}`} unit="W" color="#E5383B" />
        </div>

        {/* Zone + HR */}
        <div style={{ ...card, marginBottom: 14, padding: 14, borderLeft: `3px solid ${zone.color}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: zone.color, letterSpacing: 2 }}>ZONE {zone.zone}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#555', marginLeft: 8 }}>{zone.name}</span>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: zone.color }}>{sim.hr}</span>
          </div>
          <div style={{ display: 'flex', gap: 2, height: 5, borderRadius: 4, overflow: 'hidden' }}>
            {hrZones.map(z => (
              <div key={z.zone} style={{
                flex: 1, background: z.zone <= zone.zone ? z.color : '#1A1A1A',
                opacity: z.zone === zone.zone ? 1 : z.zone < zone.zone ? 0.4 : 0.15,
              }} />
            ))}
          </div>
        </div>

        {/* Bike + extras */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          <div style={{ ...card, flex: 1, padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 18 }}>🚲</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', marginTop: 2 }}>Canyon Aeroad</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>1,240 km</div>
          </div>
          <div style={{ ...card, flex: 1, padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 18 }}>⚡</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', marginTop: 2 }}>NP: {Math.round(sim.watts * 1.05)}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>Norm. Power</div>
          </div>
          <div style={{ ...card, flex: 1, padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 18 }}>🌡️</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', marginTop: 2 }}>18°C</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>Sunny</div>
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={() => navigate('/train/cycling')} style={{
            flex: 1, padding: 16, background: 'transparent', color: '#E5383B',
            border: '1px solid rgba(229,56,59,0.3)', borderRadius: 12,
            fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14, cursor: 'pointer',
          }}>Stop</button>
          <button type="button" style={{
            flex: 2, padding: 16, background: '#22C55E', color: '#000000',
            border: 'none', borderRadius: 12,
            fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14, cursor: 'pointer',
          }}>Lap</button>
        </div>
      </div>
    </div>
  )
}

function MetricBox({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <div style={{
      background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10,
      padding: '10px 8px', textAlign: 'center',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1, marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>{unit}</div>
    </div>
  )
}

const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 4 }
const card: React.CSSProperties = { background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14 }

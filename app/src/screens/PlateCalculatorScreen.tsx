import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAISuggestion } from '../hooks/useAISuggestion'

const PLATES = [
  { weight: 45, color: '#E5383B', h: 90, w: 22 },
  { weight: 35, color: '#F59E0B', h: 80, w: 20 },
  { weight: 25, color: '#22C55E', h: 72, w: 18 },
  { weight: 15, color: '#60A5FA', h: 64, w: 16 },
  { weight: 10, color: '#8B5CF6', h: 56, w: 14 },
  { weight: 5, color: '#888888', h: 48, w: 12 },
  { weight: 2.5, color: '#555555', h: 40, w: 10 },
]

const BAR_WEIGHT = 45

export default function PlateCalculatorScreen() {
  const navigate = useNavigate()
  const recovery = useAppSelector(s => s.recovery.recovery)
  const [perSide, setPerSide] = useState<number[]>([45, 25, 5])

  const total = BAR_WEIGHT + perSide.reduce((a, b) => a + b, 0) * 2
  const sideTotal = perSide.reduce((a, b) => a + b, 0)

  const aiSugg = useAISuggestion({
    screen: 'plate-calculator',
    context: `Current load: ${total} lbs, Per side: ${perSide.join(' + ')}, Recovery: ${recovery.overall}%`,
    fallback: 'You hit 185 × 9 last time. AI suggests 195 lb for progressive overload.',
  })

  function addPlate(w: number) { setPerSide(p => [...p, w].sort((a, b) => b - a)) }
  function removePlate(idx: number) { setPerSide(p => p.filter((_, i) => i !== idx)) }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <span style={{ fontSize: 12, color: '#888888' }}>Bench Press</span>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px', textAlign: 'center' }}>
        {/* Weight display */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: '#FFFFFF', marginBottom: 4 }}>{total} lbs</div>
        <div style={{ fontSize: 10, color: '#444444', marginBottom: 20 }}>Tap plates to remove · per side</div>

        {/* Barbell visual */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, height: 100 }}>
          {/* Plates (shown largest to smallest, left side) */}
          <div style={{ display: 'flex', alignItems: 'center', flexDirection: 'row-reverse' }}>
            {perSide.map((w, i) => {
              const plate = PLATES.find(p => p.weight === w)!
              return (
                <div key={i} onClick={() => removePlate(i)} style={{
                  width: plate.w, height: plate.h, background: plate.color, borderRadius: 4,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  marginRight: 1, transition: 'opacity 0.15s',
                }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(0,0,0,0.6)', fontWeight: 700,
                    writingMode: 'vertical-rl', textOrientation: 'mixed',
                  }}>{w}</span>
                </div>
              )
            })}
          </div>
          {/* Collar */}
          <div style={{
            width: 16, height: 24, background: '#666666', borderRadius: 2,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#000', writingMode: 'vertical-rl' }}>45</span>
          </div>
          {/* Bar */}
          <div style={{
            width: 200, height: 10, borderRadius: 5,
            background: 'linear-gradient(to right, #888, #555, #888)',
          }} />
        </div>

        {/* Breakdown */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', marginBottom: 20 }}>
          Bar: {BAR_WEIGHT} lb + each side: {perSide.join(' + ')} = {sideTotal} lb
        </div>

        {/* Plate selector buttons */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 20 }}>
          {PLATES.map(p => (
            <div key={p.weight} onClick={() => addPlate(p.weight)} style={{
              width: 44, height: 44, borderRadius: '50%', background: '#1A1A1A',
              border: `1px solid ${p.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: p.color,
            }}>{p.weight}</div>
          ))}
        </div>

        {/* Last session ref */}
        <div style={{
          background: 'rgba(255,255,255,0.02)', border: '1px dashed #1A1A1A', borderRadius: 8,
          padding: '8px 12px', marginBottom: 12, textAlign: 'left',
        }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333' }}>LAST</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', marginLeft: 8 }}>185 lb — you loaded 45 + 25 each side</span>
        </div>

        {/* AI suggestion */}
        <div style={{
          background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)', borderRadius: 10,
          padding: '12px 14px', textAlign: 'left',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: '#22C55E', marginBottom: 4 }}>
            💡 AI SUGGESTION
          </div>
          <div style={{ fontSize: 10, color: '#444444', lineHeight: 1.5, opacity: aiSugg.loading ? 0.5 : 1, transition: 'opacity 0.3s' }}>
            {aiSugg.text}
          </div>
        </div>
      </div>
    </div>
  )
}

const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

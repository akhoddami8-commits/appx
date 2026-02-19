import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { adjustScanItem } from '../store/slices/nutritionSlice'

export default function AdjustMealScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const scan = useAppSelector(s => s.nutrition.scanResults)

  if (!scan || !scan.items.length) {
    navigate('/fuel/scan')
    return null
  }

  const totalCal = scan.items.reduce((s, i) => s + Math.round(i.calories * i.servingMultiplier), 0)
  const totalP = scan.items.reduce((s, i) => s + Math.round(i.protein * i.servingMultiplier), 0)
  const totalC = scan.items.reduce((s, i) => s + Math.round(i.carbs * i.servingMultiplier), 0)
  const totalF = scan.items.reduce((s, i) => s + Math.round(i.fat * i.servingMultiplier), 0)

  const adjustMultiplier = (index: number, delta: number) => {
    const item = scan.items[index]
    const newMult = Math.max(0.25, Math.round((item.servingMultiplier + delta) * 4) / 4)
    dispatch(adjustScanItem({ index, servingMultiplier: newMult }))
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#000', zIndex: 100, animation: 'pageFadeIn 0.25s ease-out',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Photo strip at top */}
      {scan.photoDataUrl && (
        <div style={{ height: 160, position: 'relative', flexShrink: 0 }}>
          <img src={scan.photoDataUrl} alt="" style={{
            width: '100%', height: '100%', objectFit: 'cover',
          }} />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(180deg, transparent 30%, #000 100%)',
          }} />
        </div>
      )}

      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', padding: '16px 16px 8px',
        position: 'relative', zIndex: 1,
        marginTop: scan.photoDataUrl ? -40 : 0,
      }}>
        <div onClick={() => navigate('/fuel/scan/results')} style={{
          width: 36, height: 36, borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>
        <span style={{
          flex: 1, textAlign: 'center',
          fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600,
          color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5,
        }}>ADJUST ITEMS</span>
        <div style={{ width: 36 }} />
      </div>

      {/* Total strip */}
      <div style={{
        display: 'flex', justifyContent: 'space-around', padding: '12px 16px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}>
        {[
          { label: 'Cal', value: totalCal, color: '#FFF' },
          { label: 'P', value: `${totalP}g`, color: '#E5383B' },
          { label: 'C', value: `${totalC}g`, color: '#22C55E' },
          { label: 'F', value: `${totalF}g`, color: '#2563EB' },
        ].map(m => (
          <div key={m.label} style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, color: m.color }}>{m.value}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.25)', letterSpacing: 1 }}>{m.label}</div>
          </div>
        ))}
      </div>

      {/* Item cards */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 100px' }}>
        {scan.items.map((item, i) => {
          const cal = Math.round(item.calories * item.servingMultiplier)
          const p = Math.round(item.protein * item.servingMultiplier)
          const c = Math.round(item.carbs * item.servingMultiplier)
          const f = Math.round(item.fat * item.servingMultiplier)

          return (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.04)',
              borderRadius: 16, padding: 16, marginBottom: 10,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{item.name}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'rgba(255,255,255,0.25)', marginTop: 2 }}>
                    {item.servingSize}
                  </div>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, color: '#FFF' }}>
                  {cal}
                  <span style={{ fontSize: 10, fontWeight: 500, color: 'rgba(255,255,255,0.25)' }}> cal</span>
                </div>
              </div>

              {/* Macro pills */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                {[
                  { label: 'P', value: `${p}g`, color: '#E5383B' },
                  { label: 'C', value: `${c}g`, color: '#22C55E' },
                  { label: 'F', value: `${f}g`, color: '#2563EB' },
                ].map(m => (
                  <div key={m.label} style={{
                    padding: '4px 10px', borderRadius: 10,
                    background: `${m.color}08`, border: `1px solid ${m.color}15`,
                  }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: m.color }}>{m.value}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.2)', marginLeft: 4 }}>{m.label}</span>
                  </div>
                ))}
              </div>

              {/* Serving size control */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '8px 0', borderTop: '1px solid rgba(255,255,255,0.04)',
              }}>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>Serving</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <button type="button" onClick={() => adjustMultiplier(i, -0.25)} style={stepBtn}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </button>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 15, fontWeight: 700, color: '#FFF', minWidth: 42, textAlign: 'center' }}>
                    {item.servingMultiplier === 1 ? '1×' : `${item.servingMultiplier}×`}
                  </span>
                  <button type="button" onClick={() => adjustMultiplier(i, 0.25)} style={stepBtn}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Save button */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '16px 16px 36px',
        background: 'linear-gradient(transparent, #000 30%)',
      }}>
        <button type="button" onClick={() => navigate('/fuel/scan/results')} style={{
          width: '100%', padding: '15px 0', borderRadius: 14,
          background: '#FFF', border: 'none', cursor: 'pointer', color: '#000',
          fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, letterSpacing: 0.5,
        }}>Save Changes</button>
      </div>
    </div>
  )
}

const stepBtn: React.CSSProperties = {
  width: 32, height: 32, borderRadius: 10,
  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
}

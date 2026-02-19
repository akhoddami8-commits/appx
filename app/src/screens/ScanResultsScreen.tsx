import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { clearScanResults } from '../store/slices/nutritionSlice'
import { logMeal } from '../store/slices/nutritionSlice'
import { bumpBodyScore } from '../store/slices/recoverySlice'
import type { Meal, MealMicros } from '../types'

export default function ScanResultsScreen() {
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

  const handleLog = () => {
    const now = new Date()
    const h = now.getHours()
    const mealType = h >= 5 && h < 10 ? 'breakfast' : h >= 11 && h < 14 ? 'lunch' : h >= 17 && h < 21 ? 'dinner' : 'snack'

    const totalFiber = scan.items.reduce((s, i) => s + Math.round((i.fiber || 0) * i.servingMultiplier), 0)

    const meal: Meal = {
      id: `meal-${Date.now()}`,
      type: mealType as Meal['type'],
      time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      name: scan.items.length === 1 ? scan.items[0].name : `${scan.items[0].name} + ${scan.items.length - 1} more`,
      items: scan.items.map(i => ({
        name: i.name,
        calories: Math.round(i.calories * i.servingMultiplier),
        macros: {
          protein: Math.round(i.protein * i.servingMultiplier),
          carbs: Math.round(i.carbs * i.servingMultiplier),
          fat: Math.round(i.fat * i.servingMultiplier),
          fiber: Math.round((i.fiber || 0) * i.servingMultiplier),
        },
      })),
      totalCalories: totalCal,
      macros: { protein: totalP, carbs: totalC, fat: totalF, fiber: totalFiber },
      micros: { fiber: totalFiber } as MealMicros,
      photo: scan.photoDataUrl || undefined,
      aiAnalyzed: true,
    }

    dispatch(logMeal(meal))
    dispatch(bumpBodyScore(2))
    dispatch(clearScanResults())
    navigate('/fuel/scan/logged', { state: { meal, totalCal, totalP, totalC, totalF } })
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 100, display: 'flex', flexDirection: 'column', animation: 'pageFadeIn 0.25s ease-out' }}>

      {/* Background - frozen photo */}
      {scan.photoDataUrl && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          <img src={scan.photoDataUrl} alt="" style={{
            width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.35) blur(2px)',
          }} />
        </div>
      )}

      {/* Top bar */}
      <div style={{
        position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', padding: '14px 16px',
        background: 'linear-gradient(180deg, rgba(0,0,0,0.7) 0%, transparent 100%)',
      }}>
        <div onClick={() => navigate('/fuel/scan')} style={{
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
        }}>ITEMS IDENTIFIED</span>
        <div style={{ width: 36 }} />
      </div>

      {/* Floating pins on photo */}
      <div style={{ flex: 1, position: 'relative', zIndex: 1 }}>
        {scan.items.map((item, i) => {
          const top = 20 + (i * 22) % 70
          const left = 15 + (i * 31) % 65
          return (
            <div key={i} style={{
              position: 'absolute', top: `${top}%`, left: `${left}%`,
              display: 'flex', alignItems: 'center', gap: 6,
              animation: `ccoCheckPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) ${i * 0.12}s both`,
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%', background: '#FFF',
                boxShadow: '0 0 8px rgba(255,255,255,0.4)',
              }} />
              <div style={{
                padding: '5px 10px', borderRadius: 12,
                background: 'rgba(10,10,10,0.75)', backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.06)',
                fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.85)',
                whiteSpace: 'nowrap',
              }}>
                {item.name}
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom frosted panel */}
      <div style={{
        position: 'relative', zIndex: 2,
        background: 'rgba(10,10,10,0.88)', backdropFilter: 'blur(40px)',
        borderRadius: '20px 20px 0 0', padding: '24px 20px 36px',
        animation: 'ccoPanelSlideUp 0.4s ease-out',
      }}>
        {/* Macro summary grid */}
        <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 20 }}>
          {[
            { label: 'Cal', value: totalCal, color: '#FFF' },
            { label: 'Protein', value: `${totalP}g`, color: '#E5383B' },
            { label: 'Carbs', value: `${totalC}g`, color: '#22C55E' },
            { label: 'Fat', value: `${totalF}g`, color: '#2563EB' },
          ].map(m => (
            <div key={m.label} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 800, color: m.color }}>
                {m.value}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.3)', letterSpacing: 1, marginTop: 2 }}>
                {m.label}
              </div>
            </div>
          ))}
        </div>

        {/* Item list */}
        <div style={{ maxHeight: 200, overflowY: 'auto', marginBottom: 20 }}>
          {scan.items.map((item, i) => {
            const cal = Math.round(item.calories * item.servingMultiplier)
            return (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0',
                borderBottom: i < scan.items.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 10,
                  background: 'rgba(255,255,255,0.04)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14,
                }}>
                  {['🥩', '🍚', '🥦', '🥗', '🍳', '🐟'][i % 6]}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'rgba(255,255,255,0.85)' }}>{item.name}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'rgba(255,255,255,0.25)', marginTop: 1 }}>
                    {item.servingSize}
                  </div>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>
                  {cal}
                </div>
              </div>
            )
          })}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={() => navigate('/fuel/scan/adjust')} style={{
            flex: 1, padding: '14px 0', borderRadius: 14,
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
            cursor: 'pointer', color: 'rgba(255,255,255,0.7)',
            fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, letterSpacing: 0.5,
          }}>Adjust</button>
          <button type="button" onClick={handleLog} style={{
            flex: 2, padding: '14px 0', borderRadius: 14,
            background: '#FFF', border: 'none', cursor: 'pointer', color: '#000',
            fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, letterSpacing: 0.5,
          }}>Log Meal</button>
        </div>
      </div>

      <style>{`
        @keyframes ccoCheckPop {
          0% { transform: scale(0); opacity: 0; }
          60% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes ccoPanelSlideUp {
          from { transform: translateY(40px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { toggleSupplement, addSupplement, removeSupplement, addWater, toggleFasting, removeMeal } from '../store/slices/nutritionSlice'
import { bumpBodyScore } from '../store/slices/recoverySlice'
import MacroRings from '../components/MacroRings'
import FastingTimeline from '../components/FastingTimeline'
import SupplementCard from '../components/SupplementCard'
import MealLogModal from '../components/MealLogModal'
import { useAISuggestion } from '../hooks/useAISuggestion'
import { LoadingSkeleton, useIsHydrated } from '../components/LoadingSkeleton'

type FuelTab = 'fuel' | 'micros' | 'timing'

const TABS: { value: FuelTab; label: string }[] = [
  { value: 'fuel', label: "TODAY'S FUEL" },
  { value: 'micros', label: 'MICROS' },
  { value: 'timing', label: 'PRE-FUEL' },
]

export default function FuelScreen() {
  const hydrated = useIsHydrated()
  const navigate = useNavigate()
  const [tab, setTab] = useState<FuelTab>('fuel')
  const [showMealLog, setShowMealLog] = useState(false)

  if (!hydrated) return <LoadingSkeleton />

  return (
    <div style={{ paddingBottom: 90, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <h1 style={{ fontFamily: 'var(--font-mono)', fontSize: 22, letterSpacing: 2 }}>FUEL</h1>
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '1px solid #1A1A1A' }}>
        {TABS.map(t => (
          <button key={t.value} type="button" onClick={() => setTab(t.value)} style={{
            flex: 1, padding: '10px 0', background: 'none', border: 'none',
            borderBottom: tab === t.value ? '2px solid #FFFFFF' : '2px solid transparent',
            cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: 10,
            fontWeight: 600, letterSpacing: 1.5,
            color: tab === t.value ? '#FFFFFF' : '#444444',
            transition: 'all 0.15s',
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'fuel' && <TodaysFuel onLogMeal={() => setShowMealLog(true)} />}
      {tab === 'micros' && <MicrosSupplements />}
      {tab === 'timing' && <PreFuelTiming />}

      {showMealLog && <MealLogModal onClose={() => setShowMealLog(false)} />}

      {/* Floating Action Button */}
      <div style={{
        position: 'fixed', bottom: 80, right: 20, zIndex: 50,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
      }}>
        {/* Camera shortcut */}
        <div onClick={() => navigate('/fuel/scan')} style={{
          width: 44, height: 44, borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(20px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          transition: 'all 0.15s',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5">
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </div>

        {/* Main FAB */}
        <div onClick={() => setShowMealLog(true)} style={{
          width: 56, height: 56, borderRadius: '50%',
          background: '#FFF', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(255,255,255,0.15)',
          transition: 'transform 0.15s',
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════
   SCREEN 1: TODAY'S FUEL
   ═══════════════════════════════════════════════════ */

function TodaysFuel({ onLogMeal }: { onLogMeal: () => void }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const n = useAppSelector(s => s.nutrition.today)
  const mission = useAppSelector(s => s.mission.active)

  const net = n.caloriesEaten - n.caloriesBurned
  const netLabel = net >= 0 ? `+${net}` : `${net}`
  const goalColors: Record<string, string> = { cutting: '#E5383B', bulking: '#22C55E', maintenance: '#888888' }
  const goalColor = goalColors[n.goalTag] || '#888888'

  const mealTypeLabels: Record<string, string> = {
    breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner',
    snack: 'Snack', pre_workout: 'Pre-Workout', post_workout: 'Post-Workout',
  }
  const mealTypeColors: Record<string, string> = {
    breakfast: '#888888', lunch: '#22C55E', dinner: '#2563EB',
    snack: '#2563EB', pre_workout: '#E5383B', post_workout: '#22C55E',
  }

  const bodyScore = useAppSelector(s => s.recovery.bodyScore)
  const calPct = Math.round((n.caloriesEaten / n.caloriesTarget) * 100)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* ── Daily Summary Strip ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'rgba(255,255,255,0.02)', borderRadius: 14, padding: '12px 16px',
        border: '1px solid rgba(255,255,255,0.04)',
      }}>
        {[
          { label: 'Cal', value: n.caloriesEaten, unit: `/${n.caloriesTarget}` },
          { label: 'P', value: `${n.protein.current}g`, unit: '' },
          { label: 'C', value: `${n.carbs.current}g`, unit: '' },
          { label: 'F', value: `${n.fat.current}g`, unit: '' },
        ].map(m => (
          <div key={m.label} style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 800, color: '#FFF' }}>
              {m.value}<span style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>{m.unit}</span>
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: 1, marginTop: 2 }}>{m.label}</div>
          </div>
        ))}
        {/* Day Score badge */}
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: `rgba(255,255,255,${Math.min(calPct, 100) > 70 ? '0.06' : '0.02'})`,
          border: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 800, color: '#FFF', lineHeight: 1 }}>{bodyScore}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 7, color: 'rgba(255,255,255,0.2)', letterSpacing: 0.5 }}>SCORE</div>
        </div>
      </div>

      {/* ── Calorie Balance Card ── */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5 }}>CALORIE BALANCE</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 800, color: '#FFFFFF', lineHeight: 1 }}>
                {n.caloriesEaten.toLocaleString()}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444444' }}>
                / {n.caloriesTarget.toLocaleString()} cal
              </span>
            </div>
          </div>
          <span style={{
            padding: '3px 10px', borderRadius: 10,
            background: `${goalColor}12`, border: `1px solid ${goalColor}22`,
            fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700,
            color: goalColor, letterSpacing: 1,
          }}>
            {n.goalTag.toUpperCase()}
          </span>
        </div>

        {/* Progress bar */}
        <div style={{ height: 6, borderRadius: 4, background: '#1A1A1A', marginBottom: 10 }}>
          <div style={{
            height: '100%', borderRadius: 4,
            width: `${Math.min(100, (n.caloriesEaten / n.caloriesTarget) * 100)}%`,
            background: `linear-gradient(90deg, #22C55E, ${(n.caloriesEaten / n.caloriesTarget) > 0.9 ? '#888888' : '#22C55E'})`,
            transition: 'width 0.5s ease',
          }} />
        </div>

        {/* Eaten / Burned / Net */}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <MiniMetric label="Eaten" value={n.caloriesEaten.toLocaleString()} color="#22C55E" />
          <MiniMetric label="Burned" value={n.caloriesBurned.toLocaleString()} color="#E5383B" />
          <MiniMetric label="Net" value={netLabel} color={net >= 0 ? '#888888' : '#2563EB'} />
          <MiniMetric label="Remaining" value={Math.max(0, n.caloriesTarget - n.caloriesEaten).toLocaleString()} color="#888888" />
        </div>
      </div>

      {/* ── Macro Rings ── */}
      <div style={card}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 10 }}>MACROS</div>
        <MacroRings protein={n.protein} carbs={n.carbs} fat={n.fat} />
      </div>

      {/* ── Mission Nutrition Targets ── */}
      {mission && mission.subGoals?.some(sg => sg.category === 'nutrition') && (
        <div style={{
          background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16, marginBottom: 12,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, color: '#888', letterSpacing: 2 }}>MISSION TARGETS</span>
            <span onClick={() => navigate('/mission')} style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B', cursor: 'pointer' }}>View Mission →</span>
          </div>
          {mission.subGoals.filter(sg => sg.category === 'nutrition').map(sg => (
            <div key={sg.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid #111' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: '#FFF' }}>{sg.name}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>
                  {sg.current} / {sg.target} {sg.unit}
                </div>
              </div>
              <div style={{ width: 60 }}>
                <div style={{ height: 4, background: '#1A1A1A', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 2,
                    width: `${Math.min(100, (sg.current / sg.target) * 100)}%`,
                    background: sg.status === 'on_track' || sg.status === 'ahead' ? '#22C55E' : sg.status === 'behind' ? '#E5383B' : '#888',
                  }} />
                </div>
              </div>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
                color: sg.status === 'on_track' || sg.status === 'ahead' ? '#22C55E' : sg.status === 'behind' ? '#E5383B' : '#888',
              }}>{sg.pillLabel}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Fasting Window ── */}
      <FastingTimeline fasting={n.fastingWindow} onToggle={() => dispatch(toggleFasting())} />

      {/* ── Meal History Feed ── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 4 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5 }}>
            TODAY'S MEALS
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.25)', letterSpacing: 0.5 }}>
            {n.meals.length} logged
          </div>
        </div>

        {n.meals.length === 0 && (
          <div onClick={onLogMeal} style={{
            ...card, padding: 24, textAlign: 'center', cursor: 'pointer',
            border: '1px dashed rgba(255,255,255,0.08)',
            background: 'rgba(255,255,255,0.01)',
          }}>
            <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.3 }}>📷</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>No meals logged yet</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.2)' }}>Tap to scan or log your first meal</div>
          </div>
        )}

        {n.meals.map(m => {
          const mc = mealTypeColors[m.type] || '#888888'
          const scoreBump = m.aiAnalyzed ? 2 : 1
          return (
            <div key={m.id} style={{
              ...card, padding: 0, marginBottom: 8, overflow: 'hidden',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14 }}>
                {/* Photo thumbnail or emoji */}
                <div style={{
                  width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                  background: m.photo ? `url(${m.photo}) center/cover` : 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.04)',
                  display: m.photo ? 'block' : 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18,
                }}>
                  {!m.photo && (m.type === 'breakfast' ? '🍳' : m.type === 'lunch' ? '🥗' : m.type === 'dinner' ? '🍽️' : '🥤')}
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                    <span style={{
                      padding: '1px 6px', borderRadius: 8,
                      background: `${mc}12`, border: `1px solid ${mc}22`,
                      fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
                      color: mc, letterSpacing: 0.5,
                    }}>{mealTypeLabels[m.type]}</span>
                    {m.aiAnalyzed && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(255,255,255,0.25)', letterSpacing: 0.5 }}>AI</span>
                    )}
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', marginLeft: 'auto' }}>{m.time}</span>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#FFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.name}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', marginTop: 2 }}>
                    {m.totalCalories} cal · P{Math.round(m.macros.protein)} · C{Math.round(m.macros.carbs)} · F{Math.round(m.macros.fat)}
                  </div>
                </div>

                {/* Delete */}
                <button type="button" onClick={() => dispatch(removeMeal(m.id))} style={{
                  background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#333',
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {/* Score footer */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '6px 14px', background: 'rgba(255,255,255,0.015)',
                borderTop: '1px solid rgba(255,255,255,0.03)',
              }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.15)' }}>
                  +{scoreBump} Day Score
                </span>
                {/* Quick relog */}
                <span onClick={onLogMeal} style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.2)',
                  cursor: 'pointer',
                }}>Relog →</span>
              </div>
            </div>
          )
        })}

        {/* Ghost cards for unlogged expected meals */}
        {(() => {
          const hour = new Date().getHours()
          const expected = [
            { type: 'breakfast', label: 'Breakfast', from: 5, to: 10 },
            { type: 'lunch', label: 'Lunch', from: 11, to: 14 },
            { type: 'dinner', label: 'Dinner', from: 17, to: 22 },
          ]
          const logged = new Set<string>(n.meals.map(m => m.type))
          return expected
            .filter(e => hour >= e.from && !logged.has(e.type))
            .map(e => (
              <div key={e.type} onClick={onLogMeal} style={{
                ...card, padding: 14, marginBottom: 8, cursor: 'pointer',
                border: '1px dashed rgba(255,255,255,0.06)',
                background: 'rgba(255,255,255,0.01)',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px dashed rgba(255,255,255,0.06)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, opacity: 0.3,
                }}>+</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.2)' }}>{e.label}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.1)', marginTop: 2 }}>Tap to log</div>
                </div>
              </div>
            ))
        })()}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════
   SCREEN 2: MICROS + SUPPLEMENTS
   ═══════════════════════════════════════════════════ */

function MicrosSupplements() {
  const dispatch = useAppDispatch()
  const n = useAppSelector(s => s.nutrition.today)
  const recovery = useAppSelector(s => s.recovery.recovery)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDosage, setNewDosage] = useState('')
  const suppsTaken = n.supplements.filter(s => s.taken).length
  const suppsTotal = n.supplements.length
  const aiSugg = useAISuggestion({
    screen: 'fuel',
    context: `Calories: ${n.caloriesEaten}/${n.caloriesTarget}, Protein: ${n.protein.current}g/${n.protein.target}g, Water: ${n.waterIntake}/${n.waterTarget}L, Supplements taken: ${suppsTaken}/${suppsTotal}, Recovery: ${recovery.overall}%`,
    fallback: 'Sleep quality improved 12% on days you hit your magnesium target. You\'ve missed it 3 of the last 5 days — try taking it with dinner tonight.',
  })

  const COLORS = ['#22C55E', '#FBBF24', '#06B6D4', '#8B5CF6', '#EF4444', '#F59E0B', '#EC4899', '#3B82F6']

  const handleAddSupplement = () => {
    if (!newName.trim()) return
    const id = `supp-${Date.now()}`
    const icon = newName.trim().substring(0, 2).toUpperCase()
    const color = COLORS[n.supplements.length % COLORS.length]
    dispatch(addSupplement({
      id, name: newName.trim(), dosage: newDosage.trim() || '—',
      taken: false, color, icon,
    }))
    setNewName('')
    setNewDosage('')
    setShowAddForm(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* ── Supplement Stack ── */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5 }}>DAILY STACK</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#22C55E' }}>
              {suppsTaken}/{suppsTotal}
            </div>
            <button type="button" onClick={() => setEditMode(!editMode)} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: 10, color: editMode ? '#E5383B' : '#444',
              letterSpacing: 0.5,
            }}>
              {editMode ? 'DONE' : 'EDIT'}
            </button>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {n.supplements.map(s => (
            <div key={s.id} style={{ position: 'relative' }}>
              {editMode && (
                <button type="button" onClick={() => dispatch(removeSupplement(s.id))} style={{
                  position: 'absolute', top: -4, right: -4, zIndex: 2,
                  width: 20, height: 20, borderRadius: '50%',
                  background: '#E5383B', border: '2px solid #000',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', padding: 0,
                }}>
                  <span style={{ color: '#FFF', fontSize: 12, lineHeight: 1, fontWeight: 700 }}>×</span>
                </button>
              )}
              <SupplementCard supplement={s} onToggle={() => !editMode && dispatch(toggleSupplement(s.id))} />
            </div>
          ))}

          {/* Add button */}
          <button type="button" onClick={() => setShowAddForm(true)} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 6, padding: '12px 6px', borderRadius: 12, cursor: 'pointer',
            background: 'transparent', minHeight: 80,
            border: '1px dashed rgba(255,255,255,0.08)',
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: '50%', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.08)',
            }}>
              <span style={{ fontSize: 18, color: 'rgba(255,255,255,0.2)' }}>+</span>
            </div>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.2)' }}>Add</span>
          </button>
        </div>

        {/* Add Supplement Form */}
        {showAddForm && (
          <div style={{
            marginTop: 12, padding: 14, borderRadius: 12,
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#666', letterSpacing: 1, marginBottom: 10 }}>ADD SUPPLEMENT</div>
            <input
              type="text" value={newName} onChange={e => setNewName(e.target.value)}
              placeholder="Name (e.g. Creatine)"
              autoFocus
              style={{
                width: '100%', boxSizing: 'border-box', padding: '10px 12px', marginBottom: 8,
                borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.03)', color: '#FFF', fontSize: 14,
                fontFamily: 'var(--font-sans)', outline: 'none',
              }}
            />
            <input
              type="text" value={newDosage} onChange={e => setNewDosage(e.target.value)}
              placeholder="Dosage (e.g. 5g, 2000 IU)"
              style={{
                width: '100%', boxSizing: 'border-box', padding: '10px 12px', marginBottom: 12,
                borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.03)', color: '#FFF', fontSize: 14,
                fontFamily: 'var(--font-mono)', outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => { setShowAddForm(false); setNewName(''); setNewDosage('') }} style={{
                flex: 1, padding: '10px 0', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.5)',
                fontSize: 13, fontWeight: 600,
              }}>Cancel</button>
              <button type="button" onClick={handleAddSupplement} disabled={!newName.trim()} style={{
                flex: 1, padding: '10px 0', borderRadius: 10, border: 'none', cursor: 'pointer',
                background: newName.trim() ? '#FFF' : 'rgba(255,255,255,0.06)',
                color: newName.trim() ? '#000' : 'rgba(255,255,255,0.2)',
                fontSize: 13, fontWeight: 600, transition: 'all 0.15s',
              }}>Add</button>
            </div>
          </div>
        )}
      </div>

      {/* ── Hydration ── */}
      <div style={card}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 10 }}>HYDRATION</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 800, color: '#2563EB' }}>
            {n.waterIntake.toFixed(1)}
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444444' }}>/ {n.waterTarget}L</span>
        </div>
        {/* Progress bar */}
        <div style={{ height: 6, borderRadius: 4, background: '#1A1A1A', marginBottom: 12 }}>
          <div style={{
            height: '100%', borderRadius: 4,
            width: `${Math.min(100, (n.waterIntake / n.waterTarget) * 100)}%`,
            background: '#2563EB', transition: 'width 0.3s',
          }} />
        </div>
        {/* Quick add buttons */}
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { label: '+Glass', amount: 0.25 },
            { label: '+Bottle', amount: 0.5 },
            { label: '+750ml', amount: 0.75 },
          ].map(b => (
            <button key={b.label} type="button" onClick={() => { dispatch(addWater(b.amount)); dispatch(bumpBodyScore(1)) }} style={{
              flex: 1, padding: '8px 0', borderRadius: 8, cursor: 'pointer',
              background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.15)',
              color: '#2563EB', fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
              letterSpacing: 0.5, transition: 'background 0.15s',
            }}>
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Micros from Food ── */}
      <div style={card}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 12 }}>MICROS FROM FOOD</div>
        {n.microNutrients.map(m => {
          const pct = Math.min(100, (m.current / m.target) * 100)
          return (
            <div key={m.id} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 12, color: '#FFFFFF' }}>{m.name}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: m.color }}>
                  {m.current}{m.unit} <span style={{ color: '#444444' }}>/ {m.target}{m.unit}</span>
                </span>
              </div>
              <div style={{ height: 4, borderRadius: 2, background: '#1A1A1A' }}>
                <div style={{
                  height: '100%', borderRadius: 2, width: `${pct}%`,
                  background: m.color, transition: 'width 0.3s',
                  opacity: pct > 80 ? 1 : 0.6,
                }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Weekly Summary ── */}
      <div style={card}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 10 }}>WEEKLY STREAK</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
              const today = new Date().getDay()
              const adjustedDay = i === 0 ? 1 : i // M=1, T=2...
              const hit = adjustedDay <= (today === 0 ? 7 : today) && n.caloriesEaten > 0
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: hit ? 'rgba(34,197,94,0.12)' : '#1A1A1A',
                    border: `1.5px solid ${hit ? '#22C55E' : '#1A1A1A'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {hit && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>{d}</span>
                </div>
              )
            })}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 800, color: '#22C55E' }}>5</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1 }}>DAY STREAK</div>
          </div>
        </div>
      </div>

      {/* ── AI Insight ── */}
      <div style={{ ...card, borderLeft: '3px solid #2563EB' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#2563EB', letterSpacing: 1.5, marginBottom: 6 }}>AI INSIGHT</div>
        <div style={{ fontSize: 13, color: '#888888', lineHeight: 1.5, opacity: aiSugg.loading ? 0.5 : 1, transition: 'opacity 0.3s' }}>
          {aiSugg.text}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════
   SCREEN 3: PRE-FUEL + TIMING
   ═══════════════════════════════════════════════════ */

function PreFuelTiming() {
  const n = useAppSelector(s => s.nutrition.today)
  const pf = n.preFuel

  if (!pf) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0', color: '#444444' }}>
        <div style={{ fontSize: 13 }}>No upcoming workout scheduled</div>
        <div style={{ fontSize: 11, color: '#333333', marginTop: 4 }}>Pre-fuel suggestions appear when you have a session planned</div>
      </div>
    )
  }

  const priorityColors = { high: '#E5383B', medium: '#888888', low: '#2563EB' }

  // Mock 24h fuel plan
  const fuelPlan = [
    { time: '7:00 PM', label: 'Carb-Heavy Dinner', desc: '100g+ carbs. Pasta, rice, or potatoes. Load glycogen for tomorrow.', type: 'meal' as const },
    { time: '8:30 PM', label: 'Hydration Check', desc: 'Drink 500ml water. You need 1.2L before bed to be on track.', type: 'water' as const },
    { time: '10:00 PM', label: 'Sleep', desc: 'Begin fasting window. 7+ hours sleep for optimal recovery.', type: 'sleep' as const },
    { time: '12:00 PM', label: 'Break Fast — Pre-Fuel', desc: 'Oatmeal + banana + honey. 80g carbs, 15g protein. 90 min before session.', type: 'meal' as const },
    { time: '1:30 PM', label: 'Hydration Top-Up', desc: '500ml water with electrolytes. Arrive hydrated.', type: 'water' as const },
    { time: pf.workoutTime, label: pf.workoutName, desc: 'Session starts. Fuel status: optimal.', type: 'session' as const },
  ]

  const typeColors = { meal: '#888888', water: '#2563EB', sleep: '#2563EB', session: '#22C55E' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* ── Training Preview Card ── */}
      <div style={{ ...card, borderLeft: '3px solid #22C55E' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', letterSpacing: 1.5, marginBottom: 8 }}>NEXT SESSION</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF' }}>{pf.workoutName}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444444', marginTop: 2 }}>{pf.workoutTime}</div>
          </div>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 6 }}>FUEL NEEDS</div>
        <div style={{ display: 'flex', gap: 16 }}>
          <FuelNeed label="Carbs" value={`${pf.carbsNeeded}g`} color="#22C55E" />
          <FuelNeed label="Protein" value={`${pf.proteinNeeded}g`} color="#E5383B" />
          <FuelNeed label="Water" value={`${pf.waterNeeded}L`} color="#2563EB" />
        </div>
      </div>

      {/* ── Pre-Fuel Alerts ── */}
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 8 }}>PRE-FUEL ALERTS</div>
        {pf.alerts.map((a, i) => (
          <div key={i} style={{
            ...card, padding: 14, marginBottom: 8,
            borderLeft: `3px solid ${priorityColors[a.priority]}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%', marginTop: 6, flexShrink: 0,
                background: priorityColors[a.priority],
              }} />
              <div style={{ fontSize: 13, color: '#888888', lineHeight: 1.5 }}>{a.message}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── 24-Hour Fuel Plan Timeline ── */}
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 8 }}>24H FUEL PLAN</div>
        <div style={{ position: 'relative', paddingLeft: 18 }}>
          {/* Timeline line */}
          <div style={{ position: 'absolute', left: 4, top: 8, bottom: 8, width: 1.5, background: '#1A1A1A' }} />

          {fuelPlan.map((item, i) => (
            <div key={i} style={{ position: 'relative', marginBottom: 12 }}>
              {/* Dot */}
              <div style={{
                position: 'absolute', left: -14, top: 8,
                width: 8, height: 8, borderRadius: '50%',
                background: typeColors[item.type],
                boxShadow: `0 0 6px ${typeColors[item.type]}44`,
              }} />

              <div style={{
                ...card, padding: 12,
                borderLeft: `2px solid ${typeColors[item.type]}33`,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888' }}>{item.time}</span>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 10, color: typeColors[item.type],
                    letterSpacing: 0.5, fontWeight: 600,
                  }}>
                    {item.type.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF', marginBottom: 3 }}>{item.label}</div>
                <div style={{ fontSize: 11, color: '#888888', lineHeight: 1.4 }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Fasting Adjustments ── */}
      <div style={card}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 8 }}>FASTING ADJUSTMENT</div>
        <div style={{ fontSize: 13, color: '#888888', lineHeight: 1.5, marginBottom: 8 }}>
          Training day detected. Your {n.fastingWindow.protocol} window has been adjusted — break fast at 12:00 PM to allow 90 min pre-fuel before your {pf.workoutTime} session.
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(229,56,59,0.06)', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#E5383B' }}>8:00 PM</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 0.5 }}>FAST START</div>
          </div>
          <div style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(34,197,94,0.06)', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: '#22C55E' }}>12:00 PM</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 0.5 }}>BREAK FAST</div>
          </div>
        </div>
      </div>

      {/* ── AI Coach ── */}
      <div style={{ ...card, borderLeft: '3px solid #2563EB' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#2563EB', letterSpacing: 1.5, marginBottom: 6 }}>AI COACH</div>
        <div style={{ fontSize: 13, color: '#888888', lineHeight: 1.5 }}>
          {pf.aiInsight}
        </div>
      </div>
    </div>
  )
}

/* ═══ Shared sub-components ═══ */

function MiniMetric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 0.5, marginTop: 1 }}>{label.toUpperCase()}</div>
    </div>
  )
}

function FuelNeed({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 0.5 }}>{label.toUpperCase()}</div>
    </div>
  )
}

const card: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16,
}

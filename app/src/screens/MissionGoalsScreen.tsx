import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../store'
import { setMission, type Mission, type SubGoal, type MissionCategory } from '../store/slices/missionSlice'

/* ═══ Presets per category ═══ */
interface Preset {
  id: string
  label: string
  fields: { id: string; label: string; placeholder: string }[]
}

const presets: Record<string, Preset[]> = {
  strength: [
    { id: 'bench', label: 'Bench PR', fields: [{ id: 'current', label: 'Current', placeholder: '185 lbs' }, { id: 'target', label: 'Target', placeholder: '225 lbs' }, { id: 'by', label: 'By When', placeholder: 'Apr 15' }] },
    { id: 'squat', label: 'Squat PR', fields: [{ id: 'current', label: 'Current', placeholder: '275 lbs' }, { id: 'target', label: 'Target', placeholder: '315 lbs' }, { id: 'by', label: 'By When', placeholder: 'Apr 15' }] },
    { id: 'deadlift', label: 'Deadlift PR', fields: [{ id: 'current', label: 'Current', placeholder: '315 lbs' }, { id: 'target', label: 'Target', placeholder: '365 lbs' }, { id: 'by', label: 'By When', placeholder: 'Apr 15' }] },
    { id: 'sessions', label: 'Weekly Sessions', fields: [{ id: 'target', label: 'Target', placeholder: '4' }, { id: 'per', label: 'Per', placeholder: 'week' }] },
    { id: 'volume', label: 'Volume Load', fields: [{ id: 'target', label: 'Target', placeholder: '50,000 lbs' }, { id: 'per', label: 'Per', placeholder: 'week' }] },
  ],
  nutrition: [
    { id: 'calories', label: 'Calorie Target', fields: [{ id: 'target', label: 'Target', placeholder: '2,100' }, { id: 'unit', label: 'Unit', placeholder: 'cal/day' }] },
    { id: 'protein', label: 'Protein Target', fields: [{ id: 'target', label: 'Target', placeholder: '180' }, { id: 'unit', label: 'Unit', placeholder: 'g/day' }] },
    { id: 'deficit', label: 'Caloric Deficit', fields: [{ id: 'target', label: 'Target', placeholder: '-300' }, { id: 'unit', label: 'Unit', placeholder: 'cal/day' }] },
    { id: 'water', label: 'Water Intake', fields: [{ id: 'target', label: 'Target', placeholder: '3' }, { id: 'unit', label: 'Unit', placeholder: 'L/day' }] },
    { id: 'meals', label: 'Meal Consistency', fields: [{ id: 'target', label: 'Target', placeholder: '3' }, { id: 'per', label: 'Per', placeholder: 'day' }] },
  ],
  sleep: [
    { id: 'duration', label: 'Duration Target', fields: [{ id: 'target', label: 'Target', placeholder: '7.5' }, { id: 'unit', label: 'Unit', placeholder: 'hours' }] },
    { id: 'bedtime', label: 'Bedtime Target', fields: [{ id: 'target', label: 'Target', placeholder: '10:30 PM' }, { id: 'per', label: 'Frequency', placeholder: 'nightly' }] },
    { id: 'consistency', label: 'Consistency Score', fields: [{ id: 'target', label: 'Target', placeholder: '90' }, { id: 'unit', label: 'Unit', placeholder: '%' }] },
  ],
  bodycomp: [
    { id: 'weight', label: 'Target Weight', fields: [{ id: 'current', label: 'Current', placeholder: '192 lbs' }, { id: 'target', label: 'Target', placeholder: '182 lbs' }, { id: 'by', label: 'By When', placeholder: 'Mar 22' }] },
    { id: 'bodyfat', label: 'Body Fat %', fields: [{ id: 'current', label: 'Current', placeholder: '18%' }, { id: 'target', label: 'Target', placeholder: '14%' }, { id: 'by', label: 'By When', placeholder: 'May 1' }] },
    { id: 'leanmass', label: 'Lean Mass', fields: [{ id: 'current', label: 'Current', placeholder: '157 lbs' }, { id: 'target', label: 'Target', placeholder: '162 lbs' }, { id: 'by', label: 'By When', placeholder: 'Jun 1' }] },
  ],
}

const catColors: Record<string, string> = {
  strength: '#E5383B',
  nutrition: '#22C55E',
  sleep: '#8B5CF6',
  bodycomp: '#FFFFFF',
}

const catLabels: Record<string, string> = {
  strength: 'STRENGTH', nutrition: 'NUTRITION', sleep: 'SLEEP', bodycomp: 'BODY COMP',
}

const aiInsights: Record<string, string> = {
  strength: 'Based on typical strength progression, a <strong style="color:#22C55E">5-10%</strong> increase over 8-12 weeks is realistic for intermediate lifters. AI will track your volume load, weekly sessions, and key lifts against these targets.',
  nutrition: 'Your <strong style="color:#22C55E">daily targets</strong> will be tracked automatically from logged meals. AI adjusts weekly if you\'re consistently over or under. <strong style="color:#F59E0B">Protein</strong> is the hardest macro to hit — you\'ll get reminders if you\'re behind by 3pm.',
  sleep: 'Sleep consistency matters more than duration alone. AI tracks your <strong style="color:#8B5CF6">bedtime variance</strong> over 7-14 days. Even <strong style="color:#E5383B">30 minutes</strong> of inconsistency can impact HRV and recovery scores.',
  bodycomp: 'A safe rate of fat loss is <strong style="color:#22C55E">0.5-1 lb/week</strong>. AI will correlate your weight trend with nutrition adherence and training volume. If the rate stalls, it\'ll suggest adjustments before you plateau.',
}

/* ════════════════════════════════════════════════
   INDIVIDUAL GOAL INPUT SCREEN
   ════════════════════════════════════════════════ */
export default function MissionGoalsScreen() {
  const { category = 'strength' } = useParams<{ category: string }>()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const color = catColors[category] ?? '#FFFFFF'
  const available = presets[category] ?? presets.strength

  const [added, setAdded] = useState<string[]>([])
  const [values, setValues] = useState<Record<string, Record<string, string>>>({})

  const addedGoals = useMemo(() =>
    available.filter(p => added.includes(p.id)),
  [available, added])

  function toggleGoal(id: string) {
    setAdded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  function updateField(goalId: string, fieldId: string, val: string) {
    setValues(prev => ({
      ...prev,
      [goalId]: { ...(prev[goalId] ?? {}), [fieldId]: val },
    }))
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <header style={headerStyle}>
        <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>
          {catLabels[category] ?? 'GOALS'}
        </div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Quick-add pills */}
        <div style={{
          display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 8, marginBottom: 16,
          WebkitOverflowScrolling: 'touch', msOverflowStyle: 'none', scrollbarWidth: 'none',
        }}>
          {available.map(p => {
            const active = added.includes(p.id)
            return (
              <div
                key={p.id}
                onClick={() => toggleGoal(p.id)}
                style={{
                  flexShrink: 0, background: active ? `${color}18` : '#0C0C0C',
                  border: active ? `1px solid ${color}50` : '1px solid #1A1A1A',
                  borderRadius: 20, padding: '7px 14px', cursor: 'pointer',
                  fontSize: 12, color: active ? color : '#888888',
                  transition: 'all 0.15s', whiteSpace: 'nowrap',
                }}
              >
                {p.label}
              </div>
            )
          })}
          <div
            onClick={() => {/* custom – future */}}
            style={{
              flexShrink: 0, background: '#0C0C0C', border: '1px solid #333333', borderRadius: 20,
              padding: '7px 14px', cursor: 'pointer', fontSize: 12, color: '#FFFFFF',
              whiteSpace: 'nowrap',
            }}
          >+ Custom</div>
        </div>

        {/* Goal cards */}
        {addedGoals.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#333333', fontSize: 13 }}>
            Tap a goal above to add it
          </div>
        )}

        {addedGoals.map(goal => (
          <div key={goal.id} style={{
            background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
            padding: 16, marginBottom: 10,
          }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 12 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF' }}>{goal.label}</span>
            </div>

            {/* Fields row */}
            <div style={{ display: 'flex', gap: 8 }}>
              {goal.fields.map(f => (
                <div key={f.id} style={{ flex: 1 }}>
                  <div style={{ fontSize: 10, color: '#444444', marginBottom: 4 }}>{f.label}</div>
                  <input
                    type="text"
                    value={values[goal.id]?.[f.id] ?? ''}
                    onChange={e => updateField(goal.id, f.id, e.target.value)}
                    placeholder={f.placeholder}
                    style={{
                      width: '100%', boxSizing: 'border-box',
                      background: '#000000', border: '1px solid #1A1A1A', borderRadius: 10,
                      padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: 14,
                      fontWeight: 600, color: '#FFFFFF', outline: 'none',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* AI Suggestion */}
        {addedGoals.length > 0 && (
          <div style={{
            background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 12,
            borderLeft: `3px solid ${color}`, padding: '14px 16px', marginTop: 16, marginBottom: 20,
          }}>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
              textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8,
            }}>AI ASSESSMENT</div>
            <div
              style={{ fontSize: 12, color: '#888888', lineHeight: 1.7 }}
              dangerouslySetInnerHTML={{ __html: aiInsights[category] ?? aiInsights.strength }}
            />
          </div>
        )}

        {/* Save button */}
        {addedGoals.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const missionNames: Record<string, string> = {
                strength: 'Strength Goals',
                bodycomp: 'Body Composition',
                nutrition: 'Nutrition Goals',
                sleep: 'Sleep Optimization',
              }
              const categoryMap: Record<string, MissionCategory> = {
                strength: 'strength',
                nutrition: 'nutrition',
                sleep: 'sleep',
                bodycomp: 'nutrition',
              }
              const today = new Date()
              const target = new Date(today)
              target.setDate(target.getDate() + 12 * 7)
              const fmt = (d: Date) =>
                d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

              const subGoals: SubGoal[] = addedGoals.map((goal, i) => {
                const v = values[goal.id] ?? {}
                const currentVal = parseFloat(v.current || '0') || 0
                const targetVal = parseFloat(v.target || '0') || 0
                return {
                  id: `sg-${Date.now()}-${i}`,
                  category: categoryMap[category] ?? 'strength',
                  name: goal.label,
                  current: currentVal,
                  target: targetVal,
                  unit: v.unit || v.per || '',
                  pillLabel: `${goal.label} 0/${targetVal}`,
                  status: 'on_track' as const,
                  detail: 'Just started',
                }
              })

              const goalSummary = addedGoals.map(g => g.label).join(', ')

              const mission: Mission = {
                id: `mission-${Date.now()}`,
                name: missionNames[category] ?? 'Custom Goals',
                description: `${missionNames[category] ?? 'Goals'}: ${goalSummary}`,
                startDate: fmt(today),
                targetDate: fmt(target),
                totalWeeks: 12,
                currentWeek: 1,
                progress: 0,
                subGoals,
                aiGamePlan: `You've just kicked off <strong>${missionNames[category] ?? 'your mission'}</strong> with ${addedGoals.length} goal${addedGoals.length > 1 ? 's' : ''}: <strong style="color:#22C55E">${goalSummary}</strong>. AI will track your progress weekly and suggest adjustments to keep you on pace over the next <strong>12 weeks</strong>.`,
                type: 'general',
              }

              dispatch(setMission(mission))
              navigate('/mission')
            }}
            style={{
              width: '100%', padding: '14px 0', borderRadius: 12,
              background: '#FFFFFF', color: '#000000',
              fontSize: 14, fontWeight: 700, border: 'none', cursor: 'pointer',
            }}
          >
            Save Goals
          </button>
        )}
      </div>
    </div>
  )
}

const headerStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
}
const backBtnStyle: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

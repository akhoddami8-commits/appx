import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { chatJSON, isAIAvailable } from '../services/ai'
import { useAppDispatch } from '../store'
import { setMission, type Mission, type SubGoal } from '../store/slices/missionSlice'

const card: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 16,
  padding: '24px 20px', marginBottom: 12,
}

const examples = [
  'I want to lose 10 lbs in the next 10 weeks',
  'Get my 5K under 25 minutes by April',
  'Build muscle while staying under 15% body fat',
]


export default function MissionNewScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [mode, setMode] = useState<'choose' | 'describe'>('choose')
  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)

  /* ── Text input mode ── */
  if (mode === 'describe') {
    return (
      <div style={{ minHeight: '100vh', background: '#000000', animation: 'pageFadeIn 0.35s ease-out' }}>
        <header style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
        }}>
          <button type="button" onClick={() => setMode('choose')} style={backBtn}>←</button>
          <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>DESCRIBE GOAL</div>
          <div style={{ width: 28 }} />
        </header>

        <div style={{ padding: '0 20px' }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>
              What do you want to achieve?
            </div>
            <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.5 }}>
              Describe your goal in plain language. AI will break it down into measurable targets.
            </div>
          </div>

          <textarea
            autoFocus
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="e.g. I want to lose 10 lbs in 10 weeks..."
            style={{
              width: '100%', height: 120, padding: '14px 16px',
              background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
              color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter, sans-serif',
              lineHeight: 1.6, resize: 'none', outline: 'none', boxSizing: 'border-box',
            }}
          />

          {/* Example prompts */}
          <div style={{ marginTop: 14 }}>
            {examples.map((ex, i) => (
              <div
                key={i}
                onClick={() => setPrompt(ex)}
                style={{
                  background: '#000000', border: '1px solid #1A1A1A', borderRadius: 10,
                  padding: '10px 14px', marginBottom: 8, cursor: 'pointer',
                  fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444',
                  fontStyle: 'italic', transition: 'border-color 0.15s',
                }}
              >
                "{ex}"
              </div>
            ))}
          </div>

          {/* Generate button */}
          <button
            type="button"
            onClick={async () => {
              setGenerating(true)
              try {
                const today = new Date()
                const tenWeeks = new Date(today.getTime() + 70 * 24 * 60 * 60 * 1000)

                interface AIResult {
                  name: string
                  description: string
                  totalWeeks: number
                  subGoals: { category: string; name: string; target: number; unit: string; pillLabel: string }[]
                  aiGamePlan: string
                }

                const fallback: AIResult = {
                  name: prompt.slice(0, 40),
                  description: prompt,
                  totalWeeks: 10,
                  subGoals: [
                    { category: 'nutrition', name: 'Daily Caloric Deficit', target: 300, unit: 'cal', pillLabel: 'Deficit' },
                    { category: 'strength', name: 'Weekly Sessions', target: 3, unit: 'sessions', pillLabel: 'Training' },
                    { category: 'sleep', name: 'Sleep 7.5h+', target: 7.5, unit: 'h', pillLabel: 'Sleep' },
                  ],
                  aiGamePlan: `Your mission: ${prompt}. We'll track your progress weekly across nutrition, training, and recovery.`,
                }

                const aiResult = isAIAvailable()
                  ? await chatJSON<AIResult>(
                      'You are a fitness AI. Given a user goal, create a structured mission plan. Return JSON: { "name": "short title", "description": "1-2 sentence description", "totalWeeks": number, "subGoals": [{ "category": "nutrition|cardio|strength|sleep", "name": "goal name", "target": number, "unit": "unit", "pillLabel": "short label" }], "aiGamePlan": "2-3 sentence HTML game plan with <strong> tags for emphasis" }',
                      `User goal: "${prompt}"`,
                      fallback,
                      { maxTokens: 500, temperature: 0.7 },
                    )
                  : fallback

                const mission: Mission = {
                  id: `mission-${Date.now()}`,
                  name: aiResult.name || prompt.slice(0, 40),
                  description: aiResult.description || prompt,
                  startDate: today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  targetDate: tenWeeks.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  totalWeeks: aiResult.totalWeeks || 10,
                  currentWeek: 1,
                  progress: 0,
                  subGoals: (aiResult.subGoals || fallback.subGoals).map((sg, i): SubGoal => ({
                    id: `sg-${i}`,
                    category: (sg.category as SubGoal['category']) || 'nutrition',
                    name: sg.name,
                    current: 0,
                    target: sg.target,
                    unit: sg.unit,
                    pillLabel: sg.pillLabel,
                    status: 'on_track',
                    detail: 'Just started',
                  })),
                  aiGamePlan: aiResult.aiGamePlan || fallback.aiGamePlan,
                  type: 'general',
                }

                dispatch(setMission(mission))
              } catch {
                // Fallback: create a basic mission
                const today = new Date()
                const tenWeeks = new Date(today.getTime() + 70 * 24 * 60 * 60 * 1000)
                dispatch(setMission({
                  id: `mission-${Date.now()}`,
                  name: prompt.slice(0, 40),
                  description: prompt,
                  startDate: today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  targetDate: tenWeeks.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  totalWeeks: 10,
                  currentWeek: 1,
                  progress: 0,
                  subGoals: [],
                  aiGamePlan: `Your mission: ${prompt}. Track your progress weekly.`,
                  type: 'general',
                }))
              } finally {
                setGenerating(false)
              }
              navigate('/mission')
            }}
            disabled={!prompt.trim() || generating}
            style={{
              width: '100%', padding: '14px 0', marginTop: 20, borderRadius: 12,
              background: (prompt.trim() && !generating) ? '#FFFFFF' : '#1A1A1A',
              color: (prompt.trim() && !generating) ? '#000000' : '#444444',
              fontSize: 14, fontWeight: 700, border: 'none',
              cursor: (prompt.trim() && !generating) ? 'pointer' : 'default',
              transition: 'all 0.2s',
            }}
          >
            {generating ? 'Generating...' : 'Generate Mission Plan'}
          </button>
        </div>
      </div>
    )
  }

  /* ── Choose mode ── */
  return (
    <div style={{ minHeight: '100vh', background: '#000000', animation: 'pageFadeIn 0.35s ease-out' }}>
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>NEW MISSION</div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF', marginBottom: 8 }}>
            What's your mission?
          </div>
          <div style={{ fontSize: 13, color: '#888888', lineHeight: 1.5 }}>
            Tell us the goal. AI builds the plan. Your wearable tracks it.
          </div>
        </div>

        {/* Option 1 — Describe */}
        <div onClick={() => setMode('describe')} style={{ ...card, cursor: 'pointer' }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#FFFFFF', marginBottom: 6 }}>
            Describe your goal
          </div>
          <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.6, marginBottom: 14 }}>
            Tell us what you want to achieve in plain language. AI will break it down into measurable targets across nutrition, training, and sleep — all tracked automatically.
          </div>
          {examples.map((ex, i) => (
            <div key={i} style={{
              background: '#000000', border: '1px solid #1A1A1A', borderRadius: 10,
              padding: '10px 14px', marginBottom: 6,
              fontFamily: 'var(--font-mono)', fontSize: 11, color: '#444444', fontStyle: 'italic',
            }}>
              "{ex}"
            </div>
          ))}
        </div>

        {/* OR divider */}
        <div style={{
          textAlign: 'center', padding: '12px 0',
          fontSize: 11, color: '#333333', letterSpacing: 2,
        }}>OR</div>

        {/* Option 2 — Build yourself */}
        <div onClick={() => navigate('/mission/new/build')} style={{ ...card, cursor: 'pointer' }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#FFFFFF', marginBottom: 6 }}>
            Build it yourself
          </div>
          <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.6 }}>
            Train for a race, set individual goals, or upload a coach plan. Pick your path.
          </div>
        </div>
      </div>
    </div>
  )
}

const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

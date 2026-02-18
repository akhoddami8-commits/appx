import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../store'
import { setMission } from '../store/slices/missionSlice'
import type { Mission } from '../store/slices/missionSlice'
import { chatJSON, isAIAvailable } from '../services/ai'

/* ═══ Distance data ═══ */
interface DistanceOption { id: string; label: string; sub?: string }

const distanceMap: Record<string, DistanceOption[]> = {
  running: [
    { id: '5k', label: '5K' },
    { id: '10k', label: '10K' },
    { id: 'half', label: 'Half Marathon', sub: '13.1 mi' },
    { id: 'marathon', label: 'Marathon', sub: '26.2 mi' },
    { id: 'ultra', label: 'Ultra', sub: '50K+' },
  ],
  triathlon: [
    { id: 'sprint', label: 'Sprint' },
    { id: 'olympic', label: 'Olympic' },
    { id: 'half-ironman', label: 'Half Ironman', sub: '70.3' },
    { id: 'ironman', label: 'Ironman', sub: '140.6' },
  ],
  cycling: [
    { id: 'fondo', label: 'Gran Fondo', sub: '100+ mi' },
    { id: 'century', label: 'Century', sub: '100 mi' },
    { id: 'crit', label: 'Crit' },
    { id: 'tt', label: 'Time Trial' },
  ],
  swimming: [
    { id: 'ow-1mi', label: 'Open Water 1mi' },
    { id: 'ow-2mi', label: 'Open Water 2mi' },
    { id: 'ow-5k', label: 'Open Water 5K' },
    { id: 'pool', label: 'Pool Event' },
  ],
}

const typeLabels: Record<string, string> = {
  running: 'RUNNING', triathlon: 'TRIATHLON', cycling: 'CYCLING', swimming: 'SWIMMING',
}

/* ═══ Fitness fields per type ═══ */
interface FitnessField { id: string; label: string; placeholder: string; hint?: string }

const fitnessFields: Record<string, FitnessField[]> = {
  running: [
    { id: 'weekly_miles', label: 'Weekly Mileage', placeholder: 'e.g. 20' },
    { id: 'easy_pace', label: 'Easy Pace / mi', placeholder: "e.g. 9:30" },
  ],
  triathlon: [
    { id: 'swim_hrs', label: 'Weekly Swim Hours', placeholder: 'e.g. 2' },
    { id: 'bike_hrs', label: 'Weekly Bike Hours', placeholder: 'e.g. 4' },
    { id: 'run_hrs', label: 'Weekly Run Hours', placeholder: 'e.g. 3' },
  ],
  cycling: [
    { id: 'ride_hrs', label: 'Weekly Ride Hours', placeholder: 'e.g. 6' },
    { id: 'ftp', label: 'FTP (if known)', placeholder: 'e.g. 220' },
  ],
  swimming: [
    { id: 'pace_100', label: 'Current 100m Pace', placeholder: "e.g. 1:45" },
  ],
}

const methods = [
  {
    id: 'ai',
    icon: '◇',
    title: 'AI builds it',
    desc: 'Based on your current fitness and race date, AI creates a periodized plan — base, build, peak, taper — with weekly targets that adapt as you progress.',
  },
  {
    id: 'upload',
    icon: '↑',
    title: 'Upload coach plan',
    desc: 'Import a training plan spreadsheet from your coach. AI parses the weekly targets and tracks your completion.',
  },
  {
    id: 'manual',
    icon: '✎',
    title: 'Full manual',
    desc: 'Set your own weekly mileage, workout types, and targets for each phase. Total control.',
  },
]

/* ═══ Mock race mission generator ═══ */
function buildRaceMission(raceType: string, dist: string, goalTime: string, raceDate: string): Mission {
  const distLabel = distanceMap[raceType]?.find(d => d.id === dist)
  const name = `${distLabel?.label ?? dist} ${typeLabels[raceType] ?? raceType}`
  return {
    id: `race-${Date.now()}`,
    name,
    description: `Race training plan for ${name}`,
    startDate: 'Feb 10',
    targetDate: raceDate || 'Jun 1',
    totalWeeks: 16,
    currentWeek: 6,
    progress: 38,
    type: 'race',
    raceType,
    raceDistance: dist,
    goalTime: goalTime || undefined,
    phases: [
      { name: 'Base', weeks: '1–5', color: '#22C55E', status: 'done' },
      { name: 'Build', weeks: '6–10', color: '#F59E0B', status: 'current' },
      { name: 'Peak', weeks: '11–14', color: '#E5383B', status: 'upcoming' },
      { name: 'Taper', weeks: '15–16', color: '#8B5CF6', status: 'upcoming' },
    ],
    currentPhase: 'Build',
    aiCoach: `You're in the <strong style="color:#F59E0B">Build phase</strong> — mileage is increasing. Last week you hit <strong style="color:#22C55E">92%</strong> of your volume target. Your long run is progressing well at <strong style="color:#22C55E">12 mi</strong>. Watch your <strong style="color:#8B5CF6">sleep</strong> — two nights under 7h this week. Fatigue accumulates.`,
    weekCards: [
      {
        label: 'This Week', badge: 'current', rows: [
          { name: 'Total Volume', value: '28', target: '32', unit: 'mi', status: 'behind' },
          { name: 'Runs Completed', value: '3', target: '5', unit: '', status: 'behind' },
          { name: 'Key Workout', value: 'Tempo 5mi', target: 'Tempo 5mi', unit: '', status: 'on_track' },
          { name: 'Long Run', value: '12', target: '14', unit: 'mi', status: 'behind' },
          { name: 'Avg Sleep', value: '6.8', target: '7.5', unit: 'h', status: 'behind' },
        ],
      },
      {
        label: 'Last Week', badge: 'completed', rows: [
          { name: 'Total Volume', value: '30', target: '30', unit: 'mi', status: 'on_track' },
          { name: 'Runs Completed', value: '5', target: '5', unit: '', status: 'on_track' },
          { name: 'Key Workout', value: '6×800m', target: '6×800m', unit: '', status: 'on_track' },
          { name: 'Long Run', value: '12', target: '12', unit: 'mi', status: 'on_track' },
          { name: 'Avg Sleep', value: '7.4', target: '7.5', unit: 'h', status: 'on_track' },
        ],
      },
      {
        label: 'Next Week', badge: 'upcoming', rows: [
          { name: 'Total Volume', value: '—', target: '35', unit: 'mi', status: 'planned' },
          { name: 'Runs Completed', value: '—', target: '5', unit: '', status: 'planned' },
          { name: 'Key Workout', value: '—', target: 'Tempo 6mi', unit: '', status: 'planned' },
          { name: 'Long Run', value: '—', target: '15', unit: 'mi', status: 'planned' },
          { name: 'Avg Sleep', value: '—', target: '7.5', unit: 'h', status: 'planned' },
        ],
      },
    ],
    subGoals: [],
    aiGamePlan: '',
  } as Mission & Record<string, unknown> as Mission
}

/* ════════════════════════════════════════════════
   RACE SETUP SCREEN
   ════════════════════════════════════════════════ */
export default function MissionRaceSetupScreen() {
  const { type = 'running' } = useParams<{ type: string }>()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()

  const distances = distanceMap[type] ?? distanceMap.running
  const fields = fitnessFields[type] ?? fitnessFields.running

  const [selectedDist, setSelectedDist] = useState<string | null>(null)
  const [raceDate, setRaceDate] = useState('')
  const [goalTime, setGoalTime] = useState('')
  const [fitnessVals, setFitnessVals] = useState<Record<string, string>>({})
  const [method, setMethod] = useState('ai')
  const [generating, setGenerating] = useState(false)

  const weeksHint = raceDate ? (() => {
    const diff = Math.round((new Date(raceDate).getTime() - Date.now()) / (7 * 24 * 3600 * 1000))
    return diff > 0 ? `${diff} weeks from now` : 'Date is in the past'
  })() : ''

  const canGenerate = !!selectedDist && !!raceDate

  async function handleGenerate() {
    const m = buildRaceMission(type, selectedDist!, goalTime, raceDate)

    if (isAIAvailable()) {
      setGenerating(true)
      try {
        const weeksUntilRace = Math.max(1, Math.round(
          (new Date(raceDate).getTime() - Date.now()) / (7 * 24 * 3600 * 1000),
        ))
        const fitnessInfo = Object.entries(fitnessVals)
          .filter(([, v]) => v)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ')

        interface AIRacePlan {
          phases: { name: string; weeks: number; focus: string }[]
          weeklyMileage: number
          keyWorkouts: string[]
          tips: string[]
        }

        const fallback: AIRacePlan = {
          phases: (m.phases ?? []).map(p => ({ name: p.name, weeks: 4, focus: p.name + ' training' })),
          weeklyMileage: 30,
          keyWorkouts: ['Tempo run', 'Long run', 'Intervals'],
          tips: ['Stay consistent', 'Prioritise sleep', 'Fuel properly'],
        }

        const aiPlan = await chatJSON<AIRacePlan>(
          'You are a running coach creating a race training plan. Return JSON with: { phases: [{ name, weeks, focus }], weeklyMileage: number, keyWorkouts: [string], tips: [string] }',
          `Race type: ${type}, Distance: ${selectedDist}, Goal time: ${goalTime || 'just finish'}, Weeks until race: ${weeksUntilRace}, Current fitness: ${fitnessInfo || 'not provided'}`,
          fallback,
          { maxTokens: 600 },
        )

        // Enhance the mission with AI response
        if (aiPlan.phases && aiPlan.phases.length > 0) {
          const phaseColors = ['#22C55E', '#F59E0B', '#E5383B', '#8B5CF6', '#3B82F6']
          m.phases = aiPlan.phases.map((p, i) => ({
            name: p.name,
            weeks: `${p.weeks}w`,
            color: phaseColors[i % phaseColors.length],
            status: i === 0 ? 'current' as const : 'upcoming' as const,
          }))
          m.currentPhase = aiPlan.phases[0].name
        }

        if (aiPlan.tips && aiPlan.tips.length > 0) {
          m.aiCoach = aiPlan.tips.map(t => `• ${t}`).join('<br/>')
        }

        if (aiPlan.keyWorkouts && aiPlan.keyWorkouts.length > 0) {
          m.aiGamePlan = `<strong>Key Workouts:</strong> ${aiPlan.keyWorkouts.join(', ')}`
        }
      } catch {
        // fall through — use the base hardcoded mission
      } finally {
        setGenerating(false)
      }
    }

    dispatch(setMission(m))
    navigate('/mission')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <header style={headerStyle}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>
          {typeLabels[type] ?? 'RACE'}
        </div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Distance picker */}
        <div style={secLabel}>SELECT DISTANCE</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 24 }}>
          {distances.map(d => (
            <div
              key={d.id}
              onClick={() => setSelectedDist(d.id)}
              style={{
                ...cardBase,
                border: selectedDist === d.id ? '1px solid #E5383B' : '1px solid #1A1A1A',
                cursor: 'pointer', textAlign: 'center', transition: 'border-color 0.15s',
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>{d.label}</div>
              {d.sub && <div style={{ fontSize: 10, color: '#444444', marginTop: 3 }}>{d.sub}</div>}
            </div>
          ))}
        </div>

        {/* Race Date */}
        <div style={secLabel}>RACE DETAILS</div>
        <label style={fieldLabel}>Race Date</label>
        <input
          type="date"
          value={raceDate}
          onChange={e => setRaceDate(e.target.value)}
          style={inputStyle}
        />
        {weeksHint && <div style={{ fontSize: 10, color: '#333333', marginTop: 4, marginBottom: 10 }}>{weeksHint}</div>}

        <label style={fieldLabel}>Goal Time (optional)</label>
        <input
          type="text"
          value={goalTime}
          onChange={e => setGoalTime(e.target.value)}
          placeholder="Leave blank for 'just finish' mode"
          style={inputStyle}
        />
        <div style={{ fontSize: 10, color: '#333333', marginTop: 4, marginBottom: 14 }}>
          Leave blank for &lsquo;just finish&rsquo; mode
        </div>

        {/* Fitness fields */}
        <div style={secLabel}>CURRENT FITNESS</div>
        {fields.map(f => (
          <div key={f.id} style={{ marginBottom: 10 }}>
            <label style={fieldLabel}>{f.label}</label>
            <input
              type="text"
              value={fitnessVals[f.id] ?? ''}
              onChange={e => setFitnessVals(p => ({ ...p, [f.id]: e.target.value }))}
              placeholder={f.placeholder}
              style={inputStyle}
            />
          </div>
        ))}

        {/* Method selection */}
        <div style={{ ...secLabel, marginTop: 20 }}>HOW DO YOU WANT TO BUILD IT?</div>
        {methods.map(m => (
          <div
            key={m.id}
            onClick={() => setMethod(m.id)}
            style={{
              ...cardBase,
              padding: '18px 16px', marginBottom: 8, cursor: 'pointer',
              border: method === m.id ? '1px solid #FFFFFF' : '1px solid #1A1A1A',
              transition: 'border-color 0.15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 16, color: '#444444' }}>{m.icon}</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>{m.title}</span>
            </div>
            <div style={{ fontSize: 11, color: '#888888', lineHeight: 1.6 }}>{m.desc}</div>
          </div>
        ))}

        {/* Generate button */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!canGenerate || generating}
          style={{
            width: '100%', padding: '14px 0', marginTop: 20, borderRadius: 12,
            background: (canGenerate && !generating) ? '#FFFFFF' : '#1A1A1A',
            color: (canGenerate && !generating) ? '#000000' : '#444444',
            fontSize: 14, fontWeight: 700, border: 'none',
            cursor: (canGenerate && !generating) ? 'pointer' : 'default',
            transition: 'all 0.2s',
          }}
        >
          {generating ? 'Generating Plan...' : 'Generate Plan'}
        </button>
      </div>
    </div>
  )
}

/* ── Shared styles ── */
const headerStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
}
const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}
const secLabel: React.CSSProperties = {
  fontFamily: 'var(--font-mono)', fontSize: 11, color: '#333333',
  textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10,
}
const fieldLabel: React.CSSProperties = {
  display: 'block', fontSize: 11, color: '#444444', marginBottom: 5,
}
const cardBase: React.CSSProperties = {
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: '14px 16px',
}
const inputStyle: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box',
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 12,
  padding: '14px 16px', fontFamily: 'var(--font-mono)', fontSize: 14,
  fontWeight: 600, color: '#FFFFFF', outline: 'none',
}

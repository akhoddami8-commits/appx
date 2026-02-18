import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAISuggestion } from '../hooks/useAISuggestion'

/* ═══ Sport Configs ═══ */
interface SportConfig {
  title: string
  icon: string
  unit: string
  goalLabel: string
  goalValue: string
  weeklyTarget: string
  weeklyUnit: string
  accent: string
  aiTitle: string
  aiDesc: string
  aiTip: string
  recentLabel: string
  stats: { label: string; value: string; color: string }[]
  recent: { name: string; meta: string; metric: string; strain: string }[]
  weekPlan: { day: string; label: string; val: string; status: 'done' | 'current' | 'upcoming' }[]
  weeklyProgress: number
  weeklyActual: string
}

const SPORTS: Record<string, SportConfig> = {
  hike: {
    title: 'HIKING',
    icon: '🥾',
    unit: 'km',
    goalLabel: 'YOUR GOAL',
    goalValue: '100 km this month · Kilimanjaro prep',
    weeklyTarget: '25',
    weeklyUnit: 'km',
    accent: '#22C55E',
    aiTitle: 'Trail Recovery Hike',
    aiDesc: '8 km · Easy pace · Elevation gain 200m',
    aiTip: '💡 Good weather window. Low-intensity hike aids recovery and builds base for Saturday\'s alpine push.',
    recentLabel: 'RECENT HIKES',
    stats: [
      { label: 'ELEV GAIN', value: '4,820m', color: '#22C55E' },
      { label: 'AVG PACE', value: '12:30', color: '#F59E0B' },
      { label: 'LONGEST', value: '22 km', color: '#8B5CF6' },
    ],
    recent: [
      { name: 'Forest Loop', meta: 'Wed · 1h 48m · 8.2 km', metric: '+340m elev', strain: '+4.2' },
      { name: 'Ridge Trail', meta: 'Mon · 3h 12m · 14.6 km', metric: '+820m elev', strain: '+7.8' },
      { name: 'Alpine Push', meta: 'Last Sat · 5h 45m · 22.1 km', metric: '+1,450m elev', strain: '+12.4' },
    ],
    weekPlan: [
      { day: 'M', label: 'TRAIL', val: '14', status: 'done' },
      { day: 'T', label: 'REST', val: '—', status: 'done' },
      { day: 'W', label: 'EASY', val: '8', status: 'done' },
      { day: 'T', label: 'REST', val: '—', status: 'current' },
      { day: 'F', label: 'PREP', val: '5', status: 'upcoming' },
      { day: 'S', label: 'LONG', val: '20', status: 'upcoming' },
      { day: 'S', label: 'REST', val: '—', status: 'upcoming' },
    ],
    weeklyProgress: 44,
    weeklyActual: '22.8',
  },
  row: {
    title: 'ROWING',
    icon: '🚣',
    unit: 'm',
    goalLabel: 'YOUR GOAL',
    goalValue: 'Sub-7:00 2K · Build endurance base',
    weeklyTarget: '20,000',
    weeklyUnit: 'm',
    accent: '#8B5CF6',
    aiTitle: 'Steady State Row',
    aiDesc: '5,000m · Rate 20–22 · 2:05–2:10 split',
    aiTip: '💡 Good recovery. Keep stroke rate low and focus on length. Build your aerobic base today.',
    recentLabel: 'RECENT ROWS',
    stats: [
      { label: 'AVG SPLIT', value: '2:04', color: '#8B5CF6' },
      { label: '2K PR', value: '7:12', color: '#E5383B' },
      { label: 'AVG S/R', value: '24', color: '#F59E0B' },
    ],
    recent: [
      { name: '5K Steady', meta: 'Wed · 22m · 5,000m', metric: '2:08 split', strain: '+5.1' },
      { name: '2K Test', meta: 'Mon · 7:12 · 2,000m', metric: '1:48 split', strain: '+8.2' },
      { name: '10K Row', meta: 'Last Sat · 42m · 10,000m', metric: '2:06 split', strain: '+7.4' },
    ],
    weekPlan: [
      { day: 'M', label: '2K', val: '2K', status: 'done' },
      { day: 'T', label: 'REST', val: '—', status: 'done' },
      { day: 'W', label: 'STDY', val: '5K', status: 'done' },
      { day: 'T', label: 'TECH', val: '3K', status: 'current' },
      { day: 'F', label: 'REST', val: '—', status: 'upcoming' },
      { day: 'S', label: 'LONG', val: '10K', status: 'upcoming' },
      { day: 'S', label: 'REST', val: '—', status: 'upcoming' },
    ],
    weeklyProgress: 50,
    weeklyActual: '10,000',
  },
  ski: {
    title: 'CROSS-COUNTRY',
    icon: '⛷️',
    unit: 'km',
    goalLabel: 'YOUR GOAL',
    goalValue: '50 km race · Sub-3 hours',
    weeklyTarget: '60',
    weeklyUnit: 'km',
    accent: '#60A5FA',
    aiTitle: 'Double Pole Technique',
    aiDesc: '12 km · Easy · Focus on double pole',
    aiTip: '💡 Snow conditions look good. Work on technique today — save legs for weekend distance.',
    recentLabel: 'RECENT SESSIONS',
    stats: [
      { label: 'AVG PACE', value: '4:20', color: '#60A5FA' },
      { label: 'ELEV GAIN', value: '2,100m', color: '#22C55E' },
      { label: 'TOTAL KM', value: '184', color: '#FFFFFF' },
    ],
    recent: [
      { name: 'Classic Intervals', meta: 'Wed · 48m · 12 km', metric: '4:00/km', strain: '+5.8' },
      { name: 'Skate Technique', meta: 'Mon · 52m · 14 km', metric: '3:43/km', strain: '+4.6' },
      { name: 'Long Distance', meta: 'Last Sat · 2h 10m · 32 km', metric: '4:05/km', strain: '+9.2' },
    ],
    weekPlan: [
      { day: 'M', label: 'SKATE', val: '14', status: 'done' },
      { day: 'T', label: 'REST', val: '—', status: 'done' },
      { day: 'W', label: 'INT', val: '12', status: 'done' },
      { day: 'T', label: 'TECH', val: '12', status: 'current' },
      { day: 'F', label: 'REST', val: '—', status: 'upcoming' },
      { day: 'S', label: 'LONG', val: '30', status: 'upcoming' },
      { day: 'S', label: 'EASY', val: '8', status: 'upcoming' },
    ],
    weeklyProgress: 45,
    weeklyActual: '38',
  },
  yoga: {
    title: 'YOGA',
    icon: '🧘',
    unit: 'min',
    goalLabel: 'YOUR GOAL',
    goalValue: '5 sessions/week · Build flexibility',
    weeklyTarget: '200',
    weeklyUnit: 'min',
    accent: '#A78BFA',
    aiTitle: 'Active Recovery Flow',
    aiDesc: '30 min · Gentle · Hip openers & hamstrings',
    aiTip: '💡 HRV is elevated from training. A gentle flow will help parasympathetic recovery.',
    recentLabel: 'RECENT SESSIONS',
    stats: [
      { label: 'STREAK', value: '12d', color: '#A78BFA' },
      { label: 'THIS WEEK', value: '3/5', color: '#22C55E' },
      { label: 'AVG HR', value: '68', color: '#E5383B' },
    ],
    recent: [
      { name: 'Power Flow', meta: 'Wed · 45m', metric: 'Avg HR 82', strain: '+2.4' },
      { name: 'Morning Stretch', meta: 'Tue · 20m', metric: 'Avg HR 62', strain: '+1.0' },
      { name: 'Yin Session', meta: 'Mon · 60m', metric: 'Avg HR 58', strain: '+1.2' },
    ],
    weekPlan: [
      { day: 'M', label: 'YIN', val: '60', status: 'done' },
      { day: 'T', label: 'AM', val: '20', status: 'done' },
      { day: 'W', label: 'FLOW', val: '45', status: 'done' },
      { day: 'T', label: 'RECV', val: '30', status: 'current' },
      { day: 'F', label: 'FLOW', val: '45', status: 'upcoming' },
      { day: 'S', label: 'REST', val: '—', status: 'upcoming' },
      { day: 'S', label: 'REST', val: '—', status: 'upcoming' },
    ],
    weeklyProgress: 62,
    weeklyActual: '125',
  },
}

const FALLBACK: SportConfig = {
  title: 'ENDURANCE',
  icon: '🏋️',
  unit: 'min',
  goalLabel: 'YOUR GOAL',
  goalValue: 'Stay active · Build consistency',
  weeklyTarget: '300',
  weeklyUnit: 'min',
  accent: '#FFFFFF',
  aiTitle: 'Active Session',
  aiDesc: '30 min · Moderate intensity',
  aiTip: '💡 Keep moving. Consistency beats intensity for long-term health.',
  recentLabel: 'RECENT SESSIONS',
  stats: [
    { label: 'STREAK', value: '8d', color: '#22C55E' },
    { label: 'THIS WEEK', value: '4', color: '#FFFFFF' },
    { label: 'AVG STRAIN', value: '5.2', color: '#E5383B' },
  ],
  recent: [
    { name: 'Morning Session', meta: 'Wed · 35m', metric: 'Moderate', strain: '+4.0' },
    { name: 'Afternoon Walk', meta: 'Tue · 45m', metric: 'Light', strain: '+2.1' },
  ],
  weekPlan: [
    { day: 'M', label: 'ACT', val: '45', status: 'done' },
    { day: 'T', label: 'ACT', val: '40', status: 'done' },
    { day: 'W', label: 'ACT', val: '35', status: 'done' },
    { day: 'T', label: 'ACT', val: '30', status: 'current' },
    { day: 'F', label: 'REST', val: '—', status: 'upcoming' },
    { day: 'S', label: 'LONG', val: '60', status: 'upcoming' },
    { day: 'S', label: 'REST', val: '—', status: 'upcoming' },
  ],
  weeklyProgress: 50,
  weeklyActual: '150',
}

export default function EnduranceDashboardScreen() {
  const navigate = useNavigate()
  const { sport } = useParams<{ sport: string }>()
  const [cfg] = useState<SportConfig>(() => SPORTS[sport || ''] || FALLBACK)
  const recovery = useAppSelector(s => s.recovery.recovery)
  const RECOVERY = recovery.overall
  const recColor = RECOVERY >= 70 ? '#22C55E' : RECOVERY >= 35 ? '#F59E0B' : '#E5383B'
  const aiSugg = useAISuggestion({
    screen: 'endurance-dashboard',
    context: `Sport: ${cfg.title}, Recovery: ${recovery.overall}%, Recent sessions: ${cfg.recent.map(r => r.name).join(', ')}`,
    fallback: `${cfg.aiDesc}\n${cfg.aiTip}`,
  })

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      <style>{`
        @keyframes pageSlideInRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes heroGlow {
          0%, 100% { box-shadow: 0 0 8px rgba(229,56,59,0.15), 0 0 20px rgba(229,56,59,0.05); border-color: rgba(229,56,59,0.35); }
          50% { box-shadow: 0 0 16px rgba(229,56,59,0.3), 0 0 40px rgba(229,56,59,0.1); border-color: rgba(229,56,59,0.55); }
        }
      `}</style>

      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000' }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>{cfg.title}</span>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333', marginBottom: 14 }}>{cfg.icon} Dashboard</div>

        {/* Goal Card */}
        <div style={{ ...C, marginBottom: 12, borderColor: `${cfg.accent}33` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: cfg.accent, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>{cfg.goalLabel}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#FFFFFF' }}>{cfg.goalValue}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: recColor }}>{RECOVERY}%</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5 }}>RECOVERY</div>
            </div>
          </div>
        </div>

        {/* Weekly Plan */}
        <div style={{ display: 'flex', gap: 3, marginBottom: 16 }}>
          {cfg.weekPlan.map((d, i) => {
            const isDone = d.status === 'done'
            const isCurrent = d.status === 'current'
            return (
              <div key={i} style={{
                flex: 1, padding: '6px 0', borderRadius: 10, textAlign: 'center',
                background: isDone ? 'rgba(34,197,94,0.06)' : isCurrent ? `${cfg.accent}14` : '#0C0C0C',
                border: isDone ? '1px solid rgba(34,197,94,0.2)' : isCurrent ? `1px solid ${cfg.accent}55` : '1px solid #1A1A1A',
                animation: isCurrent ? 'heroGlow 2.5s ease-in-out infinite' : 'none',
              }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, color: isDone ? '#22C55E' : isCurrent ? cfg.accent : '#333' }}>{d.day}</div>
                <div style={{ fontSize: 10, fontWeight: 600, color: isDone ? '#22C55E' : isCurrent ? cfg.accent : '#333', letterSpacing: 0.3 }}>{d.label}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isDone ? '#22C55E' : isCurrent ? cfg.accent : '#222', marginTop: 1 }}>{d.val}</div>
              </div>
            )
          })}
        </div>

        {/* Weekly Progress */}
        <div style={{ ...C, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1 }}>WEEKLY PROGRESS</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: cfg.weeklyProgress >= 40 ? '#22C55E' : '#F59E0B' }}>
              {cfg.weeklyProgress >= 40 ? 'On track' : 'Behind'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, color: '#FFFFFF' }}>{cfg.weeklyActual}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444' }}>/ {cfg.weeklyTarget} {cfg.weeklyUnit}</span>
          </div>
          <div style={{ height: 6, background: '#1A1A1A', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${cfg.weeklyProgress}%`, background: cfg.accent, borderRadius: 4 }} />
          </div>
        </div>

        {/* Key Stats */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {cfg.stats.map(s => (
            <div key={s.label} style={{ ...C, flex: 1, textAlign: 'center', padding: 12 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 0.5, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* AI Suggestion */}
        <div style={{
          background: `linear-gradient(135deg, ${cfg.accent}0F 0%, #0C0C0C 100%)`,
          border: `1px solid ${cfg.accent}55`, borderRadius: 14, padding: 16, marginBottom: 16,
          animation: 'heroGlow 2.5s ease-in-out infinite',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: cfg.accent, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>AI SUGGESTION</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#FFFFFF', marginBottom: 4 }}>{cfg.aiTitle}</div>
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 12, color: '#888', lineHeight: 1.5, whiteSpace: 'pre-line', opacity: aiSugg.loading ? 0.5 : 1, transition: 'opacity 0.3s' }}>{aiSugg.text}</div>
          <button type="button" onClick={() => navigate('/workout/active')} style={{
            width: '100%', padding: '10px 0', borderRadius: 10, border: 'none',
            background: '#E5383B', color: '#FFFFFF', fontFamily: 'var(--font-mono)',
            fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer',
          }}>START SESSION</button>
        </div>

        {/* Preferences */}
        <div style={{ ...C, marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33" />
            </svg>
            <span style={{ fontSize: 13, color: '#888' }}>Preferences</span>
          </div>
          <span style={{ color: '#333', fontSize: 16 }}>›</span>
        </div>

        {/* Recent */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444', letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase' }}>{cfg.recentLabel}</div>
        {cfg.recent.map((s, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i < cfg.recent.length - 1 ? '1px solid #111' : 'none' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#888' }}>{s.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333' }}>{s.meta}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: cfg.accent }}>{s.metric}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B' }}>{s.strain}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const C: React.CSSProperties = { background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16 }
const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4 }

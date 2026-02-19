import { useMemo, useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardPreviewCard from '../components/DashboardPreviewCard'
import TodayTimeline from '../components/TodayTimeline'
import MorningCheckInCard from '../components/MorningCheckInCard'
import MissionCard from '../components/MissionCard'
import { useAppSelector } from '../store'
import { chatCompletion, isAIAvailable } from '../services/ai'
import { LoadingSkeleton, useIsHydrated } from '../components/LoadingSkeleton'

type TOD = 'morning' | 'afternoon' | 'evening' | 'night'

function getTimeOfDay(): TOD {
  const h = new Date().getHours()
  if (h >= 5 && h < 11) return 'morning'
  if (h >= 11 && h < 17) return 'afternoon'
  if (h >= 17 && h < 21) return 'evening'
  return 'night'
}

const greetings: Record<TOD, string> = {
  morning: 'Good morning',
  afternoon: 'Good afternoon',
  evening: 'Good evening',
  night: 'Wind down',
}

export default function HomeScreen() {
  const hydrated = useIsHydrated()
  const name = useAppSelector(s => s.ui.userProfile.displayName)
  const pd = useAppSelector(s => s.recovery.perfectDay)
  const bodyScore = useAppSelector(s => s.recovery.bodyScore)
  const tod = useMemo(() => getTimeOfDay(), [])
  const navigate = useNavigate()

  /* Dynamic status text */
  const scoreMessage = bodyScore >= 95
    ? `All targets hit. ${pd.streak || 0}-day streak.`
    : bodyScore >= 80
      ? "You're recharged. Let's go."
      : bodyScore >= 50
        ? 'Moderate day — pace yourself.'
        : 'Take it easy today.'

  /* Perfect day glow — only when all 3 are ≥90% */
  const isPerfectDay = pd.nutrition.percentage >= 90 && pd.recovery.percentage >= 90 && pd.strain.percentage >= 90

  const boxes: BreakdownBox[] = [
    { label: 'NUTRITION', pct: pd.nutrition.percentage, color: '#22C55E', onClick: () => navigate('/fuel') },
    { label: 'SLEEP', pct: pd.recovery.percentage, color: '#8B5CF6', onClick: () => navigate('/sleep') },
    { label: 'STRAIN', pct: pd.strain.percentage, color: '#E5383B', onClick: () => navigate('/strain') },
  ]

  /* Subtle time-of-day gradient overlay */
  const todGradient: Record<TOD, string> = {
    morning: 'radial-gradient(ellipse at 50% 0%, rgba(229,56,59,0.03) 0%, transparent 60%)',
    afternoon: 'none',
    evening: 'radial-gradient(ellipse at 50% 0%, rgba(37,99,235,0.03) 0%, transparent 60%)',
    night: 'radial-gradient(ellipse at 50% 0%, rgba(37,99,235,0.05) 0%, transparent 60%)',
  }

  if (!hydrated) return <LoadingSkeleton />

  return (
    <div style={{ position: 'relative', animation: 'pageFadeIn 0.4s ease-out' }}>
      {/* Time-of-day ambient gradient */}
      <div style={{
        position: 'absolute', top: -60, left: -20, right: -20, height: 300,
        background: todGradient[tod],
        pointerEvents: 'none', zIndex: 0,
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Greeting */}
        <div style={{ fontSize: 13, color: '#444444', marginBottom: 2, letterSpacing: 0.3 }}>
          {greetings[tod]}
        </div>
        <div style={{ fontSize: 22, fontWeight: 600, color: '#FFFFFF', marginBottom: 28, letterSpacing: -0.3 }}>
          {name}
        </div>

        {/* Body Score */}
        <BodyScoreSection bodyScore={bodyScore} scoreMessage={scoreMessage} isPerfectDay={isPerfectDay} boxes={boxes} tod={tod} />

        {/* Getting Started card for new users */}
        {bodyScore === 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.02)', borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.04)', padding: 20, marginBottom: 16,
          }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#FFF', marginBottom: 12 }}>Get Started</div>
            {[
              { label: 'Complete your check-in', route: '', done: false },
              { label: 'Log your first workout', route: '/train', done: false },
              { label: 'Scan your first meal', route: '/fuel/scan', done: false },
            ].map((step, i) => (
              <div key={i} onClick={() => step.route && navigate(step.route)} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0',
                borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.03)' : 'none',
                cursor: step.route ? 'pointer' : 'default',
              }}>
                <div style={{
                  width: 20, height: 20, borderRadius: '50%',
                  border: '1.5px solid rgba(255,255,255,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, color: 'rgba(255,255,255,0.3)',
                }}>{i + 1}</div>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>{step.label}</span>
                {step.route && <span style={{ marginLeft: 'auto', fontSize: 12, color: 'rgba(255,255,255,0.15)' }}>→</span>}
              </div>
            ))}
          </div>
        )}

        {/* Morning Check-In (conditional) */}
        {tod === 'morning' && <MorningCheckInCard />}

        {/* Mission */}
        <MissionCard />

        {/* Dashboard preview */}
        <DashboardPreviewCard />

        {/* Daily planner */}
        <TodayTimeline />
      </div>
    </div>
  )
}

/* ═══ Body Score ═══ */
interface BreakdownBox {
  label: string
  pct: number
  color: string
  onClick: () => void
}

function BodyScoreSection({
  bodyScore,
  scoreMessage,
  isPerfectDay,
  boxes,
  tod,
}: {
  bodyScore: number
  scoreMessage: string
  isPerfectDay: boolean
  boxes: BreakdownBox[]
  tod: TOD
}) {
  /* Animated count-up / count-down */
  const [displayed, setDisplayed] = useState(bodyScore)
  const [blipOpen, setBlipOpen] = useState(false)

  const sleep = useAppSelector(s => s.recovery.lastSleep)
  const recovery = useAppSelector(s => s.recovery.recovery)
  const nDay = useAppSelector(s => s.nutrition.today)

  const deepPct = sleep.stages?.length
    ? Math.round((sleep.stages.filter(s => s.stage === 'deep').reduce((a, s) => a + s.duration, 0) / sleep.totalDuration) * 100)
    : 0
  const remPct = sleep.stages?.length
    ? Math.round((sleep.stages.filter(s => s.stage === 'rem').reduce((a, s) => a + s.duration, 0) / sleep.totalDuration) * 100)
    : 0

  /* Static fallback blip (used when AI is unavailable or loading) */
  const fallbackBlip = useMemo(() => {
    if (tod === 'morning') {
      const sleepH = (sleep.totalDuration / 60).toFixed(1)
      const sleepQuality = sleep.sleepScore >= 80 ? 'solid' : sleep.sleepScore >= 60 ? 'decent' : 'rough'
      return {
        detail: `${sleepH}h of ${sleepQuality} sleep · ${recovery.overall}% recovered. Deep ${deepPct}%, REM ${remPct}%. HRV averaged ${sleep.hrvAvg}ms — ${sleep.hrvAvg > 40 ? 'trending well' : 'a bit low'}. ${recovery.status === 'green' ? 'Green recovery — go hard today.' : recovery.status === 'yellow' ? 'Yellow recovery — moderate intensity.' : 'Red recovery — consider active rest.'}`,
        accent: '#2563EB',
      }
    }
    if (tod === 'afternoon') {
      const calPct = Math.round((nDay.caloriesEaten / nDay.caloriesTarget) * 100)
      const proteinPct = Math.round((nDay.protein.current / nDay.protein.target) * 100)
      return {
        detail: `${calPct}% calories in · ${proteinPct}% protein hit. ${nDay.caloriesEaten} of ${nDay.caloriesTarget} cal consumed. Protein at ${nDay.protein.current}g/${nDay.protein.target}g. ${proteinPct < 50 ? 'Behind on protein — prioritize it this afternoon.' : 'On track. Keep it up.'}`,
        accent: '#22C55E',
      }
    }
    if (tod === 'evening') {
      const strain = recovery.previousDayStrain || 0
      return {
        detail: `Strain at ${strain.toFixed(1)} · ${recovery.overall}% recovery. You've pushed ${strain.toFixed(1)} strain today. ${strain > 14 ? 'High strain day — wind down early.' : 'Moderate day — room for an evening session.'} Recovery tracking at ${recovery.overall}%.`,
        accent: '#E5383B',
      }
    }
    return {
      detail: `Sleep debt at 1.8h. Your recovery will thank you for an early bedtime. Aim for 10:30pm or earlier. Screen time off in 30 minutes.`,
      accent: '#2563EB',
    }
  }, [tod, sleep, recovery, nDay, deepPct, remPct])

  /* AI-powered blip (overrides fallback when available) */
  const [aiBlipText, setAiBlipText] = useState<string | null>(null)
  const aiCalledRef = useRef(false)

  useEffect(() => {
    if (!isAIAvailable() || aiCalledRef.current) return
    aiCalledRef.current = true

    const sleepH = (sleep.totalDuration / 60).toFixed(1)
    const calPct = nDay.caloriesTarget > 0 ? Math.round((nDay.caloriesEaten / nDay.caloriesTarget) * 100) : 0
    const proteinPct = nDay.protein.target > 0 ? Math.round((nDay.protein.current / nDay.protein.target) * 100) : 0
    const strain = recovery.previousDayStrain || 0

    const userCtx = [
      `Time of day: ${tod}`,
      `Body Score: ${bodyScore}/100`,
      `Sleep: ${sleepH}h, score ${sleep.sleepScore}/100, deep ${deepPct}%, REM ${remPct}%, HRV avg ${sleep.hrvAvg}ms`,
      `Recovery: ${recovery.overall}%, status ${recovery.status}`,
      `Nutrition: ${calPct}% calories, ${proteinPct}% protein (${nDay.protein.current}g/${nDay.protein.target}g)`,
      `Strain today: ${strain.toFixed(1)}`,
    ].join('\n')

    chatCompletion(
      'You are a concise elite fitness coach inside a health app. Give a personalized 2-3 sentence status update based on the user\'s data. Be direct, specific, and actionable. No fluff. Use short punchy sentences. Reference specific numbers.',
      userCtx,
      { maxTokens: 150, temperature: 0.7 },
    ).then(text => { if (text) setAiBlipText(text) })
  }, [tod, bodyScore, sleep, recovery, nDay, deepPct, remPct])

  const blipDetail = useMemo(() => ({
    detail: aiBlipText || fallbackBlip.detail,
    accent: fallbackBlip.accent,
  }), [aiBlipText, fallbackBlip])

  useEffect(() => {
    if (displayed === bodyScore) return
    const step = bodyScore > displayed ? 1 : -1
    let current = displayed
    let raf: number
    const tick = () => {
      current += step
      if ((step > 0 && current >= bodyScore) || (step < 0 && current <= bodyScore)) {
        setDisplayed(bodyScore)
        return
      }
      setDisplayed(current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodyScore])

  return (
    <div style={{ marginBottom: 28 }}>
      {/* Giant number */}
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 140,
          fontWeight: 700,
          color: '#FFFFFF',
          lineHeight: 1,
          letterSpacing: -10,
          animation: isPerfectDay ? 'scoreGlow 3s ease-in-out infinite' : undefined,
          transition: 'text-shadow 0.5s ease',
          textShadow: isPerfectDay
            ? '0 0 80px rgba(255,255,255,0.15), 0 0 120px rgba(255,255,255,0.05)'
            : '0 0 60px rgba(255,255,255,0.04)',
        }}>
          {displayed}
        </div>

        {/* Status + AI insight — tap to expand */}
        <div
          onClick={() => setBlipOpen(!blipOpen)}
          style={{ cursor: 'pointer', marginTop: 8, maxWidth: 320, marginLeft: 'auto', marginRight: 'auto' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <span style={{
              width: 5, height: 5, borderRadius: '50%', background: blipDetail.accent,
              opacity: 0.8, flexShrink: 0,
              transition: 'box-shadow 0.3s',
              boxShadow: blipOpen ? `0 0 8px ${blipDetail.accent}66` : 'none',
            }} />
            <span style={{ fontSize: 13, color: blipOpen ? '#AAAAAA' : '#888888', transition: 'color 0.3s' }}>
              {scoreMessage}
            </span>
            <span style={{
              fontSize: 10, color: '#333333', flexShrink: 0,
              transition: 'transform 0.3s ease, opacity 0.3s',
              transform: blipOpen ? 'rotate(90deg)' : 'rotate(0deg)',
              opacity: blipOpen ? 0.6 : 1,
            }}>›</span>
          </div>
          <div style={{
            overflow: 'hidden',
            maxHeight: blipOpen ? 200 : 0,
            opacity: blipOpen ? 1 : 0,
            transition: 'max-height 0.35s ease, opacity 0.3s ease, margin 0.3s ease',
            marginTop: blipOpen ? 12 : 0,
          }}>
            <div style={{
              fontSize: 12, color: '#666666', lineHeight: 1.7, textAlign: 'center',
              paddingLeft: 10, paddingRight: 10,
            }}>
              {blipDetail.detail}
            </div>
          </div>
        </div>
      </div>

      {/* 3 breakdown bars */}
      <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
        {boxes.map(box => (
          <button
            key={box.label}
            type="button"
            onClick={box.onClick}
            style={{
              flex: 1, minWidth: 0, padding: 16,
              background: '#0C0C0C',
              border: '1px solid #1A1A1A',
              borderRadius: 14,
              cursor: 'pointer',
              transition: 'border-color 0.2s',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
              position: 'relative', overflow: 'hidden',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#333333' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#1A1A1A' }}
          >
            {/* Progress bar at top */}
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0, height: 3,
              background: '#111111',
            }}>
              <div style={{
                height: '100%',
                width: `${Math.min(100, box.pct)}%`,
                background: box.color,
                borderRadius: '0 2px 2px 0',
                transition: 'width 0.5s ease',
              }} />
            </div>
            <div style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 26,
              fontWeight: 700,
              color: '#FFFFFF',
              lineHeight: 1,
            }}>
              {box.pct}%
            </div>
            <div style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              color: '#444444',
              letterSpacing: 1.5,
            }}>
              {box.label}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}


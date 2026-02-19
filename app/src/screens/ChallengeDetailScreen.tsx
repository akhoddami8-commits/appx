import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAuth } from '../contexts/AuthContext'

export default function ChallengeDetailScreen() {
  const { challengeId } = useParams<{ groupId: string; challengeId: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const uid = user?.id ?? ''
  const challenge = useAppSelector(s => s.community.challenges.find(c => c.id === challengeId))

  if (!challenge) return <div style={{ padding: 40, color: '#555', textAlign: 'center' }}>Challenge not found</div>

  const sorted = [...challenge.participants].sort((a, b) => b.currentValue - a.currentValue)
  const leader = sorted[0]
  const you = sorted.find(p => p.userId === uid)
  const yourPct = leader ? Math.round(((you?.currentValue ?? 0) / (leader.currentValue || 1)) * 100) : 0
  const daysLeft = Math.max(0, Math.ceil((new Date(challenge.endDate).getTime() - Date.now()) / 86400000))

  return (
    <div style={{ minHeight: '100vh', background: '#000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Nav */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 20px' }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>←</span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 18, color: 'rgba(255,255,255,0.3)', cursor: 'pointer' }}>⋯</span>
      </div>

      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '16px 20px 20px' }}>
        <div style={{ fontSize: 40, marginBottom: 10 }}>{challenge.iconEmoji}</div>
        <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.3, color: '#FFF' }}>{challenge.name}</div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', marginTop: 4, lineHeight: 1.4 }}>{challenge.description}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'rgba(255,255,255,0.2)', marginTop: 8 }}>
          {challenge.startDate} → {challenge.endDate} · {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
        </div>
      </div>

      {/* Your Progress */}
      <div style={{
        margin: '0 20px 16px', padding: 16,
        background: 'rgba(255,255,255,0.02)', borderRadius: 16,
        border: '1px solid rgba(255,255,255,0.04)',
      }}>
        <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.2)', marginBottom: 10 }}>
          YOUR PROGRESS
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 36, fontWeight: 700, color: '#FFF' }}>{you?.currentValue ?? 0}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'rgba(255,255,255,0.2)', marginBottom: 4 }}>
            / ~{leader ? Math.round(leader.currentValue * 1.1) : 200} to win
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.04)' }}>
          <div style={{ height: '100%', borderRadius: 3, width: `${yourPct}%`, background: 'rgba(255,255,255,0.25)', transition: 'width 0.3s' }} />
        </div>
      </div>

      {/* Standings */}
      <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.4)', padding: '16px 20px 8px' }}>Standings</div>
      {sorted.map((p, i) => {
        const isYou = p.userId === uid
        const gap = leader && !isYou ? leader.currentValue - p.currentValue : 0
        const rankColors = ['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0.45)', 'rgba(255,255,255,0.3)']
        return (
          <div key={p.userId} style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: isYou ? '10px 12px' : '10px 20px',
            margin: isYou ? '0 8px' : 0,
            background: isYou ? 'rgba(255,255,255,0.015)' : 'transparent',
            borderRadius: isYou ? 12 : 0,
            borderBottom: !isYou ? '1px solid rgba(255,255,255,0.02)' : 'none',
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, width: 24, textAlign: 'center', color: rankColors[Math.min(i, 3)] }}>
              {i + 1}
            </div>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'rgba(255,255,255,0.04)',
              border: isYou ? '1.5px solid rgba(255,255,255,0.15)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: isYou ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.4)',
            }}>{p.displayName[0]}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: 'rgba(255,255,255,0.8)' }}>{p.displayName}</span>
                {isYou && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>You</span>}
              </div>
              <div style={{
                display: 'inline-block', marginTop: 3,
                fontFamily: 'var(--font-mono)', fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.5,
                color: 'rgba(255,255,255,0.25)',
                background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)',
                borderRadius: 3, padding: '2px 5px',
              }}>{p.wearableDevice.split(' ')[0]}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: '#FFF' }}>{p.currentValue}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>
                Avg {p.dailyAverage}/day{isYou && gap > 0 ? ` · −${gap} behind` : ''}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

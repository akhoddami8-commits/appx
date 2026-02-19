import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAuth } from '../contexts/AuthContext'
import { LoadingSkeleton, useIsHydrated } from '../components/LoadingSkeleton'

export default function CommunityHomeScreen() {
  const hydrated = useIsHydrated()
  const navigate = useNavigate()
  const { user } = useAuth()
  const uid = user?.id ?? ''
  const groups = useAppSelector(s => s.community.groups)
  const challenges = useAppSelector(s => s.community.challenges)
  const feed = useAppSelector(s => s.community.activityFeed)
  const bodyScore = useAppSelector(s => s.recovery.bodyScore)

  const displayName = useAppSelector(s => s.ui.userProfile?.displayName ?? 'You')
  const you = groups[0]?.members.find(m => m.id === uid)
  const yourDayScore = you?.dayScore ?? bodyScore

  if (!hydrated) return <LoadingSkeleton />

  if (groups.length === 0) {
    return (
      <div style={{ paddingBottom: 24, animation: 'pageFadeIn 0.35s ease-out' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.5, color: '#FFF', margin: '0 0 24px' }}>Community</h1>
        <div style={{
          background: 'rgba(255,255,255,0.02)', borderRadius: 16,
          border: '1px solid rgba(255,255,255,0.04)', padding: 32, textAlign: 'center',
        }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>👥</div>
          <div style={{ fontSize: 17, fontWeight: 600, color: '#FFF', marginBottom: 8 }}>Create or Join a Crew</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', lineHeight: 1.5, marginBottom: 20, maxWidth: 280, margin: '0 auto 20px' }}>
            Compete with friends across any wearable. Create a group or join one with an invite code.
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button type="button" onClick={() => navigate('/crew/new/group')} style={{
              padding: '12px 24px', borderRadius: 14, border: 'none', cursor: 'pointer',
              background: '#FFF', color: '#000', fontSize: 14, fontWeight: 600,
            }}>Create Group</button>
            <button type="button" onClick={() => navigate('/crew/new')} style={{
              padding: '12px 24px', borderRadius: 14, border: 'none', cursor: 'pointer',
              background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: 600,
            }}>Join with Code</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ paddingBottom: 24, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.5, color: '#FFF', margin: 0 }}>Community</h1>
        <div onClick={() => navigate('/crew/new')} style={{
          width: 32, height: 32, borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, color: 'rgba(255,255,255,0.6)',
        }}>+</div>
      </div>

      {/* Your Rank Card */}
      <div style={{
        background: 'rgba(255,255,255,0.02)', borderRadius: 16,
        border: '1px solid rgba(255,255,255,0.04)', padding: 16, marginBottom: 16,
        display: 'flex', alignItems: 'center', gap: 14,
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))',
          border: '1.5px solid rgba(255,255,255,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20, fontWeight: 700, color: 'rgba(255,255,255,0.7)',
        }}>{(displayName || 'U')[0].toUpperCase()}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>{displayName || 'You'}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>
            {you?.wearableDevice ?? 'Whoop 4.0'} · {groups.length} group{groups.length !== 1 ? 's' : ''}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: '#FFF' }}>{yourDayScore}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: 0.5, textTransform: 'uppercase' }}>Day Score</div>
        </div>
      </div>

      {/* Your Groups */}
      <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: 0.5, textTransform: 'uppercase', padding: '16px 0 10px' }}>
        Your Groups
      </div>
      {groups.map(g => {
        const yourRank = [...g.members].sort((a, b) => b.dayScore - a.dayScore).findIndex(m => m.id === uid) + 1
        return (
          <div key={g.id} onClick={() => navigate(`/crew/${g.id}`)} style={{
            background: 'rgba(255,255,255,0.02)', borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.03)', padding: '14px 16px', marginBottom: 8,
            display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer',
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'rgba(255,255,255,0.03)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
            }}>{g.iconEmoji}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{g.name}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>
                {g.members.length} members · Mixed wearables
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.6)' }}>
                {yourRank}{yourRank === 1 ? 'st' : yourRank === 2 ? 'nd' : yourRank === 3 ? 'rd' : 'th'}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(255,255,255,0.15)', textTransform: 'uppercase' }}>Today</div>
            </div>
          </div>
        )
      })}

      {/* Active Challenges */}
      <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: 0.5, textTransform: 'uppercase', padding: '16px 0 10px' }}>
        Active Challenges
      </div>
      {challenges.map(ch => {
        const sorted = [...ch.participants].sort((a, b) => b.currentValue - a.currentValue)
        const leader = sorted[0]
        const yourEntry = sorted.find(p => p.userId === uid)
        const pct = leader ? Math.round(((yourEntry?.currentValue ?? 0) / leader.currentValue) * 100) : 0
        return (
          <div key={ch.id} onClick={() => navigate(`/crew/${ch.groupId}/challenges/${ch.id}`)} style={{
            background: 'rgba(255,255,255,0.02)', borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.03)', padding: '14px 16px', marginBottom: 8, cursor: 'pointer',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 18 }}>{ch.iconEmoji}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{ch.name}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>
                  {ch.groupName} · Ends {new Date(ch.endDate).toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>
                {Math.ceil((new Date(ch.endDate).getTime() - Date.now()) / 86400000)}d left
              </div>
            </div>

            {/* Progress bar */}
            <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.04)', marginBottom: 8 }}>
              <div style={{ height: '100%', borderRadius: 2, width: `${pct}%`, background: 'rgba(255,255,255,0.2)', transition: 'width 0.3s' }} />
            </div>

            {/* Mini standings */}
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
              {sorted.slice(0, 5).map((p, i) => {
                const isYou = p.userId === uid
                return (
                  <div key={p.userId} style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(255,255,255,0.3)', width: 14 }}>{i + 1}</span>
                    <div style={{
                      width: 20, height: 20, borderRadius: '50%',
                      background: 'rgba(255,255,255,0.04)',
                      border: isYou ? '1px solid rgba(255,255,255,0.15)' : 'none',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 8, fontWeight: 600, color: isYou ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.3)',
                    }}>{p.displayName[0]}</div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isYou ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.3)' }}>
                      {p.currentValue}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {/* Activity */}
      <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: 0.5, textTransform: 'uppercase', padding: '16px 0 10px' }}>
        Activity
      </div>
      {feed.map(item => (
        <div key={item.id} style={{
          display: 'flex', alignItems: 'flex-start', gap: 10,
          padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.02)',
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
            background: 'rgba(255,255,255,0.04)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.3)',
          }}>{item.userName[0]}</div>
          <div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
              <strong style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{item.userName}</strong>{' '}
              {item.actionText}
            </div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)', marginTop: 2 }}>
              {item.createdAt} · {item.wearableDevice}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

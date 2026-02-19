import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { sendMessage, hydrateCommunity } from '../store/slices/communitySlice'
import { useAuth } from '../contexts/AuthContext'
import { sendGroupMessage, loadCommunityData } from '../services/sync'
import { isSupabaseAvailable } from '../services/supabase'

type GTab = 'leaderboard' | 'challenges' | 'activity' | 'chat'

export default function GroupDetailScreen() {
  const { groupId } = useParams<{ groupId: string }>()
  const navigate = useNavigate()
  const group = useAppSelector(s => s.community.groups.find(g => g.id === groupId))
  const challenges = useAppSelector(s => s.community.challenges.filter(c => c.groupId === groupId))
  const feed = useAppSelector(s => s.community.activityFeed.filter(a => a.groupId === groupId))
  const messages = useAppSelector(s => s.community.messages.filter(m => m.groupId === groupId))
  const dispatch = useAppDispatch()
  const { user } = useAuth()
  const uid = user?.id ?? ''
  const displayName = useAppSelector(s => s.ui.userProfile?.displayName ?? 'You')
  const [tab, setTab] = useState<GTab>('leaderboard')
  const [chatText, setChatText] = useState('')
  const chatFeedRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (tab === 'chat') chatFeedRef.current?.scrollTo(0, chatFeedRef.current.scrollHeight)
  }, [tab, messages.length])

  const handleSendMessage = useCallback(async (text: string) => {
    if (!text.trim() || !groupId) return
    dispatch(sendMessage({ groupId, text: text.trim(), userId: uid, userName: displayName }))
    if (isSupabaseAvailable() && uid) {
      sendGroupMessage(uid, groupId, text.trim(), displayName)
    }
  }, [dispatch, groupId, uid, displayName])

  // Poll for new messages every 15s when on chat tab
  useEffect(() => {
    if (tab !== 'chat' || !uid || !isSupabaseAvailable()) return
    const interval = setInterval(async () => {
      const cd = await loadCommunityData(uid)
      if (cd) {
        const groups = cd.groups.map((g: any) => ({
          id: g.id, name: g.name, iconEmoji: g.icon_emoji, inviteCode: g.invite_code,
          createdAt: g.created_at,
          members: g.members.map((m: any) => ({
            id: m.user_id, displayName: m.display_name, wearableDevice: m.wearable_device,
            isYou: m.user_id === uid, isActive: true,
            dayScore: 0, bodyScore: 0, convRate: 0, protein: 0, streak: 0, sevenDayAvg: 0,
            sleep: { score: 0, duration: '—', cycles: 0 },
            hrv: { value: 0, avg: 0, trend: '—' }, rhr: { value: 0, avg: 0, trend: '—' },
            strain: { value: 0, target: 15 }, vo2max: { value: 0, label: '—', percentile: '—' },
            calories: { total: 0, active: 0, bmr: 0 }, lastWorkout: null,
            nutrition: { calories: 0, protein: 0, carbs: 0, fat: 0, mealsLogged: 0, dayScore: 0 },
          })),
        }))
        const msgs = cd.messages.map((m: any) => {
          const g2 = cd.groups.find((gr: any) => gr.id === m.group_id)
          const member = g2?.members.find((mb: any) => mb.user_id === m.user_id)
          return {
            id: m.id, groupId: m.group_id, userId: m.user_id,
            userName: member?.display_name ?? '', text: m.text,
            type: m.type as 'message' | 'system', createdAt: m.created_at,
          }
        })
        dispatch(hydrateCommunity({ groups, messages: msgs }))
      }
    }, 15000)
    return () => clearInterval(interval)
  }, [tab, uid, dispatch])

  if (!group) return <div style={{ padding: 40, color: '#555', textAlign: 'center' }}>Group not found</div>

  const sorted = [...group.members].sort((a, b) => b.dayScore - a.dayScore)
  const activeCount = group.members.filter(m => m.isActive).length
  const avgScore = Math.round(sorted.filter(m => m.isActive).reduce((s, m) => s + m.dayScore, 0) / (activeCount || 1))
  const avgRate = Math.round(sorted.filter(m => m.isActive).reduce((s, m) => s + m.convRate, 0) / (activeCount || 1))

  return (
    <div style={{ minHeight: '100vh', background: '#000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Nav */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 20px' }}>
        <span onClick={() => navigate('/crew')} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>←</span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 18, color: 'rgba(255,255,255,0.3)', cursor: 'pointer' }}>⋯</span>
      </div>

      {/* Header */}
      <div style={{ textAlign: 'center', padding: '8px 20px 16px' }}>
        <div style={{
          width: 60, height: 60, borderRadius: 16, margin: '0 auto 10px',
          background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
        }}>{group.iconEmoji}</div>
        <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.3, color: '#FFF' }}>{group.name}</div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.25)', marginTop: 4 }}>
          {group.members.length} members · Created {group.createdAt}
        </div>
      </div>

      {/* Stat pills */}
      <div style={{ display: 'flex', gap: 4, padding: '0 20px 16px' }}>
        {[
          { label: 'Avg Score', value: avgScore },
          { label: 'Avg Rate', value: `${avgRate}%` },
          { label: 'Active', value: `${activeCount}/${group.members.length}` },
        ].map(s => (
          <div key={s.label} style={{
            flex: 1, textAlign: 'center', padding: '10px 4px',
            background: 'rgba(255,255,255,0.02)', borderRadius: 10,
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: '#FFF' }}>{s.value}</div>
            <div style={{ fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(255,255,255,0.2)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', padding: '0 20px', borderBottom: '1px solid rgba(255,255,255,0.04)', marginBottom: 16 }}>
        {(['leaderboard', 'challenges', 'activity', 'chat'] as const).map(t => (
          <div key={t} onClick={() => setTab(t)} style={{
            flex: 1, textAlign: 'center', padding: '10px 0', cursor: 'pointer',
            fontSize: 13, fontWeight: 500,
            color: tab === t ? '#FFF' : 'rgba(255,255,255,0.25)',
            borderBottom: tab === t ? '2px solid #FFF' : '2px solid transparent',
            transition: 'all 0.15s', textTransform: 'capitalize',
          }}>{t}</div>
        ))}
      </div>

      {/* Leaderboard */}
      {tab === 'leaderboard' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 20px 8px' }}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>Today's rankings</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.15)' }}>By Day Score</span>
          </div>

          {sorted.map((m, i) => {
            const isYou = m.id === uid
            const rankColors = ['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0.45)', 'rgba(255,255,255,0.3)']
            return (
              <div key={m.id}
                onClick={() => navigate(isYou ? '' : `/crew/${groupId}/member/${m.id}`)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: isYou ? '10px 12px' : '10px 20px',
                  margin: isYou ? '0 8px' : 0,
                  background: isYou ? 'rgba(255,255,255,0.015)' : 'transparent',
                  borderRadius: isYou ? 12 : 0,
                  borderBottom: !isYou ? '1px solid rgba(255,255,255,0.02)' : 'none',
                  opacity: m.isActive ? 1 : 0.35,
                  cursor: isYou ? 'default' : 'pointer',
                }}>
                {/* Position */}
                <div style={{
                  fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, width: 24, textAlign: 'center',
                  color: rankColors[Math.min(i, 3)],
                }}>{i + 1}</div>

                {/* Avatar */}
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: 'rgba(255,255,255,0.04)',
                  border: isYou ? '1.5px solid rgba(255,255,255,0.15)' : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700, color: isYou ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.4)',
                }}>{m.displayName[0]}</div>

                {/* Info */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 14, fontWeight: 500, color: 'rgba(255,255,255,0.8)' }}>{m.displayName}</span>
                    {isYou && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontWeight: 400 }}>You</span>}
                  </div>
                  <div style={{
                    display: 'inline-block', marginTop: 3,
                    fontFamily: 'var(--font-mono)', fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.5,
                    color: 'rgba(255,255,255,0.25)',
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)',
                    borderRadius: 3, padding: '2px 5px',
                  }}>{m.wearableDevice}</div>
                </div>

                {/* Score */}
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: '#FFF' }}>
                    {m.isActive ? m.dayScore : '—'}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>
                    {m.isActive ? `Body ${m.bodyScore} · ${m.convRate}%` : 'No data today'}
                  </div>
                </div>
              </div>
            )
          })}

          {/* Invite Code Card */}
          <div style={{
            margin: '16px 20px', padding: 20, textAlign: 'center',
            background: 'rgba(255,255,255,0.02)', borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.04)',
          }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.2)', marginBottom: 8 }}>Invite Code</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700, letterSpacing: 8, color: '#FFF', marginBottom: 14 }}>
              {group.inviteCode}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
              <button type="button" onClick={() => navigator.clipboard?.writeText(group.inviteCode)} style={{
                padding: '10px 20px', borderRadius: 10, cursor: 'pointer',
                background: 'rgba(255,255,255,0.06)', border: 'none',
                color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: 600,
              }}>Copy</button>
              <button type="button" style={{
                padding: '10px 20px', borderRadius: 10, cursor: 'pointer',
                background: '#FFF', border: 'none', color: '#000',
                fontSize: 13, fontWeight: 600,
              }}>Share</button>
            </div>
          </div>
        </div>
      )}

      {/* Challenges tab */}
      {tab === 'challenges' && (
        <div style={{ padding: '0 20px' }}>
          {challenges.length === 0 && (
            <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.2)', fontSize: 13 }}>No active challenges</div>
          )}
          {challenges.map(ch => (
            <div key={ch.id} onClick={() => navigate(`/crew/${groupId}/challenges/${ch.id}`)} style={{
              background: 'rgba(255,255,255,0.02)', borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.03)', padding: 16, marginBottom: 8, cursor: 'pointer',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 16 }}>{ch.iconEmoji}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{ch.name}</span>
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>{ch.description}</div>
            </div>
          ))}
        </div>
      )}

      {/* Activity tab */}
      {tab === 'activity' && (
        <div style={{ padding: '0 20px' }}>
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
                  <strong style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>{item.userName}</strong> {item.actionText}
                </div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)', marginTop: 2 }}>{item.createdAt} · {item.wearableDevice}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chat tab */}
      {tab === 'chat' && (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 300px)' }}>
          {/* Messages */}
          <div ref={chatFeedRef} style={{ flex: 1, overflowY: 'auto', padding: '4px 16px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Date divider */}
            <div style={{ textAlign: 'center', margin: '8px 0 12px' }}>
              <span style={{
                fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5,
                color: 'rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.02)',
                borderRadius: 8, padding: '4px 10px',
              }}>Today</span>
            </div>

            {messages.map((msg, i) => {
              if (msg.type === 'system') {
                return (
                  <div key={msg.id} style={{ textAlign: 'center', padding: '6px 0' }}>
                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.15)' }}>{msg.text}</span>
                  </div>
                )
              }
              const isYou = msg.userId === uid
              const prev = messages[i - 1]
              const sameSender = prev && prev.userId === msg.userId && prev.type !== 'system'
              return (
                <div key={msg.id} style={{
                  display: 'flex', flexDirection: isYou ? 'row-reverse' : 'row',
                  alignItems: 'flex-end', gap: 8, marginTop: sameSender ? 1 : 8,
                }}>
                  {!isYou && (
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                      background: 'rgba(255,255,255,0.04)',
                      display: sameSender ? 'none' : 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      fontSize: 8, fontWeight: 600, color: 'rgba(255,255,255,0.3)',
                      visibility: sameSender ? 'hidden' : 'visible',
                    }}>{msg.userName[0]}</div>
                  )}
                  <div style={{ maxWidth: '72%' }}>
                    {!isYou && !sameSender && (
                      <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.4)', marginBottom: 2, marginLeft: 4 }}>
                        {msg.userName}
                      </div>
                    )}
                    <div style={{
                      padding: '10px 14px',
                      background: isYou ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)',
                      borderRadius: isYou ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      fontSize: 14, lineHeight: 1.4,
                      color: isYou ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.75)',
                    }}>{msg.text}</div>
                    <div style={{
                      fontSize: 9, color: 'rgba(255,255,255,0.12)', marginTop: 2,
                      textAlign: isYou ? 'right' : 'left', paddingLeft: 4, paddingRight: 4,
                    }}>{msg.createdAt}</div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Composer */}
          <div style={{
            padding: '10px 16px 16px',
            background: 'rgba(10,10,10,0.95)', backdropFilter: 'blur(20px)',
            borderTop: '1px solid rgba(255,255,255,0.04)',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <input
              type="text" value={chatText}
              onChange={e => setChatText(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && chatText.trim()) {
                  handleSendMessage(chatText)
                  setChatText('')
                }
              }}
              placeholder={`Message ${group.name}...`}
              style={{
                flex: 1, background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 20, padding: '10px 16px',
                fontSize: 14, color: '#FFF', outline: 'none',
              }}
            />
            <div onClick={() => {
              if (chatText.trim()) {
                handleSendMessage(chatText)
                setChatText('')
              }
            }} style={{
              width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
              background: chatText.trim() ? '#FFF' : 'rgba(255,255,255,0.06)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', transition: 'background 0.15s',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke={chatText.trim() ? '#000' : 'rgba(255,255,255,0.3)'}
                strokeWidth="2.5" strokeLinecap="round">
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

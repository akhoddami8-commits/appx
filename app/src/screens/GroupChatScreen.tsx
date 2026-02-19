import { useState, useRef, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { sendMessage } from '../store/slices/communitySlice'
import { useAuth } from '../contexts/AuthContext'

export default function GroupChatScreen() {
  const { groupId } = useParams<{ groupId: string }>()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user } = useAuth()
  const uid = user?.id ?? ''
  const displayName = useAppSelector(s => s.ui.userProfile?.displayName ?? 'You')
  const group = useAppSelector(s => s.community.groups.find(g => g.id === groupId))
  const messages = useAppSelector(s => s.community.messages.filter(m => m.groupId === groupId))
  const [text, setText] = useState('')
  const feedRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    feedRef.current?.scrollTo(0, feedRef.current.scrollHeight)
  }, [messages.length])

  if (!group) return <div style={{ padding: 40, color: '#555', textAlign: 'center' }}>Group not found</div>

  const handleSend = () => {
    const trimmed = text.trim()
    if (!trimmed) return
    dispatch(sendMessage({ groupId: groupId!, text: trimmed, userId: uid, userName: displayName }))
    setText('')
  }

  const onlineCount = group.members.filter(m => m.isActive).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#000', animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', padding: '8px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.04)', flexShrink: 0,
      }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer', marginRight: 12 }}>←</span>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: '#FFF' }}>{group.iconEmoji} {group.name}</span>
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.25)' }}>{onlineCount} online</span>
      </div>

      {/* Messages */}
      <div ref={feedRef} style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 2 }}>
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
              alignItems: 'flex-end', gap: 8,
              marginTop: sameSender ? 1 : 8,
            }}>
              {/* Avatar */}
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
                  borderRadius: isYou
                    ? (sameSender ? '16px 16px 4px 16px' : '16px 16px 4px 16px')
                    : (sameSender ? '16px 16px 16px 4px' : '16px 16px 16px 4px'),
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
        padding: '10px 16px 24px', flexShrink: 0,
        background: 'rgba(10,10,10,0.95)', backdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <input
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSend() }}
          placeholder={`Message ${group.name}...`}
          style={{
            flex: 1, background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 20, padding: '10px 16px',
            fontSize: 14, color: '#FFF', outline: 'none',
          }}
        />
        <div onClick={handleSend} style={{
          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
          background: text.trim() ? '#FFF' : 'rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', transition: 'background 0.15s',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={text.trim() ? '#000' : 'rgba(255,255,255,0.3)'} strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="19" x2="12" y2="5" />
            <polyline points="5 12 12 5 19 12" />
          </svg>
        </div>
      </div>
    </div>
  )
}

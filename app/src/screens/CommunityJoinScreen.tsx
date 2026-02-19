import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { addGroup } from '../store/slices/communitySlice'
import { useAuth } from '../contexts/AuthContext'
import { joinGroupByCode } from '../services/sync'
import { isSupabaseAvailable } from '../services/supabase'
import type { GroupMember, Group } from '../store/slices/communitySlice'

export default function CommunityJoinScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user } = useAuth()
  const displayName = useAppSelector(s => s.ui.userProfile?.displayName ?? 'You')
  const [code, setCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')

  return (
    <div style={{ minHeight: '100vh', background: '#000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Nav */}
      <div style={{ padding: '8px 20px' }}>
        <span onClick={() => navigate('/crew')} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>←</span>
      </div>

      {/* Title */}
      <div style={{ padding: '12px 20px 20px', fontSize: 20, fontWeight: 700, letterSpacing: -0.3, color: '#FFF' }}>
        Start Competing
      </div>

      {/* Option cards */}
      <div style={{ padding: '0 20px' }}>
        <div onClick={() => navigate('/crew/new/group')} style={{
          background: 'rgba(255,255,255,0.02)', borderRadius: 16,
          border: '1px solid rgba(255,255,255,0.04)', padding: '18px 16px', marginBottom: 10,
          display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
        }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: 'rgba(255,255,255,0.03)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
          }}>🆕</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>Create a Group</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', lineHeight: 1.4, marginTop: 2 }}>
              Start a new crew. Name it, pick an icon, invite your people.
            </div>
          </div>
          <span style={{ fontSize: 16, color: 'rgba(255,255,255,0.15)' }}>›</span>
        </div>

        <div onClick={() => navigate('/crew/new/challenge')} style={{
          background: 'rgba(255,255,255,0.02)', borderRadius: 16,
          border: '1px solid rgba(255,255,255,0.04)', padding: '18px 16px', marginBottom: 10,
          display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
        }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
            background: 'rgba(255,255,255,0.03)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
          }}>🏆</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>Start a Challenge</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', lineHeight: 1.4, marginTop: 2 }}>
              Create a competition inside any of your groups. Set the rules, set the timeline.
            </div>
          </div>
          <span style={{ fontSize: 16, color: 'rgba(255,255,255,0.15)' }}>›</span>
        </div>
      </div>

      {/* Invite code section */}
      <div style={{ padding: '0 20px', marginTop: 24 }}>
        <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.2)', marginBottom: 8 }}>
          JOIN WITH INVITE CODE
        </div>
        <input
          type="text"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase().slice(0, 6))}
          placeholder="XXXXXX"
          maxLength={6}
          style={{
            width: '100%', boxSizing: 'border-box',
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 12, padding: '14px 16px',
            fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 600,
            color: '#FFF', textAlign: 'center', letterSpacing: 6,
            outline: 'none',
          }}
        />
        {error && <div style={{ color: '#F87171', fontSize: 12, marginTop: 6, textAlign: 'center' }}>{error}</div>}
        <button type="button" onClick={async () => {
          if (code.length !== 6 || !user || joining) return
          setJoining(true)
          setError('')
          if (isSupabaseAvailable()) {
            const g = await joinGroupByCode(user.id, code, displayName, '')
            if (g) {
              const member: GroupMember = {
                id: user.id, displayName, wearableDevice: '', dayScore: 0, bodyScore: 0,
                convRate: 0, protein: 0, streak: 0, sevenDayAvg: 0, isYou: true, isActive: true,
                sleep: { score: 0, duration: '—', cycles: 0 },
                hrv: { value: 0, avg: 0, trend: '—' }, rhr: { value: 0, avg: 0, trend: '—' },
                strain: { value: 0, target: 15 }, vo2max: { value: 0, label: '—', percentile: '—' },
                calories: { total: 0, active: 0, bmr: 0 }, lastWorkout: null,
                nutrition: { calories: 0, protein: 0, carbs: 0, fat: 0, mealsLogged: 0, dayScore: 0 },
              }
              const newGroup: Group = {
                id: g.id, name: g.name, iconEmoji: g.icon_emoji,
                inviteCode: g.invite_code, members: [member], createdAt: g.created_at,
              }
              dispatch(addGroup(newGroup))
              navigate(`/crew/${g.id}`)
            } else {
              setError('Invalid invite code or group not found.')
            }
          } else {
            setError('Offline mode — cannot join groups.')
          }
          setJoining(false)
        }} style={{
          width: '100%', marginTop: 12, padding: 16, borderRadius: 14,
          background: code.length === 6 ? '#FFF' : 'rgba(255,255,255,0.06)',
          color: code.length === 6 ? '#000' : 'rgba(255,255,255,0.3)',
          border: 'none', fontSize: 15, fontWeight: 600, cursor: 'pointer',
          transition: 'all 0.2s',
        }}>{joining ? 'Joining...' : 'Join Group'}</button>
      </div>
    </div>
  )
}

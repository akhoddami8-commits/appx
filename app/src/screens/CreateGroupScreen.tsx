import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { addGroup } from '../store/slices/communitySlice'
import { useAuth } from '../contexts/AuthContext'
import { createGroupInDB } from '../services/sync'
import { isSupabaseAvailable } from '../services/supabase'
import type { GroupMember, Group } from '../store/slices/communitySlice'

const EMOJI_OPTIONS = ['💪', '🔥', '🏋️', '🏃', '⚡', '🎯', '🧠', '🦾', '👊', '💀', '🏆', '🥇', '🚀', '❤️', '🍽️', '😤']

export default function CreateGroupScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user } = useAuth()
  const displayName = useAppSelector(s => s.ui.userProfile?.displayName ?? 'You')
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('💪')
  const [creating, setCreating] = useState(false)

  const handleCreate = async () => {
    if (!name.trim() || !user || creating) return
    setCreating(true)

    if (isSupabaseAvailable()) {
      const g = await createGroupInDB(user.id, name.trim(), emoji, displayName, '')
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
      }
    } else {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase()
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
        id: `grp-${Date.now()}`, name: name.trim(), iconEmoji: emoji,
        inviteCode: code, members: [member], createdAt: new Date().toISOString(),
      }
      dispatch(addGroup(newGroup))
      navigate('/crew')
    }
    setCreating(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Nav */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 20px' }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>←</span>
        <div style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: 600, color: '#FFF' }}>Create Group</div>
        <span onClick={handleCreate} style={{
          fontSize: 15, fontWeight: 600, cursor: 'pointer',
          color: name.trim() ? '#FFF' : 'rgba(255,255,255,0.2)',
        }}>Create</span>
      </div>

      <div style={{ padding: '24px 20px' }}>
        {/* Emoji picker */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20, margin: '0 auto 14px',
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34,
          }}>{emoji}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', maxWidth: 280, margin: '0 auto' }}>
            {EMOJI_OPTIONS.map(e => (
              <div key={e} onClick={() => setEmoji(e)} style={{
                width: 36, height: 36, borderRadius: 10, cursor: 'pointer',
                background: emoji === e ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)',
                border: emoji === e ? '1px solid rgba(255,255,255,0.15)' : '1px solid transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
                transition: 'all 0.15s',
              }}>{e}</div>
            ))}
          </div>
        </div>

        {/* Name input */}
        <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.2)', marginBottom: 8 }}>
          GROUP NAME
        </div>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g., The Boys"
          style={{
            width: '100%', boxSizing: 'border-box',
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 12, padding: '14px 16px',
            fontSize: 16, fontWeight: 500, color: '#FFF', outline: 'none',
          }}
        />
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.15)', marginTop: 8 }}>
          An invite code will be auto-generated when you create the group.
        </div>
      </div>

      {/* Create button */}
      <div style={{ padding: '0 20px' }}>
        <button type="button" onClick={handleCreate} style={{
          width: '100%', padding: 16, borderRadius: 14, border: 'none',
          background: name.trim() ? '#FFF' : 'rgba(255,255,255,0.06)',
          color: name.trim() ? '#000' : 'rgba(255,255,255,0.3)',
          fontSize: 15, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
        }}>Create Group</button>
      </div>
    </div>
  )
}

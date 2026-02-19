import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../store'
import { createChallenge } from '../store/slices/communitySlice'
import type { Challenge } from '../store/slices/communitySlice'
import { useAuth } from '../contexts/AuthContext'
import { createChallengeInDB } from '../services/sync'
import { isSupabaseAvailable } from '../services/supabase'

const METRICS = ['day_score', 'protein', 'calories', 'workouts']
const AGGREGATIONS = ['sum', 'average']
const DURATIONS = [
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
]

export default function CreateChallengeScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { user } = useAuth()
  const groups = useAppSelector(s => s.community.groups)
  const [selectedGroup, setSelectedGroup] = useState(groups[0]?.id ?? '')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [metric, setMetric] = useState('day_score')
  const [aggregation, setAggregation] = useState('sum')
  const [duration, setDuration] = useState(7)

  const handleCreate = async () => {
    if (!name.trim() || !selectedGroup || creating) return
    setCreating(true)
    const group = groups.find(g => g.id === selectedGroup)
    const start = new Date()
    const end = new Date(start.getTime() + duration * 86400000)
    const desc = `${aggregation === 'sum' ? 'Total' : 'Average'} ${metric.replace('_', ' ')} over ${duration} days`
    const startStr = start.toISOString().split('T')[0]
    const endStr = end.toISOString().split('T')[0]

    let challengeId = `ch-${Date.now()}`
    if (isSupabaseAvailable() && user) {
      const dbCh = await createChallengeInDB(
        user.id, selectedGroup, name.trim(), desc, '🏆', metric, aggregation, startStr, endStr,
      )
      if (dbCh) challengeId = dbCh.id
    }

    const ch: Challenge = {
      id: challengeId, groupId: selectedGroup, groupName: group?.name ?? '',
      name: name.trim(), description: desc, iconEmoji: '🏆', metric, aggregation,
      startDate: startStr, endDate: endStr,
      participants: (group?.members ?? []).map(m => ({
        userId: m.id, displayName: m.displayName, wearableDevice: m.wearableDevice,
        currentValue: 0, dailyAverage: 0,
      })),
    }
    dispatch(createChallenge(ch))
    setCreating(false)
    navigate('/crew')
  }

  const pillStyle = (active: boolean): React.CSSProperties => ({
    flex: 1, textAlign: 'center', padding: '10px 6px', borderRadius: 10, cursor: 'pointer',
    background: active ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)',
    border: active ? '1px solid rgba(255,255,255,0.15)' : '1px solid rgba(255,255,255,0.04)',
    fontSize: 12, fontWeight: 500, color: active ? '#FFF' : 'rgba(255,255,255,0.35)',
    transition: 'all 0.15s', textTransform: 'capitalize',
  })

  return (
    <div style={{ minHeight: '100vh', background: '#000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Nav */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 20px' }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>←</span>
        <div style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: 600, color: '#FFF' }}>Start Challenge</div>
        <span onClick={handleCreate} style={{
          fontSize: 15, fontWeight: 600, cursor: 'pointer',
          color: name.trim() ? '#FFF' : 'rgba(255,255,255,0.2)',
        }}>Start</span>
      </div>

      <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Select group */}
        <div>
          <Label>GROUP</Label>
          <div style={{ display: 'flex', gap: 6 }}>
            {groups.map(g => (
              <div key={g.id} onClick={() => setSelectedGroup(g.id)} style={{
                ...pillStyle(selectedGroup === g.id),
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}>
                <span>{g.iconEmoji}</span> {g.name}
              </div>
            ))}
          </div>
        </div>

        {/* Name */}
        <div>
          <Label>CHALLENGE NAME</Label>
          <input type="text" value={name} onChange={e => setName(e.target.value)}
            placeholder="e.g., Weekly Day Score Battle"
            style={{
              width: '100%', boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 12, padding: '14px 16px', fontSize: 15, fontWeight: 500, color: '#FFF', outline: 'none',
            }}
          />
        </div>

        {/* Metric */}
        <div>
          <Label>METRIC</Label>
          <div style={{ display: 'flex', gap: 6 }}>
            {METRICS.map(m => (
              <div key={m} onClick={() => setMetric(m)} style={pillStyle(metric === m)}>
                {m.replace('_', ' ')}
              </div>
            ))}
          </div>
        </div>

        {/* Aggregation */}
        <div>
          <Label>SCORING</Label>
          <div style={{ display: 'flex', gap: 6 }}>
            {AGGREGATIONS.map(a => (
              <div key={a} onClick={() => setAggregation(a)} style={pillStyle(aggregation === a)}>
                {a === 'sum' ? 'Total' : 'Daily Average'}
              </div>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div>
          <Label>DURATION</Label>
          <div style={{ display: 'flex', gap: 6 }}>
            {DURATIONS.map(d => (
              <div key={d.days} onClick={() => setDuration(d.days)} style={pillStyle(duration === d.days)}>
                {d.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create button */}
      <div style={{ padding: '12px 20px' }}>
        <button type="button" onClick={handleCreate} style={{
          width: '100%', padding: 16, borderRadius: 14, border: 'none',
          background: name.trim() ? '#FFF' : 'rgba(255,255,255,0.06)',
          color: name.trim() ? '#000' : 'rgba(255,255,255,0.3)',
          fontSize: 15, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
        }}>Start Challenge</button>
      </div>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.2)', marginBottom: 8 }}>
      {children}
    </div>
  )
}

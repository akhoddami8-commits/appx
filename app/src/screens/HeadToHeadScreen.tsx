import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector } from '../store'
import { useAuth } from '../contexts/AuthContext'

export default function HeadToHeadScreen() {
  const { groupId, userId } = useParams<{ groupId: string; userId: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const uid = user?.id ?? ''
  const group = useAppSelector(s => s.community.groups.find(g => g.id === groupId))
  const opponent = group?.members.find(m => m.id === userId)
  const you = group?.members.find(m => m.id === uid)

  if (!opponent || !you) return <div style={{ padding: 40, color: '#555', textAlign: 'center' }}>Not found</div>

  const metrics: { label: string; yours: number; theirs: number; unit?: string }[] = [
    { label: 'Day Score', yours: you.dayScore, theirs: opponent.dayScore },
    { label: 'Body Score', yours: you.bodyScore, theirs: opponent.bodyScore },
    { label: 'Conv. Rate', yours: you.convRate, theirs: opponent.convRate, unit: '%' },
    { label: 'Protein', yours: you.protein, theirs: opponent.protein, unit: 'g' },
    { label: 'Streak', yours: you.streak, theirs: opponent.streak, unit: 'd' },
    { label: '7-Day Avg', yours: you.sevenDayAvg, theirs: opponent.sevenDayAvg },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Nav */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 20px' }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>←</span>
        <div style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: 600, color: '#FFF' }}>vs {opponent.displayName}</div>
        <div style={{ width: 18 }} />
      </div>

      {/* VS Hero */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20 }}>
        <PersonBadge name={you.displayName} device={you.wearableDevice} isYou />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'rgba(255,255,255,0.15)' }}>VS</span>
        <PersonBadge name={opponent.displayName} device={opponent.wearableDevice} />
      </div>

      {/* Comparison rows */}
      <div style={{ padding: '0 20px' }}>
        {metrics.map((m, i) => {
          const total = m.yours + m.theirs
          const yourPct = total > 0 ? Math.round((m.yours / total) * 100) : 50
          const theirPct = 100 - yourPct
          const isLast = i === metrics.length - 1
          return (
            <div key={m.label} style={{ padding: '14px 0', borderBottom: isLast ? 'none' : '1px solid rgba(255,255,255,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: '#FFF' }}>
                  {m.yours}{m.unit ?? ''}
                </span>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>{m.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: '#FFF' }}>
                  {m.theirs}{m.unit ?? ''}
                </span>
              </div>
              <div style={{ display: 'flex', height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.04)', overflow: 'hidden' }}>
                <div style={{ width: `${yourPct}%`, background: 'rgba(255,255,255,0.2)', borderRadius: 2 }} />
                <div style={{ flex: 1 }} />
                <div style={{ width: `${theirPct}%`, background: 'rgba(255,255,255,0.12)', borderRadius: 2 }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PersonBadge({ name, device, isYou }: { name: string; device: string; isYou?: boolean }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: 52, height: 52, borderRadius: '50%', margin: '0 auto 6px',
        background: isYou ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.04)',
        border: isYou ? '1.5px solid rgba(255,255,255,0.15)' : 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 18, fontWeight: 700, color: isYou ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.4)',
      }}>{name[0]}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{name}</div>
      <div style={{
        display: 'inline-block', marginTop: 4,
        fontFamily: 'var(--font-mono)', fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.5,
        color: 'rgba(255,255,255,0.25)',
        background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)',
        borderRadius: 3, padding: '2px 5px',
      }}>{device}</div>
    </div>
  )
}

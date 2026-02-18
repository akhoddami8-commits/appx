import { useNavigate } from 'react-router-dom'

const raceCards = [
  { id: 'running', name: 'Running', sub: '5K to ultra distance' },
  { id: 'triathlon', name: 'Triathlon', sub: 'Sprint to full Ironman' },
  { id: 'cycling', name: 'Cycling', sub: 'Fondo, century, crit' },
  { id: 'swimming', name: 'Swimming', sub: 'Open water & pool events' },
]

const goalCards = [
  { id: 'bodycomp', name: 'Body Comp', sub: 'Weight, body fat, recomp', color: '#FFFFFF' },
  { id: 'strength', name: 'Strength', sub: 'PRs, sessions, volume', color: '#E5383B' },
  { id: 'nutrition', name: 'Nutrition', sub: 'Cals, protein, deficit', color: '#22C55E' },
  { id: 'sleep', name: 'Sleep', sub: 'Duration, consistency', color: '#8B5CF6' },
]

const formatPills = ['.xlsx', '.csv', '.pdf']

export default function MissionBuildScreen() {
  const navigate = useNavigate()

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>BUILD MISSION</div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* ── Section 1: Train for a Race ── */}
        <div style={sectionLabel}>TRAIN FOR A RACE</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 24 }}>
          {raceCards.map(c => (
            <div
              key={c.id}
              onClick={() => navigate(`/mission/new/race/${c.id}`)}
              style={{
                background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
                padding: '16px 14px', cursor: 'pointer', position: 'relative', overflow: 'hidden',
                transition: 'border-color 0.15s',
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: '#E5383B' }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF', marginBottom: 4, marginTop: 2 }}>{c.name}</div>
              <div style={{ fontSize: 10, color: '#444444', lineHeight: 1.5 }}>{c.sub}</div>
            </div>
          ))}
        </div>

        {/* ── Section 2: Individual Goals ── */}
        <div style={sectionLabel}>INDIVIDUAL GOALS</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 24 }}>
          {goalCards.map(c => (
            <div
              key={c.id}
              onClick={() => navigate(`/mission/new/goals/${c.id}`)}
              style={{
                background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
                padding: '16px 14px', cursor: 'pointer', position: 'relative', overflow: 'hidden',
                transition: 'border-color 0.15s',
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: c.color }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: '#FFFFFF', marginBottom: 4, marginTop: 2 }}>{c.name}</div>
              <div style={{ fontSize: 10, color: '#444444', lineHeight: 1.5 }}>{c.sub}</div>
            </div>
          ))}
        </div>

        {/* ── Section 3: From Your Coach ── */}
        <div style={sectionLabel}>FROM YOUR COACH</div>
        <div
          onClick={() => navigate('/mission/new/upload')}
          style={{
            background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
            padding: '20px 16px', cursor: 'pointer', textAlign: 'center',
            transition: 'border-color 0.15s',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF', marginBottom: 6 }}>
            Upload a Training Plan
          </div>
          <div style={{ fontSize: 11, color: '#444444', lineHeight: 1.5, marginBottom: 12 }}>
            Import a spreadsheet or PDF from your coach. AI parses it into trackable weekly targets.
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
            {formatPills.map(f => (
              <span key={f} style={{
                background: '#000000', border: '1px solid #1A1A1A', borderRadius: 8,
                padding: '4px 8px', fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
              }}>{f}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const sectionLabel: React.CSSProperties = {
  fontFamily: 'var(--font-mono)', fontSize: 10, color: '#333333',
  textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 10,
}
const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

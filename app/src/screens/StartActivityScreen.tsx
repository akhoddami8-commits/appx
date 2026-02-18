import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

/* ═══ Data ═══ */
interface SubActivity { id: string; name: string; desc: string }
interface Category {
  id: string; name: string; color: string; count: string; desc: string
  subs?: SubActivity[]
}

const categories: Category[] = [
  { id: 'run', name: 'Run', color: '#E5383B', count: '42 sessions logged', desc: '',
    subs: [
      { id: 'easy', name: 'Easy Run', desc: 'Conversational pace' },
      { id: 'tempo', name: 'Tempo', desc: 'Threshold effort' },
      { id: 'intervals', name: 'Intervals', desc: 'Speed work' },
      { id: 'long', name: 'Long Run', desc: 'Endurance build' },
      { id: 'trail', name: 'Trail Run', desc: 'Off-road terrain' },
      { id: 'treadmill', name: 'Treadmill', desc: 'Indoor running' },
    ] },
  { id: 'lift', name: 'Lift', color: '#E5383B', count: '84 sessions logged', desc: '' },
  { id: 'ride', name: 'Ride', color: '#E5383B', count: '18 sessions logged', desc: '' },
  { id: 'swim', name: 'Swim', color: '#8B5CF6', count: '6 sessions logged', desc: '' },
  { id: 'sport', name: 'Sport', color: '#F59E0B', count: 'Basketball, Football, Tennis, Boxing...', desc: '' },
  { id: 'functional', name: 'Functional', color: '#E5383B', count: 'CrossFit, HIIT, Circuit, Bootcamp...', desc: '' },
  { id: 'mind', name: 'Mind & Body', color: '#8B5CF6', count: 'Yoga, Pilates, Meditation...', desc: '' },
  { id: 'outdoor', name: 'Outdoor', color: '#22C55E', count: 'Hiking, Climbing, Skiing, Surfing...', desc: '' },
  { id: 'other', name: 'Other / Custom', color: '#888888', count: 'Log any activity', desc: '' },
]

const recentActivities = [
  { id: 'r1', name: 'Upper Push', icon: '💪', freq: '3x/wk' },
  { id: 'r2', name: 'Easy Run', icon: '🏃', freq: '2x/wk' },
  { id: 'r3', name: 'Heavy Leg Day', icon: '🦵', freq: '1x/wk' },
]

export default function StartActivityScreen() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  function handleSelect(catId: string) {
    if (catId === 'lift') { navigate('/train/strength'); return }
    if (catId === 'run' || catId === 'easy' || catId === 'tempo' || catId === 'intervals' || catId === 'long' || catId === 'trail' || catId === 'treadmill') { navigate('/train/run'); return }
    if (catId === 'ride') { navigate('/train/cycle'); return }
    if (catId === 'swim') { navigate('/train/swim'); return }
    if (catId === 'outdoor') { navigate('/train/endurance/hike'); return }
    if (catId === 'mind') { navigate('/train/endurance/yoga'); return }
    navigate('/workout/active')
  }

  const filtered = search.trim()
    ? categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.count.toLowerCase().includes(search.toLowerCase()))
    : categories

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>START WORKOUT</div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Search */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 12, padding: '12px 16px', marginBottom: 16,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#444444" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search activities..."
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#FFFFFF', fontSize: 14 }}
          />
        </div>

        {/* Recent */}
        {!search && (
          <>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase' }}>RECENT</div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 20, paddingBottom: 4, scrollbarWidth: 'none' }}>
              {recentActivities.map(r => (
                <div key={r.id} onClick={() => handleSelect(r.id === 'r1' ? 'lift' : r.id === 'r2' ? 'run' : 'lift')} style={{
                  flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8,
                  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10, padding: '10px 14px', cursor: 'pointer',
                }}>
                  <div style={{ width: 24, height: 24, borderRadius: 8, background: '#111111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{r.icon}</div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: '#FFFFFF' }}>{r.name}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>{r.freq}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Categories */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444', letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase' }}>ALL ACTIVITIES</div>
        {filtered.map(cat => (
          <div key={cat.id}>
            <div
              onClick={() => {
                if (cat.subs) setExpanded(expanded === cat.id ? null : cat.id)
                else handleSelect(cat.id)
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', cursor: 'pointer',
                borderBottom: '1px solid #111111',
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: '50%', background: `${cat.color}18`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: cat.color }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>{cat.name}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>{cat.count}</div>
              </div>
              <span style={{ color: '#333333', fontSize: 16, transform: expanded === cat.id ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }}>›</span>
            </div>

            {/* Sub-activity grid */}
            {expanded === cat.id && cat.subs && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, padding: '10px 0 6px' }}>
                {cat.subs.map(s => (
                  <div key={s.id} onClick={() => handleSelect(s.id)} style={{
                    background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10, padding: 12,
                    textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.15s',
                  }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: '#FFFFFF', marginBottom: 2 }}>{s.name}</div>
                    <div style={{ fontSize: 10, color: '#444444' }}>{s.desc}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

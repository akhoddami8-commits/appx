import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const RPE_OPTIONS = [
  { range: '1-3', label: 'Easy', color: '#22C55E' },
  { range: '4-5', label: 'Moderate', color: '#22C55E' },
  { range: '6-7', label: 'Hard', color: '#F59E0B' },
  { range: '8-9', label: 'Very Hard', color: '#E5383B' },
  { range: '10', label: 'Max', color: '#E5383B' },
]

export default function LogPastActivityScreen() {
  const navigate = useNavigate()
  const [activityType] = useState('Upper Push')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [duration, setDuration] = useState('')
  const [distance, setDistance] = useState('')
  const [avgPower, setAvgPower] = useState('')
  const [selectedRpe, setSelectedRpe] = useState<number | null>(null)
  const [notes, setNotes] = useState('')

  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>LOG ACTIVITY</span>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Activity type */}
        <div style={{ ...C, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 10, color: '#444', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 3 }}>ACTIVITY</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#FFFFFF' }}>💪 {activityType}</div>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888', cursor: 'pointer' }}>Change</span>
        </div>

        {/* Date & Time */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <label style={lbl}>Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inp} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={lbl}>Time</label>
            <input type="time" value={time} onChange={e => setTime(e.target.value)} style={inp} />
          </div>
        </div>

        {/* Duration */}
        <label style={lbl}>Duration (minutes)</label>
        <input type="number" value={duration} onChange={e => setDuration(e.target.value)} placeholder="45" style={{ ...inp, marginBottom: 12 }} />

        {/* Sport-specific */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <div style={{ flex: 1 }}>
            <label style={lbl}>Distance (optional)</label>
            <input type="text" value={distance} onChange={e => setDistance(e.target.value)} placeholder="5.2 km" style={inp} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={lbl}>Avg Power (optional)</label>
            <input type="text" value={avgPower} onChange={e => setAvgPower(e.target.value)} placeholder="180 W" style={inp} />
          </div>
        </div>

        {/* Wearable data */}
        <div style={{ ...C, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E' }} />
            <span style={{ fontSize: 12, fontWeight: 500, color: '#FFFFFF' }}>Whoop Data</span>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#22C55E', marginLeft: 'auto',
              background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 4, padding: '2px 6px',
            }}>Auto-synced</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            {[
              { label: 'Strain', value: '+6.8', color: '#E5383B' },
              { label: 'Calories', value: '380', color: '#22C55E' },
              { label: 'Avg HR', value: '142', color: '#E5383B' },
              { label: 'Max HR', value: '168', color: '#E5383B' },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: s.color }}>{s.value}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>{s.label.toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>

        {/* RPE */}
        <label style={lbl}>Rate of Perceived Exertion</label>
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          {RPE_OPTIONS.map((r, i) => (
            <div key={i} onClick={() => setSelectedRpe(i)} style={{
              flex: 1, textAlign: 'center', padding: '8px 4px', borderRadius: 10, cursor: 'pointer',
              background: selectedRpe === i ? `${r.color}12` : '#0C0C0C',
              border: selectedRpe === i ? `1px solid ${r.color}40` : '1px solid #1A1A1A',
              transition: 'all 0.15s',
            }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: selectedRpe === i ? r.color : '#888' }}>{r.range}</div>
              <div style={{ fontSize: 10, color: '#444', marginTop: 2 }}>{r.label}</div>
            </div>
          ))}
        </div>

        {/* Notes */}
        <label style={lbl}>Notes</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="How did it feel?"
          style={{ ...inp, height: 80, resize: 'none', marginBottom: 16 }}
        />

        {/* Mission connection */}
        <div style={{ ...C, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#F59E0B' }} />
          <span style={{ fontSize: 12, color: '#888888' }}>Lose 10 lbs · Week 4</span>
          <span style={{ marginLeft: 'auto', color: '#22C55E', fontSize: 12 }}>✓</span>
        </div>

        {/* Save */}
        <button type="button" onClick={() => navigate('/train')} style={{
          width: '100%', padding: '14px 0', borderRadius: 12, border: 'none',
          background: '#FFFFFF', color: '#000000', fontSize: 14, fontWeight: 700, cursor: 'pointer',
        }}>Save Activity</button>
      </div>
    </div>
  )
}

const C: React.CSSProperties = { background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14, padding: 16 }
const backBtn: React.CSSProperties = { background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4 }
const lbl: React.CSSProperties = { display: 'block', fontSize: 10, color: '#444', marginBottom: 5 }
const inp: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', background: '#0C0C0C', border: '1px solid #1A1A1A',
  borderRadius: 12, padding: '14px 16px', fontFamily: 'var(--font-mono)', fontSize: 14,
  fontWeight: 600, color: '#FFFFFF', outline: 'none',
}

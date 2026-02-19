import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { disciplineProfiles } from '../data/referenceData'

export default function AddActivityScreen() {
  const navigate = useNavigate()
  const [selectedDiscipline, setSelectedDiscipline] = useState<string | null>(null)
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [duration, setDuration] = useState('')
  const [notes, setNotes] = useState('')

  const handleSave = () => {
    if (!selectedDiscipline || !duration) return
    navigate('/train')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#000000', animation: 'pageFadeIn 0.35s ease-out' }}>
      {/* Header */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 10,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 20px',
        background: 'rgba(0,0,0,0.92)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid #111111',
      }}>
        <button type="button" onClick={() => navigate(-1)} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--text-secondary)', fontSize: 14, fontFamily: 'var(--font-sans)',
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Cancel
        </button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 1.5, color: 'var(--text-primary)', fontWeight: 600 }}>ADD ACTIVITY</span>
        <button type="button" onClick={handleSave} style={{
          background: selectedDiscipline && duration ? '#22C55E' : '#1A1A1A',
          color: selectedDiscipline && duration ? '#000000' : '#444444',
          border: 'none', borderRadius: 8, padding: '6px 14px', cursor: 'pointer',
          fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: 1,
          transition: 'all 0.2s',
          opacity: selectedDiscipline && duration ? 1 : 0.5,
        }}>
          SAVE
        </button>
      </div>

      <div style={{ padding: '20px' }}>
        {/* Discipline picker */}
        <label style={labelStyle}>Activity Type</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 24 }}>
          {disciplineProfiles.map(d => {
            const selected = selectedDiscipline === d.id
            return (
              <button key={d.id} type="button" onClick={() => setSelectedDiscipline(d.id)} style={{
                background: selected ? `${d.color}15` : '#0C0C0C',
                border: `1.5px solid ${selected ? d.color : '#1A1A1A'}`,
                borderRadius: 12, padding: '14px 8px', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                transition: 'all 0.2s',
                boxShadow: selected ? `0 0 12px ${d.color}15` : 'none',
              }}>
                <span style={{ fontSize: 22 }}>{d.icon}</span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 0.8,
                  color: selected ? d.color : '#888888', fontWeight: 600,
                }}>{d.label.toUpperCase()}</span>
              </button>
            )
          })}
        </div>

        {/* Date */}
        <label style={labelStyle}>Date</label>
        <input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          style={{
            ...inputStyle,
            colorScheme: 'dark',
          }}
        />

        {/* Duration */}
        <label style={labelStyle}>Duration (minutes)</label>
        <input
          type="number"
          value={duration}
          onChange={e => setDuration(e.target.value)}
          placeholder="45"
          style={inputStyle}
        />

        {/* Notes */}
        <label style={labelStyle}>Notes (optional)</label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="How did it go?"
          rows={3}
          style={{
            ...inputStyle,
            resize: 'none',
            lineHeight: 1.5,
          }}
        />

        {/* Quick templates */}
        {selectedDiscipline && (
          <div style={{ marginTop: 24 }}>
            <label style={labelStyle}>Quick Fill</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[30, 45, 60, 90].map(min => (
                <button key={min} type="button" onClick={() => setDuration(String(min))} style={{
                  padding: '6px 14px', borderRadius: 20, cursor: 'pointer',
                  background: duration === String(min) ? '#22C55E' : '#0C0C0C',
                  color: duration === String(min) ? '#000000' : '#888888',
                  border: `1px solid ${duration === String(min) ? '#22C55E' : '#1A1A1A'}`,
                  fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600,
                  transition: 'all 0.15s',
                }}>
                  {min}m
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5,
  color: '#444444', marginBottom: 8, fontWeight: 600,
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '12px 14px', marginBottom: 20,
  background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 10,
  color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 14,
  outline: 'none',
}

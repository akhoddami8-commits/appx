import { useState } from 'react'

type CardTag = 'COMPLETED' | 'AI SUGGESTION' | 'CALENDAR' | 'RECOVERY' | 'NUTRITION' | 'STRAIN'

interface TimelineItem {
  id: string
  time: string
  title: string
  description?: string
  tag: CardTag
  completed: boolean
  active: boolean
}

const tagColors: Record<CardTag, string> = {
  'COMPLETED': '#444444',
  'AI SUGGESTION': '#FFFFFF',
  'CALENDAR': '#888888',
  'RECOVERY': '#2563EB',
  'NUTRITION': '#22C55E',
  'STRAIN': '#E5383B',
}

function getInitialItems(): TimelineItem[] {
  const h = new Date().getHours()
  return [
    { id: 't1', time: '6:30 AM', title: 'Morning Check-In', description: 'Feeling good, training at 7am', tag: 'COMPLETED', completed: true, active: false },
    { id: 't2', time: '7:00 AM', title: 'Heavy Leg Day', description: '45 min, Strain +8.2', tag: 'COMPLETED', completed: true, active: false },
    { id: 't3', time: '9:00 AM', title: '10-min meditation', description: 'HRV still elevated from training. A short session will accelerate recovery.', tag: 'RECOVERY', completed: false, active: h >= 8 && h < 11 },
    { id: 't4', time: '10:30 AM', title: 'Team standup', tag: 'CALENDAR', completed: false, active: h >= 10 && h < 11 },
    { id: 't5', time: '12:00 PM', title: 'High-carb lunch', description: 'You have 3 meetings this afternoon. Fuel up now — you won\'t get another chance until 4pm.', tag: 'NUTRITION', completed: false, active: h >= 11 && h < 13 },
    { id: 't6', time: '3:30 PM', title: 'Quick walk', description: 'You\'ve been sitting for 3 hours. 10 min walk will boost afternoon recovery.', tag: 'AI SUGGESTION', completed: false, active: h >= 15 && h < 16 },
    { id: 't7', time: '5:00 PM', title: 'Meal prep window', description: 'Hit 65% of protein target. You need 80g more before bed.', tag: 'NUTRITION', completed: false, active: h >= 16 && h < 18 },
    { id: 't8', time: '9:30 PM', title: 'Wind down', description: 'Screen time off. Sleep debt is 2.3h. Early bedtime = green recovery tomorrow.', tag: 'RECOVERY', completed: false, active: h >= 21 },
  ]
}

export default function TodayTimeline() {
  const [items, setItems] = useState<TimelineItem[]>(getInitialItems)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const now = new Date()
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

  const handleComplete = (id: string) => {
    setItems(prev => prev.map(it =>
      it.id === id ? { ...it, completed: true, active: false } : it
    ))
  }

  const handleDismiss = (id: string) => {
    setItems(prev => prev.filter(it => it.id !== id))
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#FFFFFF', letterSpacing: -0.3 }}>Today</h2>
        <span style={{ fontSize: 12, color: '#444444' }}>{dateStr}</span>
      </div>

      <div style={{ position: 'relative' }}>
        {/* Timeline line */}
        <div style={{
          position: 'absolute', left: 50, top: 0, bottom: 0, width: 1,
          background: '#1A1A1A',
        }} />

        {items.map((item) => {
          const isExpanded = expandedId === item.id
          const isPast = item.completed

          return (
            <div key={item.id} style={{
              display: 'flex', gap: 14, marginBottom: 6,
              opacity: isPast && !item.active ? 0.45 : 1,
              transition: 'opacity 0.3s',
            }}>
              {/* Time */}
              <div style={{
                width: 40, flexShrink: 0, textAlign: 'right',
                fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888',
                paddingTop: isPast && !isExpanded ? 8 : 14,
              }}>
                {item.time}
              </div>

              {/* Dot */}
              <div style={{
                width: 16, flexShrink: 0, display: 'flex', justifyContent: 'center',
                paddingTop: isPast && !isExpanded ? 10 : 16,
              }}>
                <span style={{
                  width: item.active ? 8 : 6, height: item.active ? 8 : 6, borderRadius: '50%',
                  background: isPast ? '#444444' : item.active ? '#FFFFFF' : '#1A1A1A',
                  transition: 'all 0.3s',
                }} />
              </div>

              {/* Card */}
              {isPast && !isExpanded ? (
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  style={{
                    flex: 1, padding: '6px 0', cursor: 'pointer',
                    fontSize: 13, color: '#444444',
                  }}
                >
                  {item.title}
                </div>
              ) : (
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  style={{
                    flex: 1, background: '#0C0C0C',
                    border: `1px solid ${item.active ? '#FFFFFF' : '#1A1A1A'}`,
                    borderLeft: item.active ? '2px solid #FFFFFF' : '1px solid #1A1A1A',
                    borderRadius: 14, padding: '14px 16px', cursor: 'pointer',
                    transition: 'border-color 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.4, color: '#FFFFFF' }}>{item.title}</div>
                    <span style={{
                      fontSize: 10, fontWeight: 600, letterSpacing: 0.8,
                      color: tagColors[item.tag], padding: '2px 6px',
                      background: `${tagColors[item.tag]}0D`, borderRadius: 4,
                      flexShrink: 0, marginLeft: 8,
                    }}>
                      {item.tag}
                    </span>
                  </div>
                  {item.description && (
                    <div style={{
                      fontSize: 13, color: '#888888', lineHeight: 1.5,
                      maxHeight: isExpanded ? 200 : 40, overflow: 'hidden',
                      transition: 'max-height 0.3s ease',
                    }}>
                      {item.description}
                    </div>
                  )}
                  {item.active && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleComplete(item.id) }} style={{
                        padding: '7px 16px', background: '#FFFFFF', color: '#000000',
                        border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      }}>Done</button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleDismiss(item.id) }} style={{
                        padding: '7px 16px', background: 'transparent', color: '#444444',
                        border: '1px solid #1A1A1A', borderRadius: 6, fontSize: 12, cursor: 'pointer',
                      }}>Skip</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

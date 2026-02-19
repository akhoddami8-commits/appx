import { useState, useMemo, useEffect } from 'react'
import { useAppSelector } from '../store'
import type { CalendarEvent } from '../store/slices/calendarSlice'

type CardTag = 'COMPLETED' | 'AI SUGGESTION' | 'CALENDAR' | 'RECOVERY' | 'NUTRITION' | 'STRAIN'

interface TimelineItem {
  id: string
  time: string
  title: string
  description?: string
  tag: CardTag
  completed: boolean
  active: boolean
  location?: string
  endTime?: string
  allDay?: boolean
}

const tagColors: Record<CardTag, string> = {
  'COMPLETED': '#444444',
  'AI SUGGESTION': '#FFFFFF',
  'CALENDAR': '#4285F4',
  'RECOVERY': '#2563EB',
  'NUTRITION': '#22C55E',
  'STRAIN': '#E5383B',
}

function formatTime(isoStr: string): string {
  const d = new Date(isoStr)
  const h = d.getHours()
  const m = d.getMinutes()
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 || 12
  return m === 0 ? `${h12} ${ampm}` : `${h12}:${m.toString().padStart(2, '0')} ${ampm}`
}

function timeToMinutes(timeStr: string): number {
  const match = timeStr.match(/(\d+):?(\d*)\s*(AM|PM)/i)
  if (!match) return 0
  let h = parseInt(match[1])
  const m = match[2] ? parseInt(match[2]) : 0
  const period = match[3].toUpperCase()
  if (period === 'PM' && h !== 12) h += 12
  if (period === 'AM' && h === 12) h = 0
  return h * 60 + m
}

function calendarEventToTimeline(event: CalendarEvent): TimelineItem {
  const now = new Date()
  const h = now.getHours()
  const startDate = event.start ? new Date(event.start) : null
  const endDate = event.end ? new Date(event.end) : null
  const startH = startDate ? startDate.getHours() : 0
  const endH = endDate ? endDate.getHours() : startH + 1

  return {
    id: `gcal-${event.id}`,
    time: event.allDay ? 'All day' : (event.start ? formatTime(event.start) : ''),
    title: event.title,
    description: [event.location, event.description].filter(Boolean).join(' · ') || undefined,
    tag: 'CALENDAR',
    completed: endDate ? endDate < now : false,
    active: h >= startH && h < endH,
    location: event.location ?? undefined,
    endTime: event.end && !event.allDay ? formatTime(event.end) : undefined,
    allDay: event.allDay,
  }
}

function getBaseItems(): TimelineItem[] {
  const h = new Date().getHours()
  return [
    { id: 't3', time: '9:00 AM', title: '10-min meditation', description: 'HRV still elevated from training. A short session will accelerate recovery.', tag: 'RECOVERY', completed: h > 10, active: h >= 8 && h < 11 },
    { id: 't5', time: '12:00 PM', title: 'High-protein lunch', description: 'Fuel up — you need the energy for the afternoon.', tag: 'NUTRITION', completed: h > 13, active: h >= 11 && h < 13 },
    { id: 't6', time: '3:30 PM', title: 'Quick walk', description: 'You\'ve been sitting for a while. 10 min walk will boost afternoon recovery.', tag: 'AI SUGGESTION', completed: h > 16, active: h >= 15 && h < 16 },
    { id: 't7', time: '5:00 PM', title: 'Meal prep window', description: 'Hit your remaining protein and calorie targets before bed.', tag: 'NUTRITION', completed: h > 18, active: h >= 16 && h < 18 },
    { id: 't8', time: '9:30 PM', title: 'Wind down', description: 'Screen time off. Early bedtime = green recovery tomorrow.', tag: 'RECOVERY', completed: false, active: h >= 21 },
  ]
}

export default function TodayTimeline() {
  const calendarEvents = useAppSelector(s => s.calendar.events)
  const calendarConnected = useAppSelector(s => s.calendar.connected)

  const mergedItems = useMemo(() => {
    const base = getBaseItems()
    if (!calendarConnected || calendarEvents.length === 0) return base

    const calItems = calendarEvents.map(calendarEventToTimeline)
    const allItems = [...base, ...calItems]

    allItems.sort((a, b) => {
      if (a.allDay && !b.allDay) return -1
      if (!a.allDay && b.allDay) return 1
      if (a.allDay && b.allDay) return 0
      return timeToMinutes(a.time) - timeToMinutes(b.time)
    })

    return allItems
  }, [calendarEvents, calendarConnected])

  const [items, setItems] = useState<TimelineItem[]>(mergedItems)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    if (mergedItems.length !== items.length || mergedItems.some((m, i) => m.id !== items[i]?.id)) {
      setItems(mergedItems)
    }
  }, [mergedItems]) // eslint-disable-line react-hooks/exhaustive-deps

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
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <h2 style={{ fontSize: 20, fontWeight: 600, color: '#FFFFFF', letterSpacing: -0.3 }}>Today</h2>
          {calendarConnected && calendarEvents.length > 0 && (
            <span style={{
              fontSize: 10, fontFamily: 'var(--font-mono)', color: '#4285F4',
              background: 'rgba(66,133,244,0.1)', padding: '2px 6px', borderRadius: 4,
            }}>
              {calendarEvents.length} event{calendarEvents.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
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
                  background: isPast ? '#444444' : item.tag === 'CALENDAR' ? '#4285F4' : item.active ? '#FFFFFF' : '#1A1A1A',
                  transition: 'all 0.3s',
                  boxShadow: item.tag === 'CALENDAR' && item.active ? '0 0 8px rgba(66,133,244,0.5)' : 'none',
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
                  {item.endTime && (
                    <div style={{ fontSize: 11, color: '#666', fontFamily: 'var(--font-mono)', marginBottom: 4 }}>
                      {item.time} – {item.endTime}
                    </div>
                  )}
                  {item.location && (
                    <div style={{ fontSize: 12, color: '#4285F4', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 10 }}>📍</span> {item.location}
                    </div>
                  )}
                  {item.description && !item.location && (
                    <div style={{
                      fontSize: 13, color: '#888888', lineHeight: 1.5,
                      maxHeight: isExpanded ? 200 : 40, overflow: 'hidden',
                      transition: 'max-height 0.3s ease',
                    }}>
                      {item.description}
                    </div>
                  )}
                  {item.active && item.tag !== 'CALENDAR' && (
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

import { useState, useEffect, useCallback, useRef } from 'react'
import type { Exercise } from '../types'
import { chatJSON, isAIAvailable } from '../services/ai'

interface Props {
  exercises: Exercise[]
  onAdd: (id: string) => void
  onClose: () => void
}

/* ── Fuzzy match helper ── */
function fuzzyMatch(query: string, exercises: Exercise[]): Exercise[] {
  const q = query.toLowerCase().trim()
  if (!q) return []
  return exercises
    .map(e => {
      const name = e.name.toLowerCase()
      const cats = e.muscleGroups.join(' ').toLowerCase()
      const equip = e.equipment.toLowerCase()
      let score = 0
      if (name === q) score = 100
      else if (name.startsWith(q)) score = 80
      else if (name.includes(q)) score = 60
      else if (cats.includes(q)) score = 40
      else if (equip.includes(q)) score = 20
      // Word-level partial match
      else {
        const words = q.split(/\s+/)
        const matched = words.filter(w => name.includes(w) || cats.includes(w) || equip.includes(w))
        if (matched.length > 0) score = (matched.length / words.length) * 50
      }
      return { exercise: e, score }
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(r => r.exercise)
}

/* ── SpeechRecognition types ── */
interface SpeechRecognitionInstance {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  onresult: ((e: any) => void) | null
  onerror: ((e: Event & { error: string }) => void) | null
  onend: (() => void) | null
}

declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

export default function VoiceExerciseSearch({ exercises, onAdd, onClose }: Props) {
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [matches, setMatches] = useState<Exercise[]>([])
  const [aiSearching, setAiSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pulse, setPulse] = useState(0)
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const aiSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  /* pulse animation */
  useEffect(() => {
    if (!listening) return
    const id = setInterval(() => setPulse(p => (p + 1) % 360), 30)
    return () => clearInterval(id)
  }, [listening])

  /* update matches when transcript changes — instant fuzzy + delayed AI */
  useEffect(() => {
    if (!transcript) return
    // Instant local fuzzy match
    setMatches(fuzzyMatch(transcript, exercises))

    // Debounced AI match (waits for speech to settle)
    if (aiSearchTimer.current) clearTimeout(aiSearchTimer.current)
    if (!isAIAvailable()) return

    aiSearchTimer.current = setTimeout(() => {
      setAiSearching(true)
      const catalog = exercises.map(e => `${e.id}: ${e.name} (${e.muscleGroups.join(', ')}, ${e.equipment})`).join('\n')
      chatJSON<{ ids: string[] }>(
        'You are an exercise matching system. Given a voice query and exercise catalog, return the IDs of the best matching exercises ranked by relevance. Consider synonyms, slang, partial descriptions, and equipment references. Return JSON: { "ids": ["ex1", "ex2", ...] }',
        `Voice query: "${transcript}"\n\nExercise catalog:\n${catalog}`,
        { ids: [] },
        { maxTokens: 150, temperature: 0.2 },
      ).then(result => {
        if (result.ids.length > 0) {
          const aiMatches = result.ids
            .map(id => exercises.find(e => e.id === id))
            .filter((e): e is Exercise => !!e)
          if (aiMatches.length > 0) setMatches(aiMatches)
        }
      }).finally(() => setAiSearching(false))
    }, 600)

    return () => { if (aiSearchTimer.current) clearTimeout(aiSearchTimer.current) }
  }, [transcript, exercises])

  const startListening = useCallback(() => {
    const SRConstructor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SRConstructor) {
      setError('Speech recognition not supported in this browser. Try Chrome.')
      return
    }

    const recognition = new SRConstructor() as unknown as SpeechRecognitionInstance
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (e: any) => {
      let interim = ''
      let final = ''
      for (let i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          final += e.results[i][0].transcript
        } else {
          interim += e.results[i][0].transcript
        }
      }
      setTranscript(final || interim)
    }

    recognition.onerror = (e: Event & { error: string }) => {
      if (e.error === 'no-speech') {
        setError('No speech detected. Tap the mic to try again.')
      } else if (e.error === 'not-allowed') {
        setError('Microphone access denied. Check browser permissions.')
      } else {
        setError(`Error: ${e.error}`)
      }
      setListening(false)
    }

    recognition.onend = () => {
      setListening(false)
    }

    recognitionRef.current = recognition
    setError(null)
    setTranscript('')
    setMatches([])
    setListening(true)
    recognition.start()
  }, [])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    setListening(false)
  }, [])

  /* auto-start on mount */
  useEffect(() => {
    const timer = setTimeout(startListening, 400)
    return () => {
      clearTimeout(timer)
      recognitionRef.current?.stop()
    }
  }, [startListening])

  const ringColor = listening ? `hsl(${pulse}, 70%, 55%)` : '#333'

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 60, background: '#000',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
    }}>
      {/* Header */}
      <div style={{
        width: '100%', maxWidth: 480, padding: '16px 20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFF' }}>
          VOICE SEARCH
        </span>
        <button type="button" onClick={onClose} style={{
          background: 'none', border: 'none', color: '#888', fontSize: 22, cursor: 'pointer',
        }}>✕</button>
      </div>

      {/* Mic ring */}
      <div style={{
        marginTop: 40, width: 140, height: 140, borderRadius: '50%',
        border: `3px solid ${ringColor}`,
        boxShadow: listening ? `0 0 30px ${ringColor}40, 0 0 60px ${ringColor}20` : 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', transition: 'all 0.3s',
      }} onClick={listening ? stopListening : startListening}>
        <span style={{ fontSize: 48 }}>{listening ? '🎙️' : '🎤'}</span>
      </div>

      {/* Status */}
      <div style={{
        marginTop: 16, fontFamily: 'var(--font-mono)', fontSize: 12,
        color: listening ? '#22C55E' : '#555',
      }}>
        {listening ? 'Listening...' : error ? '' : 'Tap mic to speak'}
      </div>

      {/* Error */}
      {error && (
        <div style={{
          marginTop: 12, fontFamily: 'var(--font-mono)', fontSize: 11,
          color: '#E5383B', textAlign: 'center', padding: '0 30px',
        }}>{error}</div>
      )}

      {/* Transcript */}
      {transcript && (
        <div style={{
          marginTop: 24, padding: '10px 20px', background: '#111',
          borderRadius: 10, border: '1px solid #222', maxWidth: 340,
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', marginBottom: 4, letterSpacing: 1 }}>HEARD</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: '#FFF' }}>"{transcript}"</div>
        </div>
      )}

      {/* Results */}
      <div style={{ width: '100%', maxWidth: 480, padding: '0 20px', marginTop: 20, flex: 1, overflowY: 'auto' }}>
        {matches.length > 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#555', letterSpacing: 1, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            MATCHES
            {aiSearching && <span style={{ fontSize: 10, color: '#2563EB' }}>refining with AI...</span>}
          </div>
        )}
        {matches.map(e => (
          <div key={e.id} onClick={() => onAdd(e.id)} style={{
            padding: '14px 0', borderBottom: '1px solid #111', cursor: 'pointer',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#FFF' }}>{e.name}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>
                {e.muscleGroups.join(' · ')} · {e.equipment}
              </div>
            </div>
            <span style={{
              width: 28, height: 28, borderRadius: 8,
              background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#22C55E', fontSize: 16,
            }}>+</span>
          </div>
        ))}

        {transcript && matches.length === 0 && !listening && (
          <div style={{
            textAlign: 'center', padding: '30px 0',
            fontFamily: 'var(--font-mono)', fontSize: 12, color: '#444',
          }}>
            No exercises match "{transcript}"<br />
            <span style={{ fontSize: 10, color: '#333' }}>Try saying the exercise name clearly</span>
          </div>
        )}
      </div>

      {/* Manual search fallback */}
      <div style={{
        width: '100%', maxWidth: 480, padding: '12px 20px 30px',
        borderTop: '1px solid #111',
      }}>
        <input
          type="text"
          placeholder="Or type to search..."
          value={transcript}
          onChange={e => { setTranscript(e.target.value); setListening(false); recognitionRef.current?.stop() }}
          style={{
            width: '100%', padding: '12px 16px', background: '#0C0C0C',
            border: '1px solid #1A1A1A', borderRadius: 10, color: '#FFF',
            fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>
    </div>
  )
}

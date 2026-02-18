import { useState, useRef, useEffect, useCallback } from 'react'
import type { Exercise } from '../types'
import { analyzeImageAI, isAIAvailable } from '../services/ai'
import SmartCameraOverlay from './SmartCameraOverlay'

interface Props {
  exercises: Exercise[]
  onAdd: (id: string) => void
  onClose: () => void
}

/* ── Equipment / exercise keyword map for image "analysis" ── */
const EQUIPMENT_KEYWORDS: Record<string, string[]> = {
  barbell: ['squat', 'deadlift', 'bench press', 'overhead press', 'barbell row', 'incline bench'],
  dumbbell: ['dumbbell curl', 'dumbbell'],
  cable: ['tricep pushdown', 'cable'],
  machine: ['leg press', 'leg curl', 'calf raise'],
  pullup: ['pull-up'],
  bench: ['bench press', 'incline bench'],
  rack: ['squat', 'overhead press'],
  leg: ['squat', 'leg press', 'leg curl', 'calf raise', 'deadlift'],
}

/* Match exercises using detected equipment keywords */
function matchFromLabels(labels: string[], exercises: Exercise[]): Exercise[] {
  const scored = exercises.map(e => {
    let score = 0
    const nameLower = e.name.toLowerCase()
    const equipLower = e.equipment.toLowerCase()
    const muscles = e.muscleGroups.join(' ').toLowerCase()

    for (const label of labels) {
      const l = label.toLowerCase()
      if (nameLower.includes(l)) score += 10
      if (equipLower.includes(l)) score += 8
      if (muscles.includes(l)) score += 5
      // Check our keyword map
      const mapped = EQUIPMENT_KEYWORDS[l]
      if (mapped && mapped.some(k => nameLower.includes(k))) score += 7
    }
    return { exercise: e, score }
  })

  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(s => s.exercise)
}

/* Image analysis — uses GPT-4o Vision when available, falls back to mock */
async function analyzeImage(imageUrl: string): Promise<{ labels: string[]; confidence: number }> {
  if (isAIAvailable()) {
    try {
      const result = await analyzeImageAI(
        imageUrl,
        'Identify the gym equipment, exercise machines, and any exercises being performed in this image. Return a JSON object with two fields: "labels" (array of lowercase keywords like "barbell", "squat rack", "dumbbell", "cable machine", "bench", "leg press") and "confidence" (number 0-1). Focus on equipment identification.',
      )
      // Try to parse JSON from the response
      const jsonMatch = result.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        if (Array.isArray(parsed.labels) && parsed.labels.length > 0) {
          return { labels: parsed.labels, confidence: parsed.confidence ?? 0.9 }
        }
      }
      // If structured parse fails, extract keywords from natural language
      const keywords = result.toLowerCase().split(/[\s,;.]+/).filter(w =>
        ['barbell', 'dumbbell', 'cable', 'machine', 'rack', 'bench', 'pullup', 'leg', 'press', 'squat', 'weights', 'gym', 'plate', 'kettlebell', 'band', 'smith'].includes(w)
      )
      if (keywords.length > 0) return { labels: [...new Set(keywords)], confidence: 0.8 }
    } catch (err) {
      console.warn('[AI] Image analysis failed, using mock:', err)
    }
  }

  // Mock fallback
  const allLabels = [
    ['barbell', 'rack', 'weights', 'gym'],
    ['dumbbell', 'bench', 'weights'],
    ['cable', 'machine', 'gym'],
    ['machine', 'leg', 'press', 'gym'],
    ['pullup', 'bar', 'bodyweight'],
    ['bench', 'barbell', 'chest'],
  ]
  const picked = allLabels[Math.floor(Math.random() * allLabels.length)]
  return { labels: picked, confidence: 0.82 + Math.random() * 0.15 }
}

export default function PictureExerciseSearch({ exercises, onAdd, onClose }: Props) {
  const [mode, setMode] = useState<'choose' | 'camera' | 'analyzing' | 'results'>('choose')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [matches, setMatches] = useState<Exercise[]>([])
  const [labels, setLabels] = useState<string[]>([])
  const [confidence, setConfidence] = useState(0)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  /* Clean up camera on unmount */
  useEffect(() => {
    return () => {
      cameraStream?.getTracks().forEach(t => t.stop())
    }
  }, [cameraStream])

  const openCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      setCameraStream(stream)
      setMode('camera')
      // Set video source after state update
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }
      }, 100)
    } catch {
      alert('Camera access denied. Check browser permissions.')
    }
  }, [])

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx?.drawImage(video, 0, 0)
    const url = canvas.toDataURL('image/jpeg', 0.85)
    setImageUrl(url)

    // Stop camera
    cameraStream?.getTracks().forEach(t => t.stop())
    setCameraStream(null)

    processImage(url)
  }, [cameraStream])

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const url = ev.target?.result as string
      setImageUrl(url)
      processImage(url)
    }
    reader.readAsDataURL(file)
  }

  const processImage = async (url: string) => {
    setMode('analyzing')
    const result = await analyzeImage(url)
    setLabels(result.labels)
    setConfidence(result.confidence)
    setMatches(matchFromLabels(result.labels, exercises))
    setMode('results')
  }

  const reset = () => {
    setImageUrl(null)
    setMatches([])
    setLabels([])
    setMode('choose')
    cameraStream?.getTracks().forEach(t => t.stop())
    setCameraStream(null)
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 60, background: '#000',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Header */}
      <div style={{
        width: '100%', maxWidth: 480, margin: '0 auto', padding: '16px 20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13, letterSpacing: 2, color: mode === 'analyzing' ? '#E5383B' : mode === 'results' ? '#22C55E' : '#FFF' }}>
          {mode === 'camera' ? 'EQUIPMENT SCAN' : mode === 'analyzing' ? 'SCANNING...' : mode === 'results' ? 'SCAN COMPLETE' : 'SMART LENS'}
        </span>
        <button type="button" onClick={onClose} style={{
          background: 'none', border: 'none', color: '#888', fontSize: 22, cursor: 'pointer',
        }}>✕</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', maxWidth: 480, margin: '0 auto', width: '100%' }}>

        {/* ── Choose / Camera / Analyzing — Smart Overlay ── */}
        {(mode === 'choose' || mode === 'camera' || mode === 'analyzing') && (
          <div style={{ padding: '0 0' }}>
            {mode === 'choose' ? (
              /* Initial choose screen */
              <div style={{ padding: '20px' }}>
                <div style={{ height: 320, borderRadius: 14, overflow: 'hidden', marginBottom: 16 }}>
                  <SmartCameraOverlay
                    mode="exercise"
                    status="idle"
                    onCapture={openCamera}
                  >
                    <div style={{
                      width: '100%', height: '100%', background: '#080808',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 42, marginBottom: 8, opacity: 0.3 }}>📸</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#333', letterSpacing: 1 }}>
                          TAP TRIGGER TO ACTIVATE
                        </div>
                      </div>
                    </div>
                  </SmartCameraOverlay>
                </div>
                <button type="button" onClick={() => fileInputRef.current?.click()} style={{
                  width: '100%', padding: '12px 0', borderRadius: 10,
                  background: '#0C0C0C', border: '1px solid #1A1A1A', color: '#888',
                  fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}>
                  <span>🖼️</span> Or Upload Photo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </div>
            ) : (
              /* Camera live / analyzing with overlay */
              <div style={{ padding: '0 20px' }}>
                <div style={{ height: 400, borderRadius: 14, overflow: 'hidden' }}>
                  <SmartCameraOverlay
                    mode="exercise"
                    status={mode === 'analyzing' ? 'scanning' : 'idle'}
                    detectionLabel={labels.length > 0 ? labels.join(', ') : undefined}
                    onCapture={capturePhoto}
                    onRetake={reset}
                  >
                    {mode === 'camera' ? (
                      <>
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                      </>
                    ) : imageUrl ? (
                      <img src={imageUrl} alt="Captured" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : null}
                  </SmartCameraOverlay>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Results ── */}
        {mode === 'results' && (
          <div style={{ padding: '0 20px' }}>
            {/* Detected summary with thumbnail */}
            {imageUrl && (
              <div style={{
                display: 'flex', gap: 14, marginBottom: 16, alignItems: 'flex-start',
                padding: 12, borderRadius: 12,
                background: '#0C0C0C', border: '1px solid rgba(34,197,94,0.2)',
              }}>
                <img src={imageUrl} alt="Captured" style={{
                  width: 64, height: 64, borderRadius: 10, objectFit: 'cover',
                  border: '1px solid #1A1A1A',
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#22C55E', letterSpacing: 1.5, marginBottom: 4 }}>
                    TARGET ACQUIRED
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 4 }}>
                    {labels.map(l => (
                      <span key={l} style={{
                        padding: '2px 7px', borderRadius: 4, background: 'rgba(34,197,94,0.1)',
                        border: '1px solid rgba(34,197,94,0.2)', fontFamily: 'var(--font-mono)',
                        fontSize: 9, color: '#22C55E', textTransform: 'uppercase',
                      }}>{l}</span>
                    ))}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#333' }}>
                    CONFIDENCE: {Math.round(confidence * 100)}%
                  </div>
                </div>
              </div>
            )}

            {/* Matched exercises */}
            {matches.length > 0 ? (
              <>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#444', letterSpacing: 1.5, marginBottom: 8 }}>
                  MATCHED EXERCISES — {matches.length} FOUND
                </div>
                {matches.map(e => (
                  <div key={e.id} onClick={() => onAdd(e.id)} style={{
                    padding: '12px 0', borderBottom: '1px solid #111', cursor: 'pointer',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#FFF' }}>{e.name}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444' }}>
                        {e.muscleGroups.join(' · ')} · {e.equipment}
                      </div>
                    </div>
                    <span style={{
                      width: 28, height: 28, borderRadius: 6,
                      background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#22C55E', fontSize: 16, fontWeight: 600,
                    }}>+</span>
                  </div>
                ))}
              </>
            ) : (
              <div style={{
                textAlign: 'center', padding: '30px 0',
                fontFamily: 'var(--font-mono)', fontSize: 11, color: '#E5383B',
              }}>
                NO MATCH — TRY ANOTHER ANGLE<br />
                <span style={{ fontSize: 10, color: '#333', fontWeight: 400 }}>Get closer to the equipment for a clearer scan.</span>
              </div>
            )}

            {/* Retry */}
            <button type="button" onClick={reset} style={{
              width: '100%', padding: '12px 0', borderRadius: 10, marginTop: 16,
              background: '#0C0C0C', border: '1px solid #1A1A1A', color: '#666',
              fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, cursor: 'pointer',
              letterSpacing: 1,
            }}>SCAN AGAIN</button>
          </div>
        )}
      </div>
    </div>
  )
}

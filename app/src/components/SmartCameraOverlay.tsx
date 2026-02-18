import { ReactNode, useEffect, useState } from 'react'

interface SmartCameraOverlayProps {
  mode: 'food' | 'exercise'
  status: 'idle' | 'scanning' | 'detected' | 'error'
  detectionLabel?: string
  onCapture: () => void
  onRetake?: () => void
  children?: ReactNode
}

const SCAN_LABELS = {
  food: { idle: 'MACRO SCAN READY', scanning: 'ANALYZING TARGET...', detected: 'TARGET ACQUIRED', error: 'NO TARGET — RETRY' },
  exercise: { idle: 'EQUIPMENT SCAN READY', scanning: 'IDENTIFYING...', detected: 'DETECTED', error: 'NO MATCH — RETRY' },
}

const MODE_TITLES = { food: 'FOOD SCAN', exercise: 'EQUIPMENT SCAN' }

export default function SmartCameraOverlay({
  mode, status, detectionLabel, onCapture, onRetake, children,
}: SmartCameraOverlayProps) {
  const [clock, setClock] = useState('')
  const [scanY, setScanY] = useState(0)

  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setClock(`${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (status === 'detected' || status === 'error') return
    const speed = status === 'scanning' ? 10 : 18
    let y = 0
    const id = setInterval(() => {
      y = (y + 1.2) % 100
      setScanY(y)
    }, speed)
    return () => clearInterval(id)
  }, [status])

  const isActive = status === 'scanning'
  const isDone = status === 'detected'
  const isErr = status === 'error'
  const accent = isActive ? '#E5383B' : isDone ? '#22C55E' : isErr ? '#E5383B' : '#22C55E'
  const label = SCAN_LABELS[mode][status]

  const BK = 30

  const cornerBracket = (rotate: number) => (
    <svg width={BK} height={BK} viewBox={`0 0 ${BK} ${BK}`} style={{
      filter: (isActive || isDone) ? `drop-shadow(0 0 6px ${accent}88)` : 'none',
      transform: `rotate(${rotate}deg)`,
      transition: 'filter 0.3s',
    }}>
      <path d={`M2 ${BK} L2 2 L${BK} 2`} fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#000', borderRadius: 14 }}>
      <style>{`
        @keyframes scoPulse { 0%,100%{opacity:.6} 50%{opacity:1} }
        @keyframes scoBracketPulse { 0%,100%{opacity:.7;transform:scale(1)} 50%{opacity:1;transform:scale(1.05)} }
        @keyframes scoBracketLock { 0%{transform:scale(1.05)} 50%{transform:scale(.96)} 100%{transform:scale(1)} }
        @keyframes scoSpin { from{transform:translate(-50%,-50%) rotate(0)} to{transform:translate(-50%,-50%) rotate(360deg)} }
        @keyframes scoSlideUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes scoFlicker { 0%,94%,100%{opacity:1} 95%{opacity:.3} 97%{opacity:1} 98%{opacity:.5} }
        @keyframes scoShake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-4px)} 40%{transform:translateX(4px)} 60%{transform:translateX(-2px)} 80%{transform:translateX(2px)} }
        @keyframes scoTriggerGlowGreen {
          0%,100%{box-shadow:0 0 8px rgba(34,197,94,.25),inset 0 0 6px rgba(34,197,94,.1)}
          50%{box-shadow:0 0 20px rgba(34,197,94,.5),inset 0 0 12px rgba(34,197,94,.2)}
        }
        @keyframes scoTriggerGlowRed {
          0%,100%{box-shadow:0 0 8px rgba(229,56,59,.25),inset 0 0 6px rgba(229,56,59,.1)}
          50%{box-shadow:0 0 20px rgba(229,56,59,.5),inset 0 0 12px rgba(229,56,59,.2)}
        }
        @keyframes scoSpinSimple { from{transform:rotate(0)} to{transform:rotate(360deg)} }
      `}</style>

      {/* Video / image content */}
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        {children}
      </div>

      {/* ── Full overlay layer ── */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        display: 'flex', flexDirection: 'column',
      }}>

        {/* ── Top Status Bar ── */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '10px 14px',
          background: 'linear-gradient(180deg, rgba(0,0,0,.75) 0%, transparent 100%)',
          animation: 'scoFlicker 5s ease-in-out infinite',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%', background: accent,
              boxShadow: `0 0 6px ${accent}`,
              animation: isActive ? 'scoPulse .6s ease infinite' : 'scoPulse 2s ease infinite',
            }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, color: accent, letterSpacing: 2 }}>
              {MODE_TITLES[mode]}
            </span>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(34,197,94,.5)', letterSpacing: 1 }}>
            {clock}
          </span>
          <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end' }}>
            {[4, 7, 10, 13, 16].map((h, i) => (
              <div key={i} style={{
                width: 3, height: h, borderRadius: 1,
                background: i < 4 ? '#22C55E' : '#333',
                opacity: 0.7,
              }} />
            ))}
          </div>
        </div>

        {/* ── Viewfinder Area ── */}
        <div style={{ flex: 1, position: 'relative' }}>

          {/* Grid overlay — rule of thirds */}
          <div style={{ position: 'absolute', inset: 0, opacity: 0.05, pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', left: '33.33%', top: 0, bottom: 0, width: 1, background: '#22C55E' }} />
            <div style={{ position: 'absolute', left: '66.66%', top: 0, bottom: 0, width: 1, background: '#22C55E' }} />
            <div style={{ position: 'absolute', top: '33.33%', left: 0, right: 0, height: 1, background: '#22C55E' }} />
            <div style={{ position: 'absolute', top: '66.66%', left: 0, right: 0, height: 1, background: '#22C55E' }} />
          </div>

          {/* Scan line */}
          {(status === 'idle' || status === 'scanning') && (
            <div style={{
              position: 'absolute', left: '8%', right: '8%',
              top: `${scanY}%`, height: isActive ? 2.5 : 1.5,
              background: `linear-gradient(90deg, transparent 0%, ${accent}55 20%, ${accent} 50%, ${accent}55 80%, transparent 100%)`,
              boxShadow: `0 0 14px ${accent}55, 0 0 40px ${accent}22`,
              opacity: isActive ? 0.9 : 0.6,
            }} />
          )}

          {/* Corner brackets */}
          <div style={{
            position: 'absolute', inset: '10% 8%',
            animation: isDone ? 'scoBracketLock .4s ease-out forwards' : isErr ? 'scoShake .4s ease' : 'scoBracketPulse 2.5s ease-in-out infinite',
            transition: 'inset 0.3s',
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0 }}>{cornerBracket(0)}</div>
            <div style={{ position: 'absolute', top: 0, right: 0 }}>{cornerBracket(90)}</div>
            <div style={{ position: 'absolute', bottom: 0, right: 0 }}>{cornerBracket(180)}</div>
            <div style={{ position: 'absolute', bottom: 0, left: 0 }}>{cornerBracket(270)}</div>
          </div>

          {/* Center reticle */}
          <div style={{
            position: 'absolute', top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
            width: 44, height: 44, opacity: isDone ? 0 : 1, transition: 'opacity .3s',
          }}>
            <svg width="44" height="44" viewBox="0 0 44 44" style={{
              position: 'absolute', top: '50%', left: '50%',
              animation: isActive ? 'scoSpin 1.2s linear infinite' : 'scoSpin 10s linear infinite',
            }}>
              <circle cx="22" cy="22" r="18" fill="none" stroke={accent} strokeWidth="1"
                strokeDasharray="8 8" opacity="0.5" />
            </svg>
            {/* Crosshair */}
            <div style={{ position: 'absolute', top: '50%', left: '10%', right: '10%', height: 1, background: `${accent}33` }} />
            <div style={{ position: 'absolute', left: '50%', top: '10%', bottom: '10%', width: 1, background: `${accent}33` }} />
            <div style={{
              position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              width: 4, height: 4, borderRadius: '50%', background: accent,
              boxShadow: `0 0 8px ${accent}`,
            }} />
          </div>

          {/* Detection zone dashed rect */}
          {isActive && (
            <div style={{
              position: 'absolute', inset: '16% 14%',
              border: `1.5px dashed ${accent}44`,
              borderRadius: 10,
              animation: 'scoPulse .8s ease infinite',
            }} />
          )}

          {/* Detected flash overlay */}
          {isDone && (
            <div style={{
              position: 'absolute', inset: 0,
              background: 'rgba(34,197,94,0.06)',
              animation: 'scoSlideUp .2s ease-out',
              pointerEvents: 'none',
            }} />
          )}
        </div>

        {/* ── Bottom Data Readout ── */}
        <div style={{
          background: 'linear-gradient(0deg, rgba(0,0,0,.88) 0%, rgba(0,0,0,.55) 60%, transparent 100%)',
          padding: '24px 16px 12px', pointerEvents: 'auto',
        }}>

          {/* Status label */}
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700,
            letterSpacing: 2, color: accent, marginBottom: 8, textAlign: 'center',
            animation: isActive ? 'scoPulse .7s ease infinite' : isErr ? 'scoShake .4s ease' : 'none',
          }}>
            {label}
          </div>

          {/* Detection result */}
          {isDone && detectionLabel && (
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700,
              color: '#FFFFFF', textAlign: 'center', marginBottom: 10,
              padding: '8px 14px', borderRadius: 8,
              background: 'rgba(34,197,94,.08)', border: '1px solid rgba(34,197,94,.3)',
              animation: 'scoSlideUp .3s ease-out',
            }}>
              {detectionLabel}
            </div>
          )}

          {/* Error message */}
          {isErr && (
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E5383B',
              textAlign: 'center', marginBottom: 10,
              animation: 'scoShake .4s ease',
            }}>
              Could not identify. Try a clearer shot.
            </div>
          )}

          {/* Tactical trigger button */}
          {(status === 'idle' || status === 'error') && (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 2, paddingBottom: 2 }}>
              <div
                onClick={onCapture}
                style={{
                  width: 62, height: 62, borderRadius: 6,
                  border: `2px solid ${accent}`,
                  background: `${accent}08`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer',
                  animation: isErr ? 'scoTriggerGlowRed 2s ease-in-out infinite' : 'scoTriggerGlowGreen 2s ease-in-out infinite',
                  transition: 'transform .1s',
                }}
                onMouseDown={e => { e.currentTarget.style.transform = 'scale(0.9)' }}
                onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)' }}
                onTouchStart={e => { e.currentTarget.style.transform = 'scale(0.9)' }}
                onTouchEnd={e => { e.currentTarget.style.transform = 'scale(1)' }}
              >
                <svg width="34" height="34" viewBox="0 0 36 36">
                  <polygon
                    points="18,2 32,10 32,26 18,34 4,26 4,10"
                    fill={`${accent}15`} stroke={accent} strokeWidth="1.5"
                  />
                  <circle cx="18" cy="18" r="5" fill={accent} opacity="0.5" />
                </svg>
              </div>
            </div>
          )}

          {/* Scanning spinner */}
          {isActive && (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 4, paddingBottom: 2 }}>
              <svg width="44" height="44" viewBox="0 0 48 48" style={{ animation: 'scoSpinSimple 1s linear infinite' }}>
                <circle cx="24" cy="24" r="19" fill="none" stroke="#1A1A1A" strokeWidth="2.5" />
                <circle cx="24" cy="24" r="19" fill="none" stroke="#E5383B" strokeWidth="2.5"
                  strokeDasharray="120" strokeDashoffset="85" strokeLinecap="round" />
              </svg>
            </div>
          )}

          {/* Retake when detected */}
          {isDone && onRetake && (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 6 }}>
              <div
                onClick={onRetake}
                style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
                  color: '#666', padding: '7px 20px', borderRadius: 6,
                  border: '1px solid #222', cursor: 'pointer',
                  background: 'rgba(255,255,255,.02)', letterSpacing: 1,
                }}
              >
                RETAKE
              </div>
            </div>
          )}

          {/* System readout footer */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', marginTop: 10,
            fontFamily: 'var(--font-mono)', fontSize: 8, color: '#282828', letterSpacing: 1,
          }}>
            <span>SYS:{isActive ? 'PROC' : isDone ? 'OK' : 'STBY'}</span>
            <span>1280×720</span>
            <span>AI:{isActive ? 'RUN' : 'RDY'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

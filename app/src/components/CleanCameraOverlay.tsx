import { ReactNode } from 'react'

interface CleanCameraOverlayProps {
  status: 'idle' | 'scanning' | 'detected' | 'error'
  detectionLabel?: string
  onCapture: () => void
  onRetake?: () => void
  onModeChange?: (mode: 'photo' | 'barcode' | 'search') => void
  activeMode?: 'photo' | 'barcode' | 'search'
  /** Modes to show in the tab bar. Omit barcode to hide until implemented. */
  modes?: ('photo' | 'barcode' | 'search')[]
  children?: ReactNode
}

export default function CleanCameraOverlay({
  status, detectionLabel, onCapture, onRetake, onModeChange, activeMode = 'photo', modes = ['photo', 'barcode', 'search'], children,
}: CleanCameraOverlayProps) {
  const isScanning = status === 'scanning'
  const isDone = status === 'detected'
  const isErr = status === 'error'

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#000' }}>
      <style>{`
        @keyframes ccoViewfinderPulse {
          0%,100% { transform: translate(-50%,-50%) scale(1); border-color: rgba(255,255,255,0.08); }
          50% { transform: translate(-50%,-50%) scale(1.005); border-color: rgba(255,255,255,0.12); }
        }
        @keyframes ccoViewfinderBright {
          0% { border-color: rgba(255,255,255,0.08); }
          30% { border-color: rgba(255,255,255,0.25); }
          100% { border-color: rgba(255,255,255,0.08); }
        }
        @keyframes ccoRingSpin { from { transform: rotate(0) } to { transform: rotate(360deg) } }
        @keyframes ccoPanelSlideUp {
          from { transform: translateY(40px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes ccoCheckPop {
          0% { transform: scale(0); opacity: 0; }
          60% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes ccoBarcodeLine {
          0%,100% { top: 10%; }
          50% { top: 88%; }
        }
        @keyframes ccoDotPulse {
          0%,100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.5); opacity: 0; }
        }
      `}</style>

      {/* Camera / image content */}
      <div style={{ width: '100%', height: '100%', position: 'relative' }}>
        {children}
      </div>

      {/* Overlay */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', flexDirection: 'column' }}>

        {/* Top bar */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '14px 16px',
          background: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, transparent 100%)',
          pointerEvents: 'auto',
        }}>
          {/* Close placeholder - parent handles this */}
          <div style={{ width: 32 }} />
          {isDone && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.3)', letterSpacing: 1 }}>
              {detectionLabel ? 'IDENTIFIED' : 'PROCESSING'}
            </span>
          )}
          <div style={{ width: 32 }} />
        </div>

        {/* Center area */}
        <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

          {/* Viewfinder rectangle - photo mode */}
          {activeMode === 'photo' && !isDone && (
            <div style={{
              position: 'absolute', top: '50%', left: '50%',
              width: 260, height: 260, borderRadius: 24,
              border: '1.5px solid rgba(255,255,255,0.08)',
              animation: isScanning ? 'ccoViewfinderBright 1.2s ease infinite' : 'ccoViewfinderPulse 2.5s ease-in-out infinite',
            }}>
              {/* Loading spinner at center */}
              {isScanning && (
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" style={{ animation: 'ccoRingSpin 1s linear infinite' }}>
                    <circle cx="12" cy="12" r="10" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
                    <circle cx="12" cy="12" r="10" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5"
                      strokeDasharray="63" strokeDashoffset="48" strokeLinecap="round" />
                  </svg>
                </div>
              )}
            </div>
          )}

          {/* Barcode scan frame */}
          {activeMode === 'barcode' && !isDone && (
            <div style={{
              width: 260, height: 120, borderRadius: 16,
              border: '1.5px solid rgba(255,255,255,0.1)',
              position: 'relative', overflow: 'hidden',
            }}>
              <div style={{
                position: 'absolute', left: '5%', right: '5%', height: 1.5,
                background: 'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.5) 50%, transparent 95%)',
                animation: 'ccoBarcodeLine 2s ease-in-out infinite',
              }} />
            </div>
          )}

          {/* Detected checkmark */}
          {isDone && (
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'rgba(255,255,255,0.04)',
              border: '1.5px solid rgba(255,255,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'ccoCheckPop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            }}>
              <span style={{ fontSize: 28, color: 'rgba(255,255,255,0.85)' }}>✓</span>
            </div>
          )}

          {/* Barcode helper text */}
          {activeMode === 'barcode' && !isDone && (
            <div style={{
              position: 'absolute', top: 'calc(50% + 80px)',
              fontSize: 12, color: 'rgba(255,255,255,0.25)', textAlign: 'center',
            }}>Align barcode within frame</div>
          )}
        </div>

        {/* Bottom frosted panel */}
        <div style={{
          background: 'rgba(10,10,10,0.88)',
          backdropFilter: 'blur(40px)', WebkitBackdropFilter: 'blur(40px)',
          borderTop: '1px solid rgba(255,255,255,0.04)',
          padding: '24px 24px 36px',
          pointerEvents: 'auto',
          animation: isDone ? 'ccoPanelSlideUp 0.35s ease-out' : 'none',
        }}>

          {/* Hint text */}
          {!isDone && !isErr && (
            <div style={{
              textAlign: 'center', marginBottom: 20,
              fontSize: 15, fontWeight: 400, color: 'rgba(255,255,255,0.5)',
            }}>
              {isScanning
                ? 'Analyzing...'
                : activeMode === 'barcode' ? 'Scan any barcode or QR code' : 'Point at your meal'}
            </div>
          )}

          {/* Detection label */}
          {isDone && detectionLabel && (
            <div style={{
              textAlign: 'center', marginBottom: 16,
              fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.85)',
            }}>
              {detectionLabel}
            </div>
          )}

          {/* Error */}
          {isErr && (
            <div style={{
              textAlign: 'center', marginBottom: 16,
              fontSize: 13, color: 'rgba(255,255,255,0.4)',
            }}>
              Couldn't identify. Try again with a clearer shot.
            </div>
          )}

          {/* Shutter / retake row */}
          {!isDone ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 44, marginBottom: 20 }}>
              {/* Gallery placeholder */}
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                background: 'rgba(255,255,255,0.06)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="M21 15l-5-5L5 21" />
                </svg>
              </div>

              {/* Shutter */}
              <div
                onClick={isScanning ? undefined : onCapture}
                style={{
                  width: 72, height: 72, borderRadius: '50%',
                  border: '3px solid rgba(255,255,255,0.85)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: isScanning ? 'default' : 'pointer',
                  opacity: isScanning ? 0.4 : 1,
                  transition: 'opacity 0.2s, transform 0.1s',
                }}
                onMouseDown={e => { if (!isScanning) e.currentTarget.style.transform = 'scale(0.93)' }}
                onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)' }}
                onTouchStart={e => { if (!isScanning) e.currentTarget.style.transform = 'scale(0.93)' }}
                onTouchEnd={e => { e.currentTarget.style.transform = 'scale(1)' }}
              >
                {isScanning ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" style={{ animation: 'ccoRingSpin 1s linear infinite' }}>
                    <circle cx="12" cy="12" r="10" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                    <circle cx="12" cy="12" r="10" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2"
                      strokeDasharray="63" strokeDashoffset="48" strokeLinecap="round" />
                  </svg>
                ) : (
                  <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(255,255,255,0.9)' }} />
                )}
              </div>

              {/* History placeholder */}
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                background: 'rgba(255,255,255,0.06)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
            </div>
          ) : (
            onRetake && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                <div onClick={onRetake} style={{
                  padding: '10px 24px', borderRadius: 14,
                  background: 'rgba(255,255,255,0.06)', cursor: 'pointer',
                  fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.6)',
                }}>Retake</div>
              </div>
            )
          )}

          {/* Mode tabs */}
          {onModeChange && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 28 }}>
              {modes.map(m => (
                <div
                  key={m}
                  onClick={() => onModeChange(m)}
                  style={{
                    fontSize: 13, fontWeight: 500, cursor: 'pointer',
                    color: activeMode === m ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.25)',
                    borderBottom: activeMode === m ? '2px solid rgba(255,255,255,0.85)' : '2px solid transparent',
                    paddingBottom: 4, transition: 'all 0.2s',
                    textTransform: 'capitalize',
                  }}
                >{m}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

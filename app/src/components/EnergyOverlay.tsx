import { useActivityPulse } from '../contexts/ActivityPulse'

/**
 * EnergyOverlay — a full-screen ambient layer that responds to activity intensity.
 * 
 * At idle (0): completely invisible
 * At active (0.85+): subtle warm vignette + faint particle drift
 * 
 * Place this inside any screen wrapper to add the ambient feel.
 */
export default function EnergyOverlay() {
  const { intensity } = useActivityPulse()

  if (intensity < 0.1) return null

  return (
    <>
      {/* Warm vignette from top */}
      <div style={{
        position: 'fixed', top: 0, left: '50%', transform: 'translateX(-50%)',
        width: 430, height: 200,
        background: `radial-gradient(ellipse at 50% 0%, rgba(229,56,59,${(intensity * 0.06).toFixed(3)}) 0%, transparent 70%)`,
        pointerEvents: 'none', zIndex: 0,
        transition: 'opacity 1.5s ease',
        opacity: Math.min(1, intensity * 1.5),
      }} />

      {/* Bottom warm edge during peak activity */}
      {intensity > 0.6 && (
        <div style={{
          position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
          width: 430, height: 100,
          background: `radial-gradient(ellipse at 50% 100%, rgba(229,56,59,${(intensity * 0.03).toFixed(3)}) 0%, transparent 70%)`,
          pointerEvents: 'none', zIndex: 0,
          transition: 'opacity 1.5s ease',
          opacity: intensity > 0.7 ? 1 : 0,
        }} />
      )}

      {/* Side accent lines during active workout */}
      {intensity > 0.5 && (
        <>
          <div style={{
            position: 'fixed', top: 60, left: '50%', marginLeft: -215,
            width: 1, height: `${intensity * 60}%`,
            background: `linear-gradient(180deg, rgba(229,56,59,${(intensity * 0.12).toFixed(3)}) 0%, transparent 100%)`,
            pointerEvents: 'none', zIndex: 0,
            transition: 'height 2s ease, opacity 1s ease',
          }} />
          <div style={{
            position: 'fixed', top: 60, left: '50%', marginLeft: 214,
            width: 1, height: `${intensity * 60}%`,
            background: `linear-gradient(180deg, rgba(229,56,59,${(intensity * 0.12).toFixed(3)}) 0%, transparent 100%)`,
            pointerEvents: 'none', zIndex: 0,
            transition: 'height 2s ease, opacity 1s ease',
          }} />
        </>
      )}
    </>
  )
}

/**
 * useEnergyCardStyle — returns extra styles for cards that should glow during activity
 */
export function useEnergyCardStyle(): React.CSSProperties {
  const { intensity } = useActivityPulse()

  if (intensity < 0.3) return {}

  return {
    boxShadow: `0 0 ${Math.round(intensity * 8)}px rgba(229, 56, 59, ${(intensity * 0.08).toFixed(3)})`,
    borderColor: `rgba(229, 56, 59, ${(intensity * 0.12).toFixed(3)})`,
    transition: 'box-shadow 1s ease, border-color 1s ease',
  }
}

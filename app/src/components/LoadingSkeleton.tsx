import { useAppSelector } from '../store'

const pulseKeyframes = `
@keyframes skeletonPulse {
  0%, 100% { opacity: 0.04; }
  50% { opacity: 0.08; }
}
`

function SkeletonBar({ width = '100%', height = 14, radius = 8, style }: {
  width?: string | number; height?: number; radius?: number; style?: React.CSSProperties
}) {
  return (
    <div style={{
      width, height, borderRadius: radius,
      background: 'rgba(255,255,255,0.06)',
      animation: 'skeletonPulse 1.8s ease-in-out infinite',
      ...style,
    }} />
  )
}

export function LoadingSkeleton({ lines = 6 }: { lines?: number }) {
  return (
    <div style={{ padding: '20px 20px 40px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{pulseKeyframes}</style>
      <SkeletonBar width="45%" height={22} />
      <SkeletonBar width="100%" height={80} radius={16} />
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBar key={i} width={`${65 + Math.random() * 35}%`} height={14} />
      ))}
      <SkeletonBar width="100%" height={60} radius={14} />
      <SkeletonBar width="100%" height={60} radius={14} />
    </div>
  )
}

export function useIsHydrated(): boolean {
  return useAppSelector(s => s.ui.hydrated)
}

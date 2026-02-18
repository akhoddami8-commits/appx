/* ── Skeleton Loading Blocks ──
   Usage:
     <Skeleton width={120} height={16} />
     <Skeleton width="100%" height={48} radius={14} />
     <SkeletonCard />
*/

interface SkeletonProps {
  width?: number | string
  height?: number | string
  radius?: number
  style?: React.CSSProperties
}

export function Skeleton({ width = '100%', height = 16, radius = 8, style }: SkeletonProps) {
  return (
    <div
      className="skeleton"
      style={{
        width,
        height,
        borderRadius: radius,
        ...style,
      }}
    />
  )
}

export function SkeletonCard() {
  return (
    <div style={{
      background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
      padding: 16, marginBottom: 10,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <Skeleton width={40} height={40} radius={10} />
        <div style={{ flex: 1 }}>
          <Skeleton width="60%" height={14} style={{ marginBottom: 6 }} />
          <Skeleton width="40%" height={10} />
        </div>
      </div>
      <Skeleton width="100%" height={36} radius={10} />
    </div>
  )
}

export function SkeletonMetricRow() {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid #111' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Skeleton width={32} height={32} radius={8} />
        <div>
          <Skeleton width={80} height={12} style={{ marginBottom: 4 }} />
          <Skeleton width={50} height={10} />
        </div>
      </div>
      <Skeleton width={48} height={20} radius={6} />
    </div>
  )
}

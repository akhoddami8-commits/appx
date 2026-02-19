import { useNavigate, useLocation } from 'react-router-dom'
import { useAppSelector } from '../store'

export default function ScanLoggedScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { totalCal = 0, totalP = 0 } = (location.state || {}) as Record<string, number>
  const nutrition = useAppSelector(s => s.nutrition.today)
  const bodyScore = useAppSelector(s => s.recovery.bodyScore)

  const calPct = Math.min(100, Math.round((nutrition.caloriesEaten / nutrition.caloriesTarget) * 100))

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#000', zIndex: 100, animation: 'pageFadeIn 0.25s ease-out',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '40px 24px',
    }}>
      <style>{`
        @keyframes sclCheckIn {
          0% { transform: scale(0) rotate(-45deg); opacity: 0; }
          50% { transform: scale(1.15) rotate(0deg); opacity: 1; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes sclFadeUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes sclRingFill {
          from { stroke-dashoffset: 283; }
        }
      `}</style>

      {/* Check animation */}
      <div style={{
        width: 88, height: 88, borderRadius: '50%',
        background: 'rgba(255,255,255,0.04)',
        border: '2px solid rgba(255,255,255,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 28,
        animation: 'sclCheckIn 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>

      {/* Title */}
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700,
        color: 'rgba(255,255,255,0.85)', letterSpacing: 2, marginBottom: 8,
        animation: 'sclFadeUp 0.4s ease-out 0.2s both',
      }}>MEAL LOGGED</div>

      <div style={{
        fontSize: 14, color: 'rgba(255,255,255,0.35)', marginBottom: 32,
        animation: 'sclFadeUp 0.4s ease-out 0.3s both',
      }}>
        +{totalCal} cal added to today's intake
      </div>

      {/* Day Score impact card */}
      <div style={{
        width: '100%', maxWidth: 340,
        background: 'rgba(10,10,10,0.88)', backdropFilter: 'blur(40px)',
        borderRadius: 20, padding: 24, marginBottom: 20,
        border: '1px solid rgba(255,255,255,0.04)',
        animation: 'sclFadeUp 0.4s ease-out 0.4s both',
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20,
        }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.5, marginBottom: 4 }}>
              DAY SCORE
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 800, color: '#FFF', lineHeight: 1 }}>
              {bodyScore}
            </div>
          </div>

          {/* Mini ring */}
          <svg width="56" height="56" viewBox="0 0 56 56">
            <circle cx="28" cy="28" r="23" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="3" />
            <circle cx="28" cy="28" r="23" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="3"
              strokeDasharray="145" strokeDashoffset={145 - (145 * calPct / 100)}
              strokeLinecap="round"
              transform="rotate(-90 28 28)"
              style={{ animation: 'sclRingFill 1s ease-out 0.6s both' }}
            />
            <text x="28" y="31" textAnchor="middle" fill="rgba(255,255,255,0.5)"
              fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">
              {calPct}%
            </text>
          </svg>
        </div>

        {/* Earn breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
          {[
            { label: 'Meal logged', value: '+2', color: 'rgba(255,255,255,0.5)' },
            { label: `Protein: ${totalP}g`, value: totalP >= 25 ? '+1' : '—', color: totalP >= 25 ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.15)' },
            { label: 'Logged before 9pm', value: new Date().getHours() < 21 ? '+1' : '—', color: new Date().getHours() < 21 ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.15)' },
          ].map((row, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>{row.label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: row.color }}>{row.value}</span>
            </div>
          ))}
        </div>

        {/* Progress bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <ProgressRow label="Calories" current={nutrition.caloriesEaten} target={nutrition.caloriesTarget} color="rgba(255,255,255,0.5)" />
          <ProgressRow label="Protein" current={nutrition.protein.current} target={nutrition.protein.target} color="#E5383B" />
          <ProgressRow label="Carbs" current={nutrition.carbs.current} target={nutrition.carbs.target} color="#22C55E" />
          <ProgressRow label="Fat" current={nutrition.fat.current} target={nutrition.fat.target} color="#2563EB" />
        </div>
      </div>

      {/* Done button */}
      <button type="button" onClick={() => navigate('/fuel')} style={{
        width: '100%', maxWidth: 340, padding: '15px 0', borderRadius: 14,
        background: '#FFF', border: 'none', cursor: 'pointer', color: '#000',
        fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, letterSpacing: 0.5,
        animation: 'sclFadeUp 0.4s ease-out 0.6s both',
      }}>Done</button>
    </div>
  )
}

function ProgressRow({ label, current, target, color }: { label: string; current: number; target: number; color: string }) {
  const pct = Math.min(100, Math.round((current / target) * 100))
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>
          {current} / {target}
        </span>
      </div>
      <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.04)' }}>
        <div style={{
          height: '100%', borderRadius: 2, width: `${pct}%`,
          background: color, transition: 'width 0.6s ease',
        }} />
      </div>
    </div>
  )
}

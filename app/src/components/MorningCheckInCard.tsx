import { useAppSelector, useAppDispatch } from '../store'
import { openCheckInModal, completeCheckIn } from '../store/slices/uiSlice'

export default function MorningCheckInCard() {
  const dispatch = useAppDispatch()
  const checkIn = useAppSelector(s => s.ui.morningCheckIn)

  if (checkIn.isCompleted) return null

  return (
    <div style={{
      background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
      padding: 20, marginBottom: 16,
    }}>
      <p style={{ marginBottom: 12, fontSize: 15, color: '#FFFFFF' }}>Good morning. Quick check-in?</p>
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" onClick={() => dispatch(openCheckInModal())} style={{
          flex: 1, padding: '12px 16px', background: '#FFFFFF', color: '#000000',
          border: 'none', borderRadius: 8, fontFamily: 'var(--font-mono)', fontWeight: 600, cursor: 'pointer',
        }}>Yes</button>
        <button type="button" onClick={() => dispatch(completeCheckIn())} style={{
          flex: 1, padding: '12px 16px', background: 'transparent', color: '#888888',
          border: '1px solid #1A1A1A', borderRadius: 8, fontFamily: 'var(--font-mono)', cursor: 'pointer',
        }}>Later</button>
      </div>
    </div>
  )
}

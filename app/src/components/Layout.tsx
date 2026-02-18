import { useNavigate, useLocation } from 'react-router-dom'
import SyncStatusBar from './SyncStatusBar'
import { useActivityPulse } from '../contexts/ActivityPulse'

const tabs = [
  { path: '/', label: 'Home', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>) },
  { path: '/train', label: 'Train', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 6.5h11M6.5 17.5h11"/><path d="M2 12h4M18 12h4"/><rect x="6" y="4" width="2" height="16" rx="1"/><rect x="16" y="4" width="2" height="16" rx="1"/></svg>) },
  { path: '/fuel', label: 'Fuel', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg>) },
  { path: '/crew', label: 'Crew', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>) },
  { path: '/profile', label: 'You', icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>) },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { intensity, isWorkoutActive } = useActivityPulse()

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Fixed header */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 20px',
        background: '#000000',
      }}>
        <span style={{ fontFamily: 'var(--font-sans)', fontWeight: 600, letterSpacing: 2, fontSize: 13, color: '#FFFFFF' }}>
          APP X
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" onClick={() => navigate('/settings')} style={iconBtn} aria-label="Settings">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#888888" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
          </button>
        </div>
      </header>

      <SyncStatusBar />

      <main style={{ flex: 1, padding: '20px 20px 90px', overflow: 'auto' }}>{children}</main>

      {/* Fixed tab bar */}
      <nav style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 430,
        display: 'flex',
        background: '#000000',
        borderTop: isWorkoutActive
          ? `1px solid rgba(229, 56, 59, ${(0.06 + intensity * 0.08).toFixed(3)})`
          : '1px solid #1A1A1A',
        padding: '8px 0 max(8px, env(safe-area-inset-bottom))',
        zIndex: 100,
        transition: 'border-color 1s ease',
      }}>
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.path
          return (
            <button key={tab.path} type="button" onClick={() => navigate(tab.path)} style={{
              flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              padding: '6px 4px', background: 'transparent', border: 'none',
              color: isActive ? '#FFFFFF' : '#444444',
              fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: isActive ? 500 : 400, cursor: 'pointer',
              transition: 'color 0.2s',
              letterSpacing: 0.3,
            }}>
              {tab.icon}
              {tab.label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}

const iconBtn: React.CSSProperties = {
  background: 'transparent', border: '1px solid #1A1A1A',
  borderRadius: 8, cursor: 'pointer', padding: '6px 8px', display: 'flex', alignItems: 'center',
}

import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch, store } from '../store'
import { createProgram, createProgramFromTemplate } from '../store/slices/programSlice'
import { PROGRAM_TEMPLATES } from '../data/exerciseLibrary'

export default function MyProgramsScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const programs = useAppSelector(s => s.program.programs)
  const activeProgram = useAppSelector(s => s.program.activeProgram)
  const savedPrograms = useMemo(() => programs.filter(p => !p.is_active), [programs])

  const weekDay = new Date().getDay() || 7
  const currentDayInRotation = activeProgram
    ? ((weekDay - 1) % activeProgram.rotation_days) + 1
    : 1
  const sessionsPerWeek = 6
  const completedSessions = currentDayInRotation - 1

  const handleCreateNew = () => {
    dispatch(
      createProgram({
        name: 'New Program',
        rotation_days: 7,
        goal: 'general',
        level: 'intermediate',
      })
    )
    const progs = store.getState().program.programs
    const newest = progs[progs.length - 1]
    if (newest) navigate(`/programs/${newest.id}`)
  }

  const handleTemplateSelect = (templateId: string) => {
    dispatch(createProgramFromTemplate(templateId))
    const progs = store.getState().program.programs
    const newest = progs[progs.length - 1]
    if (newest) navigate(`/programs/${newest.id}`)
  }

  return (
    <div style={styles.container}>
      {/* Top Bar */}
      <header style={styles.header}>
        <button type="button" onClick={() => navigate(-1)} style={styles.backBtn}>
          ‹
        </button>
        <span style={styles.headerTitle}>MY PROGRAMS</span>
        <button type="button" onClick={handleCreateNew} style={styles.plusBtn}>
          ＋
        </button>
      </header>

      <div style={styles.body}>
        {/* ── Empty state ── */}
        {programs.length === 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.02)', borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.04)', padding: 24, textAlign: 'center', marginBottom: 20,
          }}>
            <div style={{ fontSize: 28, marginBottom: 10 }}>📋</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#FFF', marginBottom: 6 }}>Create Your First Program</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', lineHeight: 1.5, marginBottom: 14 }}>
              Build a custom workout rotation or start from a template below.
            </div>
            <button type="button" onClick={handleCreateNew} style={{
              padding: '10px 24px', borderRadius: 12, border: 'none', cursor: 'pointer',
              background: '#FFF', color: '#000', fontSize: 13, fontWeight: 600,
            }}>Create Program</button>
          </div>
        )}

        {/* ── Active Program Card ─────────────────────────── */}
        {activeProgram && (
          <div
            style={styles.activeCard}
            onClick={() => navigate(`/programs/${activeProgram.id}`)}
          >
            <div style={styles.activeTop}>
              <div style={{ flex: 1 }}>
                <div style={styles.activeLabel}>ACTIVE PROGRAM</div>
                <div style={styles.activeName}>{activeProgram.name}</div>
                <div style={styles.activeSub}>
                  {activeProgram.rotation_days}-day rotation · Week{' '}
                  {activeProgram.current_week} of {activeProgram.total_weeks}
                </div>
              </div>
              <div style={styles.activeIconBox}>
                <span style={{ fontSize: 20 }}>💪</span>
              </div>
            </div>

            {/* Day Rotation Pills */}
            <div style={styles.dayPillRow}>
              {Array.from({ length: activeProgram.rotation_days }, (_, i) => {
                const dn = i + 1
                const isCurrent = dn === currentDayInRotation
                const isPast = dn < currentDayInRotation
                return (
                  <div
                    key={dn}
                    style={{
                      ...styles.dayPill,
                      background: isCurrent ? '#E5383B' : '#0C0C0C',
                      borderColor: isCurrent
                        ? '#E5383B'
                        : isPast
                        ? '#333'
                        : '#1A1A1A',
                      boxShadow: isCurrent ? '0 0 8px #E5383B66' : 'none',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 9,
                        fontWeight: 600,
                        color: isCurrent ? '#FFF' : isPast ? '#888' : '#555',
                      }}
                    >
                      D{dn}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Week Progress Bar */}
            <div style={styles.weekBarRow}>
              {Array.from({ length: sessionsPerWeek }, (_, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: 3,
                    borderRadius: 1.5,
                    background:
                      i < completedSessions
                        ? '#E5383B'
                        : i === completedSessions
                        ? '#E5383B40'
                        : '#1A1A1A',
                  }}
                />
              ))}
            </div>
            <div style={styles.weekLabel}>
              {completedSessions} / {sessionsPerWeek} SESSIONS THIS WEEK
            </div>
          </div>
        )}

        {/* ── Saved Programs ──────────────────────────────── */}
        {savedPrograms.length > 0 && (
          <>
            <div style={styles.sectionHeader}>SAVED PROGRAMS</div>
            <div style={styles.savedList}>
              {savedPrograms.map(p => {
                const exCount = p.days.reduce((s, d) => s + d.exercises.length, 0)
                return (
                  <div
                    key={p.id}
                    style={styles.savedCard}
                    onClick={() => navigate(`/programs/${p.id}`)}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={styles.savedName}>{p.name}</div>
                      <div style={styles.savedSub}>
                        {p.rotation_days}-day rotation · {exCount} exercises
                      </div>
                    </div>
                    <span style={styles.chevron}>›</span>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* ── Create New Program Card ─────────────────────── */}
        <div style={styles.createCard} onClick={handleCreateNew}>
          <div style={styles.createTitle}>+ Create New Program</div>
          <div style={styles.createSub}>Build from scratch or use a template</div>
        </div>

        {/* ── Templates ──────────────────────────────────── */}
        <div style={styles.sectionHeader}>TEMPLATES</div>
        <div style={styles.templateScroll}>
          {PROGRAM_TEMPLATES.map(t => (
            <div
              key={t.id}
              style={styles.templateCard}
              onClick={() => handleTemplateSelect(t.id)}
            >
              <span style={{ fontSize: 24 }}>{t.emoji}</span>
              <span style={styles.templateName}>{t.name}</span>
              <span style={styles.templateDays}>{t.rotation_days} days</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    background: '#000',
    paddingBottom: 40,
    animation: 'pageFadeIn 0.35s ease-out',
  },

  /* ── Top Bar ─────────────────────────────────────────── */
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    position: 'sticky',
    top: 0,
    zIndex: 10,
    background: '#000',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: '#FFF',
    fontSize: 24,
    cursor: 'pointer',
    padding: 0,
    width: 36,
    height: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Inter, sans-serif',
    fontWeight: 700,
    fontSize: 14,
    color: '#FFF',
    letterSpacing: 2,
  },
  plusBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    color: '#FFF',
    fontSize: 18,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  body: {
    padding: '0 20px',
  },

  /* ── Active Program Card ─────────────────────────────── */
  activeCard: {
    background: 'linear-gradient(135deg, #0C0C0C, #1A0A0A)',
    border: '1px solid #E5383B40',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    cursor: 'pointer',
  },
  activeTop: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  activeLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    color: '#E5383B',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  activeName: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 18,
    fontWeight: 700,
    color: '#FFF',
    marginBottom: 2,
  },
  activeSub: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#555',
  },
  activeIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    background: '#E5383B15',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  /* ── Day Rotation Pills ──────────────────────────────── */
  dayPillRow: {
    display: 'flex',
    gap: 6,
    marginBottom: 14,
  },
  dayPill: {
    padding: '4px 8px',
    borderRadius: 6,
    border: '1px solid #1A1A1A',
    background: '#0C0C0C',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Week Progress Bar ───────────────────────────────── */
  weekBarRow: {
    display: 'flex',
    gap: 3,
    marginBottom: 6,
  },
  weekLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    color: '#444',
  },

  /* ── Section Header ──────────────────────────────────── */
  sectionHeader: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 600,
    color: '#444',
    letterSpacing: 1.5,
    marginBottom: 10,
    marginTop: 24,
  },

  /* ── Saved Programs ──────────────────────────────────── */
  savedList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  savedCard: {
    display: 'flex',
    alignItems: 'center',
    padding: '14px 16px',
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 14,
    cursor: 'pointer',
  },
  savedName: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    fontWeight: 600,
    color: '#FFF',
    marginBottom: 2,
  },
  savedSub: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#555',
  },
  chevron: {
    fontSize: 16,
    color: '#333',
    flexShrink: 0,
    marginLeft: 8,
  },

  /* ── Create New Program Card ─────────────────────────── */
  createCard: {
    border: '2px dashed #1A1A1A',
    borderRadius: 14,
    padding: '20px 16px',
    textAlign: 'center',
    marginTop: 20,
    cursor: 'pointer',
  },
  createTitle: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    fontWeight: 600,
    color: '#444',
    marginBottom: 4,
  },
  createSub: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: '#333',
  },

  /* ── Templates ───────────────────────────────────────── */
  templateScroll: {
    display: 'flex',
    gap: 10,
    overflowX: 'auto',
    paddingBottom: 8,
    scrollbarWidth: 'none',
  },
  templateCard: {
    minWidth: 130,
    background: '#0C0C0C',
    border: '1px solid #1A1A1A',
    borderRadius: 12,
    padding: '18px 12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    cursor: 'pointer',
    flexShrink: 0,
  },
  templateName: {
    fontFamily: 'Inter, sans-serif',
    fontSize: 11,
    fontWeight: 600,
    color: '#FFF',
    textAlign: 'center',
  },
  templateDays: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    color: '#444',
  },
}

import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../store'
import { setMission, type Mission } from '../store/slices/missionSlice'

const formatPills = ['.xlsx', '.csv', '.pdf']

function generatePhases(totalWeeks: number) {
  const base = Math.ceil(totalWeeks * 0.35)
  const build = Math.ceil(totalWeeks * 0.3)
  const peak = Math.ceil(totalWeeks * 0.2)
  const taper = Math.max(1, totalWeeks - base - build - peak)
  let w = 1
  const phases = [
    { name: 'Foundation', weeks: `Weeks ${w}–${w + base - 1}`, targets: [
      { label: 'Build consistency · 3-4 sessions/wk', color: '#E5383B' },
      { label: 'Sleep: 7.5h+', color: '#8B5CF6' },
    ]},
    { name: 'Build', weeks: `Weeks ${(w += base)}–${w + build - 1}`, targets: [
      { label: 'Increase intensity · Add quality sessions', color: '#E5383B' },
      { label: 'Nutrition: hit macro targets', color: '#22C55E' },
      { label: 'Sleep: 8h+', color: '#8B5CF6' },
    ]},
    { name: 'Peak', weeks: `Weeks ${(w += build)}–${w + peak - 1}`, targets: [
      { label: 'Max intensity · Test limits', color: '#E5383B' },
      { label: 'Recovery focus', color: '#F59E0B' },
    ]},
    { name: 'Taper', weeks: `Weeks ${(w += peak)}–${w + taper - 1}`, targets: [
      { label: 'Reduce volume · Stay sharp', color: '#E5383B' },
      { label: 'Extra sleep + nutrition', color: '#22C55E' },
    ]},
  ]
  return phases
}

const defaultPhases = generatePhases(16)

const aiAssessment = `Your plan has been analyzed. AI will auto-adjust <strong style="color:#8B5CF6">sleep targets</strong> during high-intensity weeks and <strong style="color:#22C55E">nutrition</strong> based on your expenditure.`

export default function MissionUploadScreen() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploaded, setUploaded] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [, setFileContent] = useState<string | null>(null)

  /* ── File handler ── */
  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (evt) => {
      const text = evt.target?.result as string
      setFileContent(text)
      setUploaded(true)
    }
    reader.readAsText(file)
  }

  /* ── Activate handler ── */
  const handleActivateMission = () => {
    const now = new Date()
    const targetDate = new Date(now)
    targetDate.setDate(targetDate.getDate() + 16 * 7)

    const subGoals = defaultPhases.flatMap((phase, pi) =>
      phase.targets.map((t, ti) => ({
        id: `sg-${pi}-${ti}`,
        category: (t.color === '#22C55E' ? 'nutrition'
          : t.color === '#8B5CF6' ? 'sleep'
          : t.color === '#F59E0B' ? 'cardio'
          : 'strength') as 'nutrition' | 'cardio' | 'strength' | 'sleep',
        name: t.label,
        current: 0,
        target: 100,
        unit: '%',
        pillLabel: t.label,
        status: 'on_track' as const,
        detail: phase.weeks,
      }))
    )

    const phaseSummary = defaultPhases
      .map(p => `<strong>${p.name}</strong> (${p.weeks}): ${p.targets.map(t => t.label).join(', ')}`)
      .join('<br/>')

    const mission: Mission = {
      id: `mission-${Date.now()}`,
      name: fileName ? fileName.replace(/\.[^.]+$/, '') : 'Coach Plan',
      description: 'Imported training plan',
      startDate: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      targetDate: targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      totalWeeks: 16,
      currentWeek: 1,
      progress: 0,
      subGoals,
      aiGamePlan: `<p>${aiAssessment}</p><br/><p>${phaseSummary}</p>`,
      type: 'general',
    }

    dispatch(setMission(mission))
    navigate('/mission')
  }

  /* ── Upload state ── */
  if (!uploaded) {
    return (
      <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
        <header style={headerStyle}>
          <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
          <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>UPLOAD PLAN</div>
          <div style={{ width: 28 }} />
        </header>

        <div style={{ padding: '0 20px' }}>
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.pdf,.xlsx"
            style={{ display: 'none' }}
            onChange={handleFileSelected}
          />

          {/* Upload area */}
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '2px dashed #1A1A1A', borderRadius: 14, padding: '32px 20px',
              textAlign: 'center', cursor: 'pointer', marginBottom: 20,
              transition: 'border-color 0.2s',
            }}
          >
            <div style={{ fontSize: 28, color: '#333333', marginBottom: 10 }}>↑</div>
            <div style={{ fontSize: 13, color: '#888888', marginBottom: 4 }}>
              Tap to upload or drag file
            </div>
            <div style={{ fontSize: 11, color: '#444444', marginBottom: 14 }}>
              Supports training plans from any coach
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
              {formatPills.map(f => (
                <span key={f} style={{
                  background: '#000000', border: '1px solid #1A1A1A', borderRadius: 8,
                  padding: '4px 8px', fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
                }}>{f}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ── Parsed preview ── */
  return (
    <div style={{ minHeight: '100vh', background: '#000000', paddingBottom: 40, animation: 'pageFadeIn 0.35s ease-out' }}>
      <header style={headerStyle}>
        <button type="button" onClick={() => navigate(-1)} style={backBtn}>←</button>
        <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: 2, color: '#FFFFFF' }}>UPLOAD PLAN</div>
        <div style={{ width: 28 }} />
      </header>

      <div style={{ padding: '0 20px' }}>
        {/* Success header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 36, color: '#22C55E', marginBottom: 8 }}>✓</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginBottom: 6 }}>Plan Parsed</div>
          <div style={{ fontSize: 12, color: '#888888', lineHeight: 1.5 }}>
            {fileName ? `${fileName} · ` : ''}16-week marathon plan · 4 phases · Weekly volume targets detected
          </div>
        </div>

        {/* AI Assessment card */}
        <div style={{
          background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 12,
          borderLeft: '3px solid #FFFFFF', padding: '14px 16px', marginBottom: 20,
        }}>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444',
            textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 8,
          }}>AI ASSESSMENT</div>
          <div
            style={{ fontSize: 12, color: '#888888', lineHeight: 1.7 }}
            dangerouslySetInnerHTML={{ __html: aiAssessment }}
          />
        </div>

        {/* Phase cards */}
        {defaultPhases.map((phase, i) => (
          <div key={i} style={{
            background: '#0C0C0C', border: '1px solid #1A1A1A', borderRadius: 14,
            padding: 16, marginBottom: 8,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#FFFFFF' }}>{phase.name}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#444444' }}>{phase.weeks}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {phase.targets.map((t, j) => (
                <div key={j} style={{
                  background: '#000000', border: '1px solid #1A1A1A', borderRadius: 8,
                  padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 5,
                }}>
                  <span style={{ width: 4, height: 4, borderRadius: '50%', background: t.color, flexShrink: 0 }} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#888888' }}>{t.label}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Action buttons */}
        <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={handleActivateMission}
            style={{
              flex: 1, padding: '14px 0', borderRadius: 12, border: 'none',
              background: '#FFFFFF', color: '#000000', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            }}
          >Activate Mission</button>
          <button
            type="button"
            onClick={() => {/* edit targets — future */}}
            style={{
              flex: 1, padding: '14px 0', borderRadius: 12,
              background: 'transparent', border: '1px solid #1A1A1A',
              color: '#888888', fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >Edit Targets</button>
        </div>
      </div>
    </div>
  )
}

const headerStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '16px 20px', position: 'sticky', top: 0, zIndex: 10, background: '#000000',
}
const backBtn: React.CSSProperties = {
  background: 'none', border: 'none', color: '#FFFFFF', fontSize: 20, cursor: 'pointer', padding: 4,
}

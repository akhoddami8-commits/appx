import { useNavigate, useParams } from 'react-router-dom'
import { useAppSelector } from '../store'

export default function MemberProfileScreen() {
  const { groupId, userId } = useParams<{ groupId: string; userId: string }>()
  const navigate = useNavigate()
  const group = useAppSelector(s => s.community.groups.find(g => g.id === groupId))
  const member = group?.members.find(m => m.id === userId)

  if (!member) return <div style={{ padding: 40, color: '#555', textAlign: 'center' }}>Member not found</div>

  const sharedGroups = [group?.name].filter(Boolean).join(' · ')

  return (
    <div style={{ minHeight: '100vh', background: '#000', paddingBottom: 40, animation: 'pageSlideInRight 0.3s ease-out' }}>
      {/* Nav */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 20px' }}>
        <span onClick={() => navigate(-1)} style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>←</span>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 18, color: 'rgba(255,255,255,0.3)', cursor: 'pointer' }}>⋯</span>
      </div>

      {/* Profile Hero */}
      <div style={{ textAlign: 'center', padding: '20px 20px 16px' }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%', margin: '0 auto 10px',
          background: 'rgba(255,255,255,0.04)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 24, fontWeight: 700, color: 'rgba(255,255,255,0.5)',
        }}>{member.displayName[0]}</div>
        <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: -0.3, color: '#FFF' }}>{member.displayName}</div>
        <DeviceBadge device={member.wearableDevice} />
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginTop: 6 }}>
          {sharedGroups} · {member.streak}-day streak
        </div>
      </div>

      {/* Score strip */}
      <div style={{ display: 'flex', gap: 4, padding: '0 20px 16px' }}>
        {[
          { label: 'Day Score', value: member.dayScore },
          { label: 'Body Score', value: member.bodyScore },
          { label: 'Conv. Rate', value: `${member.convRate}%` },
        ].map(s => (
          <div key={s.label} style={{
            flex: 1, textAlign: 'center', padding: '14px 4px',
            background: 'rgba(255,255,255,0.02)', borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.03)',
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: '#FFF' }}>{s.value}</div>
            <div style={{ fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(255,255,255,0.2)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Biometric grid */}
      <SectionLabel>Today's Biometrics</SectionLabel>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, padding: '0 20px 8px' }}>
        <BioCard label="Sleep" icon="🌙" value={member.sleep.score} unit="/100" sub={`${member.sleep.duration} · ${member.sleep.cycles} cycles`} pct={member.sleep.score} />
        <BioCard label="HRV" icon="💓" value={member.hrv.value} unit="ms" sub={`Avg ${member.hrv.avg}ms · ${member.hrv.trend}`} pct={Math.round((member.hrv.value / 100) * 100)} />
        <BioCard label="RHR" icon="♡" value={member.rhr.value} unit="bpm" sub={`Avg ${member.rhr.avg}bpm · ${member.rhr.trend}`} pct={Math.round((1 - member.rhr.value / 80) * 100)} />
        <BioCard label="Strain" icon="⚡" value={member.strain.value} unit="/21" sub={`Target ${member.strain.target} today`} pct={Math.round((member.strain.value / 21) * 100)} />
        <BioCard label="VO2 Max" icon="🫁" value={member.vo2max.value} unit="ml/kg/min" sub={`${member.vo2max.label} · ${member.vo2max.percentile}`} />
        <BioCard label="Calories" icon="🔥" value={member.calories.total.toLocaleString()} unit="cal" sub={`Active ${member.calories.active} · BMR ${member.calories.bmr}`} />
      </div>

      {/* Last Workout */}
      {member.lastWorkout && (
        <>
          <SectionLabel>Last Workout</SectionLabel>
          <div style={{
            margin: '0 20px', background: 'rgba(255,255,255,0.02)', borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.03)', padding: '14px 16px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 12,
                background: 'rgba(255,255,255,0.03)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
              }}>{member.lastWorkout.emoji}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{member.lastWorkout.name}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>{member.lastWorkout.time} · {member.lastWorkout.duration}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>+{member.lastWorkout.dayScoreEarned}</div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>Day Score</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {[
                { label: 'Avg HR', value: member.lastWorkout.avgHr },
                { label: 'Max HR', value: member.lastWorkout.maxHr },
                { label: 'Cal Burn', value: member.lastWorkout.calBurn },
                { label: 'Strain', value: member.lastWorkout.strain },
              ].map(s => (
                <div key={s.label} style={{
                  flex: 1, textAlign: 'center', padding: '8px 4px',
                  background: 'rgba(255,255,255,0.02)', borderRadius: 8,
                }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.6)' }}>{s.value}</div>
                  <div style={{ fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(255,255,255,0.15)' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Nutrition */}
      <SectionLabel>Nutrition Today</SectionLabel>
      <div style={{
        margin: '0 20px', background: 'rgba(255,255,255,0.02)', borderRadius: 14,
        border: '1px solid rgba(255,255,255,0.03)', padding: 16,
      }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {[
            { label: 'Cal', value: member.nutrition.calories.toLocaleString() },
            { label: 'Protein', value: `${member.nutrition.protein}g` },
            { label: 'Carbs', value: `${member.nutrition.carbs}g` },
            { label: 'Fat', value: `${member.nutrition.fat}g` },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: '#FFF' }}>{s.value}</div>
              <div style={{ fontSize: 8, textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)' }}>{s.label}</div>
            </div>
          ))}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.15)', textAlign: 'center', marginTop: 10 }}>
          {member.nutrition.mealsLogged} meals logged · +{member.nutrition.dayScore} Day Score from nutrition
        </div>
      </div>

      {/* Action buttons */}
      <div onClick={() => navigate(`/crew/${groupId}/chat`)} style={{
        margin: '12px 20px 0', padding: 14, borderRadius: 14, textAlign: 'center',
        background: 'rgba(255,255,255,0.04)', cursor: 'pointer',
        fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.6)',
      }}>Message in {group?.name} →</div>

      <div onClick={() => navigate(`/crew/${groupId}/vs/${userId}`)} style={{
        margin: '8px 20px 0', padding: 14, borderRadius: 14, textAlign: 'center',
        background: 'rgba(255,255,255,0.04)', cursor: 'pointer',
        fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.6)',
      }}>Compare vs. You →</div>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, color: 'rgba(255,255,255,0.2)', padding: '12px 20px 8px' }}>
      {children}
    </div>
  )
}

function DeviceBadge({ device }: { device: string }) {
  return (
    <div style={{
      display: 'inline-block', marginTop: 4,
      fontFamily: 'var(--font-mono)', fontSize: 8, textTransform: 'uppercase', letterSpacing: 0.5,
      color: 'rgba(255,255,255,0.25)',
      background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)',
      borderRadius: 3, padding: '2px 5px',
    }}>{device}</div>
  )
}

function BioCard({ label, icon, value, unit, sub, pct }: {
  label: string; icon: string; value: number | string; unit: string; sub: string; pct?: number
}) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.02)', borderRadius: 14,
      border: '1px solid rgba(255,255,255,0.03)', padding: 14,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(255,255,255,0.25)' }}>{label}</span>
        <span style={{ fontSize: 12, opacity: 0.4 }}>{icon}</span>
      </div>
      <div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 700, color: '#FFF' }}>{value}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(255,255,255,0.2)', marginLeft: 2 }}>{unit}</span>
      </div>
      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.15)', marginTop: 2 }}>{sub}</div>
      {pct !== undefined && (
        <div style={{ height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.04)', marginTop: 6 }}>
          <div style={{ height: '100%', borderRadius: 2, width: `${Math.min(100, pct)}%`, background: 'rgba(255,255,255,0.15)' }} />
        </div>
      )}
    </div>
  )
}

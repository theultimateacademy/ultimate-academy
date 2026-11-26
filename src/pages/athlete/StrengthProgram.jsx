import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { getPlanWeeksElapsed } from '../../lib/utils'
import { EXERCISE_CATEGORIES, SESSION_TYPES, calcBrzycki1RM, calcLoadFromPercent } from '../../lib/strength'
import LoadingSpinner from '../../components/UI/LoadingSpinner'

const inp = { width:'100%', padding:'.4rem .7rem', border:'1.5px solid var(--primary)',
  borderRadius:8, fontSize:'.875rem', fontFamily:'inherit', background:'var(--bg)',
  color:'var(--text)', outline:'none', boxSizing:'border-box' }

const DAY_NAMES = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche']
const DAY_SHORT = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']

function OneRMTester({ exercise, current, onSaved }) {
  const { profile } = useAuth()
  const [open,    setOpen]    = useState(false)
  const [weight,  setWeight]  = useState('')
  const [reps,    setReps]    = useState('')
  const [saving,  setSaving]  = useState(false)

  const preview = weight && reps ? calcBrzycki1RM(parseFloat(weight), parseInt(reps)) : null

  async function save() {
    if (!preview) return
    setSaving(true)
    try {
      await supabase.from('athlete_1rm').insert({
        user_id: profile.id, exercise_id: exercise.id,
        tested_weight_kg: parseFloat(weight), tested_reps: parseInt(reps), estimated_1rm_kg: preview,
      })
      onSaved(exercise.id, preview)
      setOpen(false); setWeight(''); setReps('')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <button onClick={() => setOpen(o => !o)} style={{
        fontSize: '.72rem', color: '#60A5FA', background: 'rgba(59,130,246,.1)', border: '1px solid rgba(59,130,246,.25)',
        borderRadius: 6, padding: '.2rem .6rem', cursor: 'pointer', fontFamily: 'inherit',
      }}>
        {current ? `Max estimé : ${current} kg · retester` : 'Teste ta charge max'}
      </button>
      {open && (
        <div style={{ marginTop: '.4rem' }}>
          <div style={{ fontSize: '.68rem', color: 'var(--text-muted)', marginBottom: '.3rem' }}>
            Fais une série proche de l'échec (entre 1 et 10 répétitions), entre le poids utilisé et le nombre de répétitions réalisées.
          </div>
          <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="number" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg" style={{ ...inp, width: 70 }} />
            <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>×</span>
            <input type="number" value={reps} onChange={e => setReps(e.target.value)} placeholder="reps" style={{ ...inp, width: 70 }} />
            {preview && <span style={{ fontSize: '.78rem', color: '#34D399', fontWeight: 700 }}>≈ max 1RM {preview} kg</span>}
            <button onClick={save} disabled={!preview || saving} style={{
              padding: '.3rem .8rem', borderRadius: 7, border: 'none', background: 'var(--gradient)', color: '#fff',
              fontWeight: 700, fontSize: '.78rem', cursor: 'pointer', fontFamily: 'inherit', opacity: !preview || saving ? .5 : 1,
            }}>
              {saving ? '…' : 'Valider'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function SessionModal({ session, weekNum, sessionIdx, exercisesById, oneRMByExercise, onOneRMSaved, completion, onValidate, onClose }) {
  const typeColor = SESSION_TYPES[session.type]?.color || '#8B2FC9'
  const [editing, setEditing] = useState(false)
  const [results, setResults] = useState(() =>
    (session.exercices || []).map(ex => ({ exercise_id: ex.exercise_id, charge_kg: '', reps_faites: ex.reps }))
  )
  const [rpe,     setRpe]     = useState(6)
  const [comment, setComment] = useState('')
  const [saving,  setSaving]  = useState(false)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  async function submit() {
    setSaving(true)
    try {
      await onValidate({ resultats: results, rpe, comment })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 500, background: '#09090F', overflowY: 'auto' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div style={{
          position: 'sticky', top: 0, zIndex: 2,
          background: `linear-gradient(160deg, ${typeColor}1e 0%, #09090F 75%)`,
          backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,.07)',
          padding: 'calc(env(safe-area-inset-top, 0px) + 1.25rem) 1.5rem 1rem',
          display: 'flex', alignItems: 'center', gap: '.875rem',
        }}>
          <button onClick={onClose} style={{
            background: 'rgba(255,255,255,.07)', border: 'none', borderRadius: 10, padding: '.4rem .85rem',
            cursor: 'pointer', color: 'rgba(255,255,255,.65)', fontSize: '.8rem', fontWeight: 700, fontFamily: 'inherit', flexShrink: 0,
          }}>← Retour</button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '.65rem', fontWeight: 700, color: typeColor, textTransform: 'uppercase', letterSpacing: '.08em' }}>
              {session.jour} · Séance {SESSION_TYPES[session.type]?.label || session.type}
            </div>
            <div style={{ fontWeight: 800, fontSize: '.95rem', color: '#fff' }}>{session.titre}</div>
          </div>
          {completion && <span style={{ fontSize: '.75rem', color: '#34D399', fontWeight: 700, flexShrink: 0 }}>✅ Effectuée</span>}
        </div>

        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
          {(session.exercices || []).map((ex, i) => {
            const exo = exercisesById[ex.exercise_id]
            const oneRM = oneRMByExercise[ex.exercise_id]
            const charge = calcLoadFromPercent(oneRM, ex.pct_1rm)
            const cat = exo ? EXERCISE_CATEGORIES[exo.category] : null
            return (
              <div key={i} style={{ background: 'rgba(255,255,255,.03)', border: `1px solid ${cat?.color || '#8B2FC9'}30`, borderLeft: `4px solid ${cat?.color || '#8B2FC9'}`, borderRadius: 12, padding: '.9rem 1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '.4rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '.9rem', color: '#fff' }}>{exo?.name || '—'}</span>
                  <span style={{ fontSize: '.78rem', color: 'rgba(255,255,255,.4)' }}>{ex.series} × {ex.reps} @ {ex.pct_1rm}%1RM</span>
                </div>
                {exo?.instructions && (
                  <p style={{ fontSize: '.78rem', color: 'rgba(255,255,255,.45)', margin: '.3rem 0 0', lineHeight: 1.5 }}>{exo.instructions}</p>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '.5rem' }}>
                  <span style={{ fontSize: '.88rem', fontWeight: 800, color: charge ? '#34D399' : '#F59E0B' }}>
                    {charge ? `${charge} kg` : 'teste ta charge pour voir le poids cible'}
                  </span>
                  {exo && <OneRMTester exercise={exo} current={oneRM} onSaved={onOneRMSaved} />}
                </div>

                {!completion && editing && (
                  <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginTop: '.6rem', borderTop: '1px solid rgba(255,255,255,.06)', paddingTop: '.6rem' }}>
                    <span style={{ fontSize: '.75rem', color: 'rgba(255,255,255,.4)', flex: 1 }}>Réalisé :</span>
                    <input type="number" placeholder="kg" value={results[i]?.charge_kg ?? ''}
                      onChange={e => setResults(r => r.map((x, j) => j === i ? { ...x, charge_kg: e.target.value } : x))}
                      style={{ ...inp, width: 70 }} />
                    <input type="number" placeholder="reps" value={results[i]?.reps_faites ?? ''}
                      onChange={e => setResults(r => r.map((x, j) => j === i ? { ...x, reps_faites: e.target.value } : x))}
                      style={{ ...inp, width: 70 }} />
                  </div>
                )}
              </div>
            )
          })}

          {!completion && (
            editing ? (
              <div style={{ background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.07)', borderRadius: 12, padding: '1rem' }}>
                <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginBottom: '.6rem' }}>
                  <label style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>RPE de la séance</label>
                  <input type="number" min={1} max={10} value={rpe} onChange={e => setRpe(parseInt(e.target.value)||0)} style={{ ...inp, width: 60 }} />
                </div>
                <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Commentaire (optionnel)"
                  rows={2} style={{ ...inp, resize: 'vertical' }} />
                <div style={{ display: 'flex', gap: '.5rem', justifyContent: 'flex-end', marginTop: '.6rem' }}>
                  <button onClick={() => setEditing(false)} style={{ padding: '.4rem .9rem', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem' }}>Annuler</button>
                  <button onClick={submit} disabled={saving} style={{ padding: '.4rem 1.2rem', borderRadius: 8, border: 'none', background: 'var(--gradient)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem', opacity: saving?.6:1 }}>
                    {saving ? '…' : '✅ Valider la séance'}
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setEditing(true)} style={{
                padding: '.7rem', borderRadius: 10, border: '1px dashed var(--border)', background: 'none',
                color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.85rem',
              }}>
                Marquer comme effectuée
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )
}

export default function AthleteStrengthProgram() {
  const { profile } = useAuth()
  const [plan,        setPlan]        = useState(null)
  const [exercises,   setExercises]   = useState([])
  const [oneRM,       setOneRM]       = useState({})
  const [completions, setCompletions] = useState([])
  const [loading,      setLoading]    = useState(true)
  const [weekIdx,       setWeekIdx]   = useState(0)
  const [openSession,   setOpenSession] = useState(null)

  useEffect(() => { if (profile?.id) load() }, [profile?.id])

  async function load() {
    setLoading(true)
    try {
      const [{ data: p }, { data: exos }, { data: rms }] = await Promise.all([
        supabase.from('strength_plans').select('*').eq('user_id', profile.id).eq('status', 'active').maybeSingle(),
        supabase.from('strength_exercises').select('*'),
        supabase.from('athlete_1rm').select('*').eq('user_id', profile.id).order('tested_at', { ascending: false }),
      ])
      setExercises(exos || [])
      const latest = {}
      for (const r of rms || []) if (!(r.exercise_id in latest)) latest[r.exercise_id] = r.estimated_1rm_kg
      setOneRM(latest)
      setPlan(p || null)
      if (p) {
        const { data: comps } = await supabase.from('strength_completions').select('*').eq('plan_id', p.id)
        setCompletions(comps || [])
        const weeksElapsed = getPlanWeeksElapsed(p)
        const idx = (p.plan_data?.semaines || []).findIndex(w => w.numero === weeksElapsed)
        setWeekIdx(idx >= 0 ? idx : 0)
      }
    } finally {
      setLoading(false)
    }
  }

  function handleOneRMSaved(exerciseId, value) {
    setOneRM(prev => ({ ...prev, [exerciseId]: value }))
  }

  async function validateSession(weekNum, sessionIdx, { resultats, rpe, comment }) {
    await supabase.from('strength_completions').insert({
      user_id: profile.id, plan_id: plan.id, week_number: weekNum, session_index: sessionIdx,
      resultats, rpe, comment,
    })
    const { data: comps } = await supabase.from('strength_completions').select('*').eq('plan_id', plan.id)
    setCompletions(comps || [])
  }

  if (loading) return <LoadingSpinner />

  if (!plan) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '2rem', marginBottom: '.75rem' }}>🏋️</div>
        <p>Aucun plan musculation actif pour le moment.</p>
      </div>
    )
  }

  const exercisesById = Object.fromEntries(exercises.map(e => [e.id, e]))
  const weeks = plan.plan_data?.semaines || []
  const week  = weeks[weekIdx]
  const byDay = {}
  DAY_NAMES.forEach(d => { byDay[d] = [] })
  ;(week?.seances || []).forEach((s, i) => { if (byDay[s.jour]) byDay[s.jour].push({ ...s, _idx: i }) })

  return (
    <div style={{ padding: '1.5rem', maxWidth: 900, margin: '0 auto' }}>
      <h2 style={{ marginTop: 0 }}>🏋️ Musculation</h2>

      <div style={{ display: 'flex', gap: '.4rem', marginBottom: '1.25rem', overflowX: 'auto' }}>
        {weeks.map((w, i) => (
          <button key={i} onClick={() => setWeekIdx(i)} style={{
            flexShrink: 0, padding: '.4rem .9rem', borderRadius: 10, border: 'none', fontFamily: 'inherit',
            fontWeight: 700, fontSize: '.8rem', cursor: 'pointer',
            background: weekIdx === i ? 'var(--gradient)' : 'var(--surface-2)',
            color: weekIdx === i ? '#fff' : 'var(--text-muted)',
          }}>
            S{w.numero}
          </button>
        ))}
      </div>

      <style>{`
        @media (max-width: 699px) { .strength-grid-desktop { display: none !important; } }
        @media (min-width: 700px) { .strength-grid-mobile  { display: none !important; } }
      `}</style>

      {/* Desktop : grille 7 colonnes */}
      <div className="strength-grid-desktop" style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: '.4rem' }}>
        {DAY_SHORT.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: '.66rem', fontWeight: 800, textTransform: 'uppercase',
            letterSpacing: '.08em', color: 'var(--text-muted)', paddingBottom: '.4rem', borderBottom: '1px solid var(--border)' }}>{d}</div>
        ))}
        {DAY_NAMES.map(day => {
          const daySessions = byDay[day]
          return (
            <div key={day} style={{ display: 'flex', flexDirection: 'column', gap: '.4rem', paddingTop: '.4rem' }}>
              {daySessions.length === 0 ? (
                <div style={{ height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px dashed rgba(255,255,255,.07)', borderRadius: 10, fontSize: '.68rem', color: 'rgba(255,255,255,.2)', fontStyle: 'italic' }}>
                  Repos
                </div>
              ) : daySessions.map(session => {
                const done = completions.some(c => c.week_number === week.numero && c.session_index === session._idx)
                const color = SESSION_TYPES[session.type]?.color || '#8B2FC9'
                return (
                  <div key={session._idx} onClick={() => setOpenSession(session)} style={{
                    borderRadius: 8, minWidth: 0, cursor: 'pointer', height: 100, padding: '.5rem .6rem',
                    border: done ? '1px solid rgba(16,185,129,.35)' : '1px solid var(--border)',
                    borderLeft: `3px solid ${done ? '#10B981' : color}`,
                    background: done ? 'rgba(16,185,129,.12)' : 'var(--surface-2)',
                  }}>
                    <div style={{ fontSize: '.64rem', fontWeight: 700, color: done ? '#10B981' : color, marginBottom: '.15rem' }}>
                      {SESSION_TYPES[session.type]?.label || session.type}
                    </div>
                    <div style={{ fontSize: '.73rem', fontWeight: 700, lineHeight: 1.2, color: '#fff',
                      overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{session.titre}</div>
                    <div style={{ fontSize: '.64rem', color: done ? '#10B981' : 'var(--text-muted)', marginTop: '.15rem' }}>
                      {(session.exercices || []).length} exercices{done ? ' · ✅' : ''}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      {/* Mobile : liste verticale */}
      <div className="strength-grid-mobile" style={{ display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
        {DAY_NAMES.map(day => {
          const daySessions = byDay[day]
          if (!daySessions.length) return null
          return (
            <div key={day}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', marginBottom: '.4rem' }}>
                <span style={{ fontSize: '.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '.1em', color: 'var(--text-muted)', flexShrink: 0 }}>{day}</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              </div>
              {daySessions.map(session => {
                const done = completions.some(c => c.week_number === week.numero && c.session_index === session._idx)
                const color = SESSION_TYPES[session.type]?.color || '#8B2FC9'
                return (
                  <div key={session._idx} onClick={() => setOpenSession(session)} style={{
                    borderRadius: 12, cursor: 'pointer', marginBottom: '.4rem',
                    background: done ? 'rgba(16,185,129,.1)' : 'var(--surface-2)',
                    border: `1px solid ${done ? 'rgba(16,185,129,.3)' : 'rgba(255,255,255,.08)'}`,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', padding: '.7rem .875rem', borderLeft: `3px solid ${done ? '#10B981' : color}` }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '.62rem', fontWeight: 700, textTransform: 'uppercase', color: done ? '#10B981' : color }}>
                          {SESSION_TYPES[session.type]?.label || session.type}
                        </div>
                        <div style={{ fontSize: '.875rem', fontWeight: 700, color: '#fff' }}>{session.titre}</div>
                        <div style={{ fontSize: '.72rem', color: 'var(--text-muted)', marginTop: '.1rem' }}>{(session.exercices || []).length} exercices</div>
                      </div>
                      {done && <span style={{ fontSize: '.8rem' }}>✅</span>}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>

      {(!week?.seances?.length) && (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Aucune séance cette semaine.</p>
      )}

      {openSession && (
        <SessionModal
          session={openSession} weekNum={week.numero} sessionIdx={openSession._idx}
          exercisesById={exercisesById} oneRMByExercise={oneRM} onOneRMSaved={handleOneRMSaved}
          completion={completions.find(c => c.week_number === week.numero && c.session_index === openSession._idx)}
          onValidate={payload => validateSession(week.numero, openSession._idx, payload)}
          onClose={() => setOpenSession(null)}
        />
      )}
    </div>
  )
}

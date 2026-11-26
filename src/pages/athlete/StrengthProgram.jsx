import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { getPlanWeeksElapsed } from '../../lib/utils'
import { EXERCISE_CATEGORIES, calcBrzycki1RM, calcLoadFromPercent } from '../../lib/strength'
import LoadingSpinner from '../../components/UI/LoadingSpinner'

const inp = { width:'100%', padding:'.4rem .7rem', border:'1.5px solid var(--primary)',
  borderRadius:8, fontSize:'.875rem', fontFamily:'inherit', background:'var(--bg)',
  color:'var(--text)', outline:'none', boxSizing:'border-box' }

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
        {current ? `1RM : ${current} kg · retester` : 'Tester mon 1RM'}
      </button>
      {open && (
        <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center', marginTop: '.4rem', flexWrap: 'wrap' }}>
          <input type="number" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg" style={{ ...inp, width: 70 }} />
          <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>×</span>
          <input type="number" value={reps} onChange={e => setReps(e.target.value)} placeholder="reps" style={{ ...inp, width: 70 }} />
          {preview && <span style={{ fontSize: '.78rem', color: '#34D399', fontWeight: 700 }}>≈ 1RM {preview} kg</span>}
          <button onClick={save} disabled={!preview || saving} style={{
            padding: '.3rem .8rem', borderRadius: 7, border: 'none', background: 'var(--gradient)', color: '#fff',
            fontWeight: 700, fontSize: '.78rem', cursor: 'pointer', fontFamily: 'inherit', opacity: !preview || saving ? .5 : 1,
          }}>
            {saving ? '…' : 'Valider'}
          </button>
        </div>
      )}
    </div>
  )
}

function SessionCard({ session, exercisesById, oneRMByExercise, onOneRMSaved, completion, onValidate }) {
  const [editing, setEditing] = useState(false)
  const [results, setResults] = useState(() =>
    (session.exercices || []).map(ex => ({ exercise_id: ex.exercise_id, charge_kg: '', reps_faites: ex.reps }))
  )
  const [rpe,     setRpe]     = useState(6)
  const [comment, setComment] = useState('')
  const [saving,  setSaving]  = useState(false)

  async function submit() {
    setSaving(true)
    try {
      await onValidate({ resultats: results, rpe, comment })
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{
      background: 'var(--surface-2)', border: `1px solid ${completion ? 'rgba(16,185,129,.35)' : 'var(--border)'}`,
      borderRadius: 12, padding: '1rem 1.1rem', marginBottom: '.75rem',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.75rem' }}>
        <div>
          <span style={{ fontSize: '.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>{session.jour}</span>
          <div style={{ fontWeight: 700, fontSize: '.95rem' }}>{session.titre}</div>
        </div>
        {completion && <span style={{ fontSize: '.75rem', color: '#34D399', fontWeight: 700 }}>✅ Effectuée</span>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
        {(session.exercices || []).map((ex, i) => {
          const exo = exercisesById[ex.exercise_id]
          const oneRM = oneRMByExercise[ex.exercise_id]
          const charge = calcLoadFromPercent(oneRM, ex.pct_1rm)
          const cat = exo ? EXERCISE_CATEGORIES[exo.category] : null
          return (
            <div key={i} style={{ borderLeft: `3px solid ${cat?.color || '#8B2FC9'}`, paddingLeft: '.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '.4rem' }}>
                <span style={{ fontWeight: 600, fontSize: '.88rem' }}>{exo?.name || '—'}</span>
                <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{ex.series} × {ex.reps} @ {ex.pct_1rm}%1RM</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '.3rem' }}>
                <span style={{ fontSize: '.85rem', fontWeight: 700, color: charge ? '#34D399' : '#F59E0B' }}>
                  {charge ? `${charge} kg` : 'teste ton 1RM pour voir la charge'}
                </span>
                {exo && <OneRMTester exercise={exo} current={oneRM} onSaved={onOneRMSaved} />}
              </div>
            </div>
          )
        })}
      </div>

      {!completion && (
        editing ? (
          <div style={{ marginTop: '.9rem', borderTop: '1px solid var(--border)', paddingTop: '.75rem' }}>
            {(session.exercices || []).map((ex, i) => {
              const exo = exercisesById[ex.exercise_id]
              return (
                <div key={i} style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginBottom: '.4rem' }}>
                  <span style={{ fontSize: '.8rem', flex: 1 }}>{exo?.name}</span>
                  <input type="number" placeholder="kg" value={results[i].charge_kg}
                    onChange={e => setResults(r => r.map((x, j) => j === i ? { ...x, charge_kg: e.target.value } : x))}
                    style={{ ...inp, width: 70 }} />
                  <input type="number" placeholder="reps" value={results[i].reps_faites}
                    onChange={e => setResults(r => r.map((x, j) => j === i ? { ...x, reps_faites: e.target.value } : x))}
                    style={{ ...inp, width: 70 }} />
                </div>
              )
            })}
            <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginTop: '.5rem' }}>
              <label style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>RPE</label>
              <input type="number" min={1} max={10} value={rpe} onChange={e => setRpe(parseInt(e.target.value)||0)} style={{ ...inp, width: 60 }} />
            </div>
            <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Commentaire (optionnel)"
              rows={2} style={{ ...inp, resize: 'vertical', marginTop: '.5rem' }} />
            <div style={{ display: 'flex', gap: '.5rem', justifyContent: 'flex-end', marginTop: '.6rem' }}>
              <button onClick={() => setEditing(false)} style={{ padding: '.4rem .9rem', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem' }}>Annuler</button>
              <button onClick={submit} disabled={saving} style={{ padding: '.4rem 1.1rem', borderRadius: 8, border: 'none', background: 'var(--gradient)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem', opacity: saving?.6:1 }}>
                {saving ? '…' : '✅ Valider la séance'}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} style={{
            marginTop: '.9rem', width: '100%', padding: '.5rem', borderRadius: 8, border: '1px dashed var(--border)',
            background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.82rem',
          }}>
            Marquer comme effectuée
          </button>
        )
      )}
    </div>
  )
}

export default function AthleteStrengthProgram() {
  const { profile } = useAuth()
  const [plan,        setPlan]        = useState(null)
  const [exercises,   setExercises]   = useState([])
  const [oneRM,       setOneRM]       = useState({})   // { exerciseId: latest kg }
  const [completions, setCompletions] = useState([])
  const [loading,      setLoading]    = useState(true)
  const [weekIdx,       setWeekIdx]   = useState(0)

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

  return (
    <div style={{ padding: '1.5rem', maxWidth: 680, margin: '0 auto' }}>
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

      {week?.seances?.length ? week.seances.map((s, sIdx) => (
        <SessionCard key={sIdx} session={s} exercisesById={exercisesById} oneRMByExercise={oneRM}
          onOneRMSaved={handleOneRMSaved}
          completion={completions.find(c => c.week_number === week.numero && c.session_index === sIdx)}
          onValidate={payload => validateSession(week.numero, sIdx, payload)} />
      )) : (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Aucune séance cette semaine.</p>
      )}
    </div>
  )
}

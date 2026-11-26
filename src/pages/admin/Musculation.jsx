import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { adminFetch } from '../../lib/adminFetch'
import { EXERCISE_CATEGORIES, MUSCLE_GROUPS, CONTRACTION_LABELS } from '../../lib/strength'
import LoadingSpinner from '../../components/UI/LoadingSpinner'

const inp = { width:'100%', padding:'.4rem .7rem', border:'1.5px solid var(--primary)',
  borderRadius:8, fontSize:'.875rem', fontFamily:'inherit', background:'var(--bg)',
  color:'var(--text)', outline:'none', boxSizing:'border-box' }

function ExerciseForm({ exercise, onSave, onCancel, saving }) {
  const [form, setForm] = useState(exercise || {
    code: '', name: '', category: 'push', muscle_group: 'pecs', movement: '', contraction: 'concentrique',
    equipment: '', instructions: '', coach_notes: '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
      <div style={{ display: 'flex', gap: '.6rem' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Code</label>
          <input style={inp} value={form.code} onChange={e => set('code', e.target.value)} placeholder="PUSH-09" />
        </div>
        <div style={{ flex: 2 }}>
          <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Nom</label>
          <input style={inp} value={form.name} onChange={e => set('name', e.target.value)} placeholder="Développé couché barre" />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '.6rem' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Catégorie</label>
          <select style={inp} value={form.category} onChange={e => set('category', e.target.value)}>
            {Object.entries(EXERCISE_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Contraction</label>
          <select style={inp} value={form.contraction} onChange={e => set('contraction', e.target.value)}>
            {Object.entries(CONTRACTION_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '.6rem' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Muscle</label>
          <select style={inp} value={form.muscle_group || ''} onChange={e => set('muscle_group', e.target.value)}>
            {Object.entries(MUSCLE_GROUPS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Mouvement</label>
          <input style={inp} value={form.movement || ''} onChange={e => set('movement', e.target.value)} placeholder="press horizontal, squat, hinge..." />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Équipement</label>
          <input style={inp} value={form.equipment || ''} onChange={e => set('equipment', e.target.value)} placeholder="Barre, Haltères..." />
        </div>
      </div>
      <div>
        <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Instructions</label>
        <textarea style={{ ...inp, resize: 'vertical' }} rows={3} value={form.instructions || ''} onChange={e => set('instructions', e.target.value)} />
      </div>
      <div>
        <label style={{ fontSize: '.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '.25rem' }}>Note coach</label>
        <textarea style={{ ...inp, resize: 'vertical' }} rows={2} value={form.coach_notes || ''} onChange={e => set('coach_notes', e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: '.6rem', justifyContent: 'flex-end', marginTop: '.4rem' }}>
        <button onClick={onCancel} style={{ padding: '.5rem 1rem', borderRadius: 8, border: '1px solid var(--border)', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.85rem' }}>
          Annuler
        </button>
        <button onClick={() => onSave(form)} disabled={saving || !form.code || !form.name} style={{ padding: '.5rem 1.25rem', borderRadius: 8, border: 'none', background: 'var(--gradient)', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.85rem', fontWeight: 700, opacity: saving ? .6 : 1 }}>
          {saving ? 'Sauvegarde…' : '💾 Enregistrer'}
        </button>
      </div>
    </div>
  )
}

function ExerciseCard({ ex, expanded, onToggle, onEdit, onDelete }) {
  const cat = EXERCISE_CATEGORIES[ex.category] || { label: ex.category, icon: '•', color: '#8B2FC9' }
  return (
    <div onClick={onToggle} style={{
      background: 'rgba(255,255,255,.04)', border: `1px solid ${expanded ? cat.color + '55' : 'rgba(255,255,255,.07)'}`,
      borderRadius: 10, padding: '1rem 1.1rem', cursor: 'pointer', transition: 'border-color .15s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'monospace', fontSize: '.75rem', fontWeight: 700, color: cat.color, background: cat.color + '18', borderRadius: 5, padding: '1px 7px' }}>
          {ex.code}
        </span>
        <span style={{ fontWeight: 600, fontSize: '.95rem', color: '#fff', flex: 1 }}>{ex.name}</span>
        <span style={{ fontSize: '.75rem', color: 'rgba(255,255,255,.45)', background: 'rgba(255,255,255,.06)', borderRadius: 5, padding: '1px 7px' }}>
          {cat.icon} {cat.label}
        </span>
        {ex.muscle_group && MUSCLE_GROUPS[ex.muscle_group] && (
          <span style={{ fontSize: '.75rem', color: 'rgba(255,255,255,.45)', background: 'rgba(255,255,255,.06)', borderRadius: 5, padding: '1px 7px' }}>
            {MUSCLE_GROUPS[ex.muscle_group].icon} {MUSCLE_GROUPS[ex.muscle_group].label}
          </span>
        )}
        {ex.contraction && (
          <span style={{ fontSize: '.75rem', color: 'rgba(255,255,255,.45)', background: 'rgba(255,255,255,.06)', borderRadius: 5, padding: '1px 7px' }}>
            {CONTRACTION_LABELS[ex.contraction] || ex.contraction}
          </span>
        )}
        <span style={{ color: 'rgba(255,255,255,.3)', fontSize: '.8rem' }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '.55rem' }} onClick={e => e.stopPropagation()}>
          {ex.movement && (
            <div><span style={{ fontSize: '.7rem', fontWeight: 700, color: 'rgba(255,255,255,.35)', textTransform: 'uppercase', letterSpacing: '.08em' }}>Mouvement</span>
              <p style={{ margin: '.2rem 0 0', fontSize: '.85rem', color: 'rgba(255,255,255,.75)' }}>{ex.movement}{ex.equipment ? ` · ${ex.equipment}` : ''}</p>
            </div>
          )}
          {ex.instructions && (
            <div><span style={{ fontSize: '.7rem', fontWeight: 700, color: 'rgba(255,255,255,.35)', textTransform: 'uppercase', letterSpacing: '.08em' }}>Instructions</span>
              <p style={{ margin: '.2rem 0 0', fontSize: '.88rem', color: '#fff', lineHeight: 1.55 }}>{ex.instructions}</p>
            </div>
          )}
          {ex.coach_notes && (
            <div style={{ background: 'rgba(139,47,201,.12)', border: '1px solid rgba(139,47,201,.25)', borderRadius: 7, padding: '.6rem .85rem' }}>
              <span style={{ fontSize: '.7rem', fontWeight: 700, color: '#8B2FC9', textTransform: 'uppercase', letterSpacing: '.08em' }}>Note coach</span>
              <p style={{ margin: '.2rem 0 0', fontSize: '.85rem', color: 'rgba(255,255,255,.8)', fontStyle: 'italic' }}>{ex.coach_notes}</p>
            </div>
          )}
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '.3rem' }}>
            <button onClick={() => onEdit(ex)} style={{ padding: '.35rem .8rem', borderRadius: 7, border: '1px solid var(--border)', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem' }}>
              ✏️ Modifier
            </button>
            <button onClick={() => onDelete(ex)} style={{ padding: '.35rem .8rem', borderRadius: 7, border: '1px solid rgba(239,68,68,.3)', background: 'rgba(239,68,68,.08)', color: '#FCA5A5', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem' }}>
              🗑️ Supprimer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminMusculation() {
  const [exercises, setExercises] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [category,  setCategory]  = useState('all')
  const [muscle,    setMuscle]    = useState('all')
  const [search,    setSearch]    = useState('')
  const [expanded,  setExpanded]  = useState(null)
  const [editing,   setEditing]   = useState(null)   // null | 'new' | exercise object
  const [saving,    setSaving]    = useState(false)

  async function load() {
    const { data } = await supabase.from('strength_exercises').select('*').order('code')
    setExercises(data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function save(form) {
    setSaving(true)
    try {
      if (editing === 'new') {
        await adminFetch('/api/admin/strength-exercises', { method: 'POST', body: JSON.stringify(form) })
      } else {
        await adminFetch(`/api/admin/strength-exercises/${editing.id}`, { method: 'PATCH', body: JSON.stringify(form) })
      }
      setEditing(null)
      await load()
    } catch (err) {
      alert('Erreur : ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(ex) {
    if (!window.confirm(`Supprimer "${ex.name}" ?`)) return
    try {
      await adminFetch(`/api/admin/strength-exercises/${ex.id}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      alert('Erreur : ' + err.message)
    }
  }

  if (loading) return <LoadingSpinner />

  const filtered = exercises.filter(ex => {
    if (category !== 'all' && ex.category !== category) return false
    if (muscle !== 'all' && ex.muscle_group !== muscle) return false
    if (search) {
      const q = search.toLowerCase()
      return ex.code?.toLowerCase().includes(q) || ex.name?.toLowerCase().includes(q) || ex.movement?.toLowerCase().includes(q)
    }
    return true
  })

  return (
    <div style={{ padding: '1.5rem', maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '.75rem' }}>
        <h2 style={{ margin: 0 }}>🏋️ Musculation — Bibliothèque d'exercices</h2>
        <button onClick={() => setEditing('new')} style={{ padding: '.5rem 1.1rem', borderRadius: 8, border: 'none', background: 'var(--gradient)', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.85rem', fontWeight: 700 }}>
          + Ajouter un exercice
        </button>
      </div>

      <div style={{ display: 'flex', gap: '.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {['all', ...Object.keys(EXERCISE_CATEGORIES)].map(c => (
          <button key={c} onClick={() => setCategory(c)} style={{
            padding: '.35rem .9rem', borderRadius: 99, fontSize: '.8rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            border: `1px solid ${category === c ? 'var(--primary)' : 'var(--border)'}`,
            background: category === c ? 'rgba(139,47,201,.15)' : 'transparent',
            color: category === c ? 'var(--primary)' : 'var(--text-muted)',
          }}>
            {c === 'all' ? 'Tous' : `${EXERCISE_CATEGORIES[c].icon} ${EXERCISE_CATEGORIES[c].label}`}
          </button>
        ))}
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…"
          style={{ ...inp, flex: 1, minWidth: 160, maxWidth: 260 }} />
      </div>

      <div style={{ display: 'flex', gap: '.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {['all', ...Object.keys(MUSCLE_GROUPS)].map(m => (
          <button key={m} onClick={() => setMuscle(m)} style={{
            padding: '.3rem .8rem', borderRadius: 8, fontSize: '.78rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            border: `1px solid ${muscle === m ? '#60A5FA' : 'var(--border)'}`,
            background: muscle === m ? 'rgba(59,130,246,.15)' : 'var(--surface-2)',
            color: muscle === m ? '#60A5FA' : 'var(--text-muted)',
          }}>
            {m === 'all' ? 'Tous muscles' : `${MUSCLE_GROUPS[m].icon} ${MUSCLE_GROUPS[m].label}`}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
        {filtered.length === 0 && (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Aucun exercice.</p>
        )}
        {filtered.map(ex => (
          <ExerciseCard key={ex.id} ex={ex} expanded={expanded === ex.id}
            onToggle={() => setExpanded(expanded === ex.id ? null : ex.id)}
            onEdit={setEditing} onDelete={remove} />
        ))}
      </div>

      {editing && (
        <div className="modal-overlay center" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="modal center-modal" style={{ maxWidth: 560, width: '95vw', padding: '1.5rem' }}>
            <h3 style={{ marginTop: 0 }}>{editing === 'new' ? 'Nouvel exercice' : `Modifier — ${editing.name}`}</h3>
            <ExerciseForm exercise={editing === 'new' ? null : editing} onSave={save} onCancel={() => setEditing(null)} saving={saving} />
          </div>
        </div>
      )}
    </div>
  )
}

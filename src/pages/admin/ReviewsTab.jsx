import { useEffect, useState } from 'react'
import { Eye, EyeOff, Star, Trash2 } from 'lucide-react'
import { Stars } from '../../components/Stars'
import { supabase } from '../../lib/supabase'
import { dateShort } from '../../lib/format'
import { friendly } from './ui'

export default function ReviewsTab({ flash }) {
  const [list, setList] = useState(null)
  const [missing, setMissing] = useState(false)
  const load = async () => {
    const { data, error } = await supabase.from('reviews').select('*').order('created_at', { ascending: false })
    if (error) return setMissing(true)
    setList(data || [])
  }
  useEffect(() => { load() }, [])

  const setStatus = async (r, status) => {
    const { error } = await supabase.from('reviews').update({ status }).eq('id', r.id)
    flash(error ? friendly(error) : status === 'oculta' ? 'Reseña oculta' : 'Reseña visible')
    load()
  }
  const del = async (r) => {
    if (!confirm('¿Eliminar esta reseña para siempre?')) return
    const { error } = await supabase.from('reviews').delete().eq('id', r.id)
    flash(error ? friendly(error) : 'Reseña eliminada')
    load()
  }

  if (missing) return <div className="adm-box"><p className="notice">Falta ejecutar <code>009_resenas_usuarios.sql</code> en Supabase para activar las reseñas.</p></div>
  if (!list) return <div className="skeleton tall" />
  const vis = list.filter((r) => r.status === 'visible')
  const avg = vis.length ? (vis.reduce((a, r) => a + r.rating, 0) / vis.length).toFixed(1) : '—'

  return (
    <>
      <div className="adm-stats three">
        <div className="adm-stat static"><b>{avg}</b><small>Promedio</small></div>
        <div className="adm-stat static"><b>{vis.length}</b><small>Visibles</small></div>
        <div className="adm-stat static"><b>{list.length - vis.length}</b><small>Ocultas</small></div>
      </div>
      <p className="adm-hint">Los clientes pueden calificar cuando su pedido figura como <b>entregado</b>. Aquí puedes ocultar o eliminar lo que no corresponda.</p>
      {list.length === 0 ? (
        <div className="adm-empty"><Star size={26} /><h3>Aún no hay reseñas</h3><p>Aparecerán cuando un cliente califique su compra entregada.</p></div>
      ) : (
        <div className="adm-list">
          {list.map((r) => (
            <article key={r.id} className={`adm-review ${r.status === 'oculta' ? 'off' : ''}`}>
              <header>
                <div><b>{r.author_name}</b><small>{dateShort(r.created_at)}{r.product_title ? ` · ${r.product_title}` : ''}</small></div>
                <Stars n={r.rating} />
              </header>
              {r.comment && <p>{r.comment}</p>}
              <footer>
                <span className={`status-pill s-${r.status === 'visible' ? 'disponible' : 'oculto'}`}>{r.status === 'visible' ? 'Visible' : 'Oculta'}</span>
                <div className="row">
                  <button className="btn sm" onClick={() => setStatus(r, r.status === 'visible' ? 'oculta' : 'visible')}>{r.status === 'visible' ? <><EyeOff size={15} /> Ocultar</> : <><Eye size={15} /> Mostrar</>}</button>
                  <button className="btn sm ghost danger" onClick={() => del(r)} aria-label="Eliminar reseña"><Trash2 size={15} /></button>
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  )
}

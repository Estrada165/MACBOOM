import { useCallback, useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { supabase, noDb } from '../lib/supabase'
import { dateShort } from '../lib/format'
import { Stars, StarsInput } from './Stars'
import Modal from './ui/Modal'
import Reveal from './ui/Reveal'

const authorOf = (user, profile) => {
  const base = (profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Cliente').trim()
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1)
  const [a, b] = base.split(/\s+/)
  return (b ? `${cap(a)} ${b[0].toUpperCase()}.` : cap(a)).slice(0, 60)
}

// Pedidos entregados de la persona que inició sesión y todavía no tienen reseña
export function usePendingReviews() {
  const [pending, setPending] = useState([])
  const [user, setUser] = useState(null)
  const load = useCallback(async () => {
    if (noDb) return
    const { data: { session } } = await supabase.auth.getSession()
    setUser(session?.user || null)
    if (!session) return setPending([])
    const [o, r] = await Promise.all([supabase.rpc('my_orders'), supabase.from('reviews').select('order_id').eq('user_id', session.user.id)])
    if (o.error || r.error) return setPending([])
    const done = new Set((r.data || []).map((x) => x.order_id))
    setPending((o.data || []).filter((x) => x.status === 'entregado' && !done.has(x.id)))
  }, [])
  useEffect(() => {
    load()
    if (noDb) return
    const { data: sub } = supabase.auth.onAuthStateChange(() => load())
    return () => sub.subscription.unsubscribe()
  }, [load])
  return { pending, user, reload: load }
}

export function ReviewModal({ order, user, onClose, onDone }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const send = async (e) => {
    e.preventDefault()
    if (!rating) return setErr('Elige cuántas estrellas le das.')
    setBusy(true); setErr('')
    const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
    const { error } = await supabase.from('reviews').insert({
      user_id: user.id, order_id: order.id, author_name: authorOf(user, profile), rating,
      comment: comment.trim() || null, product_title: order.product_title,
    })
    setBusy(false)
    if (error) return setErr(error.code === '23505' ? 'Ya calificaste esta compra. ¡Gracias!' : 'No pudimos guardar tu reseña. Inténtalo de nuevo.')
    onDone?.()
    onClose()
  }

  return (
    <Modal title="Califica tu compra" subtitle={order.product_title} onClose={onClose} size="md">
      <form className="rv-form" onSubmit={send}>
        <StarsInput value={rating} onChange={setRating} />
        <label className="fld"><span>Cuéntanos cómo te fue (opcional)</span>
          <textarea rows={4} maxLength={600} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="El equipo, la atención, el envío…" />
          <small className="muted">{comment.length}/600 · Se muestra tu nombre y la inicial de tu apellido.</small>
        </label>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Enviando…' : 'Publicar reseña'}</button>
      </form>
    </Modal>
  )
}

// Sección pública (inicio): se oculta mientras no haya reseñas.
export default function Reviews() {
  const [list, setList] = useState([])
  const [all, setAll] = useState(false)
  useEffect(() => {
    if (noDb) return
    supabase.from('reviews').select('id,author_name,rating,comment,product_title,created_at').eq('status', 'visible').order('created_at', { ascending: false }).limit(60)
      .then(({ data }) => setList(data || []))
  }, [])
  if (!list.length) return null
  const avg = (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1)
  const per = typeof window !== 'undefined' && window.innerWidth < 700 ? 3 : 4
  const shown = all ? list : list.slice(0, per)

  return (
    <section className="wrap section" aria-labelledby="rv-h">
      <Reveal className="section-head">
        <div>
          <h2 id="rv-h">Lo que dicen nuestros clientes</h2>
          <p>Opiniones de personas que ya recibieron su equipo.</p>
        </div>
        <div className="rv-sum"><b>{avg}</b><Stars n={Math.round(avg)} /><small>{list.length} {list.length === 1 ? 'reseña' : 'reseñas'}</small></div>
      </Reveal>
      <div className="rv-grid">
        {shown.map((r) => (
          <article key={r.id} className="rv-card">
            <Stars n={r.rating} size={15} />
            {r.comment && <p>{r.comment}</p>}
            <footer><b>{r.author_name}</b><small>{dateShort(r.created_at)}{r.product_title ? ` · ${r.product_title}` : ''}</small></footer>
          </article>
        ))}
      </div>
      {list.length > per && (
        <div className="rv-more"><button type="button" className="btn" onClick={() => setAll((a) => !a)} aria-expanded={all}>{all ? 'Ver menos' : `Ver más reseñas (${list.length - per})`} <ChevronDown size={16} style={{ transform: all ? 'rotate(180deg)' : 'none' }} /></button></div>
      )}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Star, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { ReviewModal, usePendingReviews } from './Reviews'

const KEY = 'mb-review-dismissed'
const seen = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

// Cuando un pedido pasa a "entregado", la próxima vez que la persona entra se le invita a calificar (se puede descartar).
export default function ReviewPrompt() {
  const { pending, user, reload } = usePendingReviews()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(seen())
  const [open, setOpen] = useState(false)
  const [late, setLate] = useState(false)
  useEffect(() => { const t = setTimeout(() => setLate(true), 2500); return () => clearTimeout(t) }, [])
  const order = pending.find((o) => !hidden.includes(o.id))
  if (!order || !late || pathname.startsWith('/admin') || pathname === '/cuenta') return null
  const dismiss = () => { const n = [...hidden, order.id]; setHidden(n); try { localStorage.setItem(KEY, JSON.stringify(n)) } catch {} }

  return (
    <>
      <aside className="rv-prompt" role="complementary" aria-label="Califica tu compra">
        <span className="ic"><Star size={18} /></span>
        <div><b>¿Cómo te fue con tu equipo?</b><small>Tu opinión ayuda a otras personas a decidir.</small></div>
        <button type="button" className="btn sm primary" onClick={() => setOpen(true)}>Calificar</button>
        <button type="button" className="rv-x" onClick={dismiss} aria-label="Ahora no"><X size={16} /></button>
      </aside>
      {open && <ReviewModal order={order} user={user} onClose={() => setOpen(false)} onDone={reload} />}
    </>
  )
}

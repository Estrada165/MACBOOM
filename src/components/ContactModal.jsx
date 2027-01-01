import { useEffect, useState } from 'react'
import { MessageCircle, Send, User, MapPin } from 'lucide-react'
import Modal from './ui/Modal'
import Select from './ui/Select'
import { WhatsAppIcon } from './ui/Brand'
import { useCart } from '../lib/cart'
import { useCatalog } from '../lib/hooks'
import { FALLBACK_CATEGORIES, wa } from '../config'
import { money } from '../lib/format'
import { supabase } from '../lib/supabase'
import { onlyLetters } from '../lib/input'
import PayMethods from './ui/PayMethods'
import { consultaMessage, orderMessage } from '../lib/waText'

const KEY = 'mb-contacto'
const BUDGETS = ['Hasta S/ 2,000', 'S/ 2,000 a 3,500', 'S/ 3,500 a 5,500', 'Más de S/ 5,500', 'Aún no lo sé']

export default function ContactModal() {
  const cart = useCart()
  const { categories } = useCatalog()
  const cats = categories.length ? categories : FALLBACK_CATEGORIES
  const [state, setState] = useState(null) // { mode, subject }
  const [f, setF] = useState(() => {
    try { return { name: '', city: '', category: '', model: '', budget: '', notes: '', ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { name: '', city: '', category: '', model: '', budget: '', notes: '' } }
  })
  const [err, setErr] = useState('')

  useEffect(() => {
    const on = (e) => {
      setErr(''); setState({ mode: 'consulta', ...e.detail })
      supabase?.auth.getSession().then(({ data }) => {
        const m = data?.session?.user?.user_metadata || {}
        const name = m.full_name || m.name || '', city = m.city || ''
        if (name || city) setF((x) => ({ ...x, name: name || x.name, city: city || x.city }))
      }).catch(() => {})
    }
    window.addEventListener('mb:contact', on)
    return () => window.removeEventListener('mb:contact', on)
  }, [])

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const setL = (k) => (e) => setF((x) => ({ ...x, [k]: onlyLetters(e.target.value) }))
  const close = () => setState(null)
  const order = state?.mode === 'order'

  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim() || !f.city.trim()) return setErr('Escribe tu nombre y tu ciudad para atenderte mejor.')
    try { localStorage.setItem(KEY, JSON.stringify({ name: f.name, city: f.city })) } catch {}
    const name = f.name.trim(), city = f.city.trim()
    let text
    if (order) text = orderMessage({ name, city, items: cart.items, total: cart.total })
    else text = consultaMessage({ name, city, subject: state.subject, category: cats.find((c) => c.slug === f.category)?.name, model: f.model.trim(), budget: f.budget, notes: f.notes.trim() })
    window.open(wa(text), '_blank', 'noopener')
    close()
    if (order) cart.setOpen(false)
  }

  return (
    <Modal
      open={!!state}
      onClose={close}
      size="md"
      title={order ? 'Antes de enviar tu pedido' : state?.title || 'Consulta o cotización'}
      subtitle={order ? 'Así el asesor sabe con quién habla y desde dónde.' : 'Cuéntanos qué buscas y te respondemos por WhatsApp. Si no está en el catálogo, lo cotizamos y lo traemos.'}
    >
      {!order && (
        <ul className="cf-perks">
          <li><b>Sin compromiso</b><small>Solo orientamos</small></li>
          <li><b>Persona real</b><small>No es un bot</small></li>
          <li><b>Si no hay, lo traemos</b><small>Cotizamos desde EE. UU.</small></li>
        </ul>
      )}
      <form className="contact-form" onSubmit={submit}>
        <div className="cf-grid">
          <label className="fld"><span><User size={13} /> Tu nombre</span><input value={f.name} onChange={setL('name')} maxLength={60} autoComplete="name" placeholder="Ej. Carlos Pérez" /></label>
          <label className="fld"><span><MapPin size={13} /> Ciudad</span><input value={f.city} onChange={setL('city')} maxLength={40} autoComplete="address-level2" placeholder="Ej. Ica, Lima, Piura" /></label>
        </div>
        {!order && (
          <>
            <div className="cf-grid">
              <label className="fld"><span>Categoría</span>
                <Select value={f.category} onChange={set('category')} placeholder="Elige una">
                  {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </Select>
              </label>
              <label className="fld"><span>Presupuesto aproximado</span>
                <Select value={f.budget} onChange={set('budget')} placeholder="Elige un rango">
                  {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
                </Select>
              </label>
            </div>
            <label className="fld"><span>¿Qué equipo buscas?</span><input value={f.model} onChange={set('model')} placeholder="Ej. MacBook Air M2 de 16 GB, pantalla 13 pulgadas" /></label>
            <label className="fld"><span>Algo más que debamos saber (opcional)</span><textarea value={f.notes} onChange={set('notes')} rows={3} placeholder="Para qué lo usarás, color, si lo necesitas con urgencia…" /></label>
          </>
        )}
        {order && <div className="cf-sum"><span><b>{cart.items.length} equipo{cart.items.length === 1 ? '' : 's'}</b><small>Total referencial</small></span><strong>{money(cart.total)}</strong></div>}
        {order && <PayMethods />}
        {err && <p className="cf-err" role="alert">{err}</p>}
        <button className="btn wa big" type="submit"><WhatsAppIcon size={19} /> {order ? 'Enviar pedido por WhatsApp' : 'Enviar consulta por WhatsApp'}</button>
        <small className="muted">No pagas en línea. Se abre WhatsApp con tu mensaje listo para enviar.</small>
      </form>
    </Modal>
  )
}

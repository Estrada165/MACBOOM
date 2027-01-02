import { useCallback, useEffect, useState } from 'react'
import { Bell, ClipboardList, FileWarning, UserPlus, Wallet } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { money } from '../../lib/format'
import { adminAlertPrefs } from '../../lib/prefs'
import Modal from '../../components/ui/Modal'

const DAY = 86400000
const MISSING = [['pickup_key', 'clave de recojo'], ['receipt_url', 'boleta'], ['shalom_ticket_url', 'ticket de Shalom'], ['shalom_label_url', 'rótulo'], ['product_serial', 'serie del equipo']]
const MISSING_MEET = [['meet_point', 'punto de encuentro'], ['receipt_url', 'boleta'], ['product_serial', 'serie del equipo']]
const ICON = { balance: Wallet, missing: FileWarning, users: UserPlus, orders: ClipboardList }

// Avisos del panel calculados con los datos de la tienda (sin servidor extra).
export function useAdminAlerts(uid) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    if (!uid) { setLoading(false); return }
    const COLS = 'id,code,customer_name,status,agreed_price,pickup_key,receipt_url,shalom_ticket_url,shalom_label_url,product_serial,created_at,order_payments(amount,paid_at)'
    const ordersQ = async () => {
      const r = await supabase.from('orders').select(`${COLS},delivery_type,meet_point,meet_at`).order('created_at', { ascending: false }).limit(200)
      return r.error ? supabase.from('orders').select(COLS).order('created_at', { ascending: false }).limit(200) : r
    }
    const [o, u] = await Promise.all([
      ordersQ(),
      supabase.from('profiles').select('id,full_name,email,role,created_at').order('created_at', { ascending: false }).limit(15),
    ])
    const now = Date.now()
    const out = []
    for (const r of o.data || []) {
      if (r.status === 'cancelado') continue
      const paid = (r.order_payments || []).reduce((s, p) => s + Number(p.amount), 0)
      const total = Number(r.agreed_price)
      const last = (r.order_payments || []).map((p) => +new Date(p.paid_at)).sort((a, b) => b - a)[0]
      const open = !['entregado'].includes(r.status)
      if (open && paid > 0 && paid < total && last && now - last >= 7 * DAY)
        out.push({ id: `b${r.id}`, type: 'balance', order: r.id, title: `${r.code} · saldo pendiente`, text: `${r.customer_name} debe ${money(total - paid)}. Último pago hace ${Math.floor((now - last) / DAY)} días.` })
      const done = paid >= total || ['listo_recojo', 'entregado'].includes(r.status)
      const meet = r.delivery_type === 'contraentrega'
      const miss = (meet ? MISSING_MEET : MISSING).filter(([k]) => !r[k]).map(([, l]) => l)
      if (meet && r.status !== 'entregado' && r.meet_at) {
        const dt = +new Date(r.meet_at) - now
        if (dt < -3 * 3600000) out.push({ id: `e${r.id}`, type: 'orders', order: r.id, title: `${r.code} · entrega pasada`, text: `${r.customer_name}: la hora acordada ya pasó y el pedido sigue sin entregarse.` })
        else if (dt < 36 * 3600000) out.push({ id: `e${r.id}`, type: 'orders', order: r.id, title: `${r.code} · entrega ${dt < 12 * 3600000 ? 'hoy' : 'mañana'}`, text: `${r.customer_name} · cobrar ${money(Math.max(0, total - paid))} al entregar.` })
      }
      if (done && miss.length) out.push({ id: `m${r.id}`, type: 'missing', order: r.id, title: `${r.code} · faltan datos`, text: `Completo, pero falta: ${miss.join(', ')}.` })
      if (now - +new Date(r.created_at) < DAY) out.push({ id: `o${r.id}`, type: 'orders', order: r.id, title: `${r.code} · pedido nuevo`, text: `${r.customer_name} · ${money(total)}` })
    }
    for (const p of u.data || []) {
      if (p.role === 'customer' && now - +new Date(p.created_at) < 3 * DAY) out.push({ id: `u${p.id}`, type: 'users', title: 'Usuario nuevo', text: `${p.full_name || 'Sin nombre'} · ${p.email || ''}`, tab: 'usuarios' })
    }
    const pf = adminAlertPrefs(uid)
    setItems(out.filter((i) => pf[i.type]))
    setLoading(false)
  }, [uid])
  useEffect(() => { load() }, [load])
  return { items, loading, reload: load }
}

export function AlertsButton({ count, onClick }) {
  return (
    <button type="button" className="adm-ic" onClick={onClick} aria-label={count ? `Avisos, ${count} pendientes` : 'Avisos'}>
      <Bell size={18} />{count > 0 && <i className="adm-dot">{count > 9 ? '9+' : count}</i>}
    </button>
  )
}

export function AlertsModal({ items, loading, onClose, onOpen }) {
  return (
    <Modal title="Avisos del panel" subtitle="Lo que pide tu atención ahora." size="md" onClose={onClose}>
      {loading ? <div className="skeleton tall" /> : items.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>Todo al día. No hay avisos pendientes.</p>
      ) : (
        <ul className="al-list">
          {items.map((i) => {
            const Icon = ICON[i.type] || Bell
            return (
              <li key={i.id}>
                <button type="button" onClick={() => onOpen(i)}>
                  <span className={`al-ic ${i.type}`}><Icon size={18} /></span>
                  <span className="al-t"><b>{i.title}</b><small>{i.text}</small></span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="muted al-foot">Puedes elegir qué avisos ver en Cuenta → App y avisos.</p>
    </Modal>
  )
}

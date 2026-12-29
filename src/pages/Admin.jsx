import { useEffect, useState } from 'react'
import { supabase, isDemo } from '../lib/supabase'
import { demoOrders } from '../lib/demo'
import { ORDER_STATUS } from '../config'
import { money } from '../lib/format'

// Panel base: pedidos, estados y modo "En vivo". Pagos, precios por pedido, regalos y
// métodos de pago se agregan sobre esta misma estructura (ver README, Fase 1).
export default function Admin() {
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(isDemo)
  const [orders, setOrders] = useState(isDemo ? demoOrders : [])
  const [live, setLive] = useState({ active: false, title: '', url: '', id: null })
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (isDemo) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (isDemo || !session) return
    supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setIsAdmin(data?.role === 'admin'))
  }, [session])

  useEffect(() => {
    if (isDemo || !isAdmin) return
    supabase
      .from('orders')
      .select('id,code,customer_name,status,agreed_price,products(title),order_payments(amount)')
      .order('created_at', { ascending: false })
      .then(({ data }) =>
        setOrders(
          (data || []).map((o) => ({
            ...o,
            product: o.products?.title,
            paid: (o.order_payments || []).reduce((s, p) => s + Number(p.amount), 0),
          }))
        )
      )
    supabase
      .from('live_sessions')
      .select('*')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => data && setLive(data))
  }, [isAdmin])

  const flash = (t) => {
    setMsg(t)
    setTimeout(() => setMsg(''), 2200)
  }

  const setStatus = async (o, status) => {
    setOrders((cur) => cur.map((x) => (x.id === o.id ? { ...x, status } : x)))
    if (isDemo) return flash('Demo: cambio local')
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id)
    if (error) return flash('No se pudo guardar')
    await supabase.from('order_events').insert({ order_id: o.id, stage: status, label: ORDER_STATUS[status] })
    flash('Estado actualizado · el cliente lo verá en su seguimiento')
  }

  const saveLive = async (patch) => {
    const next = { ...live, ...patch }
    setLive(next)
    if (isDemo) return flash('Demo: cambio local')
    const row = { active: next.active, title: next.title, url: next.url }
    const q = next.id ? supabase.from('live_sessions').update(row).eq('id', next.id) : supabase.from('live_sessions').insert(row)
    const { error } = await q
    flash(error ? 'No se pudo guardar' : next.active ? 'Banner EN VIVO activado' : 'Banner desactivado')
  }

  if (!isDemo && !session)
    return (
      <div className="wrap section narrow">
        <h1>Panel de administración</h1>
        <button
          className="btn primary big"
          onClick={() => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } })}
        >
          Entrar con Google
        </button>
      </div>
    )

  if (!isAdmin)
    return (
      <div className="wrap section narrow">
        <h1>Sin acceso</h1>
        <p className="notice">Esta cuenta no tiene permisos de administrador.</p>
      </div>
    )

  return (
    <div className="wrap section">
      <h1>Panel de administración {isDemo && <small className="muted">(demo)</small>}</h1>
      {msg && <div className="toast" role="status">{msg}</div>}

      <section className="glass panel">
        <h2>Banner “En vivo ahora”</h2>
        <div className="form-row">
          <label>
            Título
            <input value={live.title || ''} onChange={(e) => setLive({ ...live, title: e.target.value })} placeholder="Live de MacBoom" />
          </label>
          <label>
            Enlace del live (TikTok)
            <input value={live.url || ''} onChange={(e) => setLive({ ...live, url: e.target.value })} placeholder="https://www.tiktok.com/@…/live" />
          </label>
          <button className={`btn ${live.active ? 'danger' : 'primary'}`} onClick={() => saveLive({ active: !live.active })}>
            {live.active ? 'Terminar live' : 'Activar banner'}
          </button>
        </div>
      </section>

      <section className="glass panel">
        <h2>Pedidos</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Código</th><th>Cliente</th><th>Equipo</th><th>Pagado</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.code}</td>
                  <td>{o.customer_name}</td>
                  <td>{o.product}</td>
                  <td>{money(o.paid)} / {money(o.agreed_price)}</td>
                  <td>
                    <select value={o.status} onChange={(e) => setStatus(o, e.target.value)}>
                      {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan="5" className="muted">Sin pedidos todavía.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

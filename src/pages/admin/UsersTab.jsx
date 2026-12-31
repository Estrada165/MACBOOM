import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, KeyRound, Mail, Search, ShieldCheck } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { dateShort, money } from '../../lib/format'
import { ORDER_STATUS } from '../../config'
import { Modal, StatusPill, friendly } from './ui'

export default function UsersTab({ flash }) {
  const [list, setList] = useState(null)
  const [missing, setMissing] = useState(false)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [orders, setOrders] = useState([])
  const [temp, setTemp] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.rpc('admin_users').then(({ data, error }) => (error ? setMissing(true) : setList(data || [])))
  }, [])
  useEffect(() => {
    if (!open) return
    setOrders([])
    supabase.rpc('admin_user_orders', { uid: open.id }).then(({ data }) => setOrders(data || []))
  }, [open])

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (list || []).filter((u) => !t || `${u.full_name || ''} ${u.email || ''}`.toLowerCase().includes(t))
  }, [list, q])

  const sendReset = async (u) => {
    if (!u.email) return flash('Este usuario no tiene correo registrado')
    const { error } = await supabase.auth.resetPasswordForEmail(u.email, { redirectTo: `${window.location.origin}/cuenta` })
    flash(error ? friendly(error) : `Enlace de restablecimiento enviado a ${u.email}`)
  }

  const makeTemp = async (u) => {
    if (!window.confirm(`Se cambiará la contraseña de ${u.email}. La actual dejará de funcionar. ¿Continuar?`)) return
    setBusy(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const r = await fetch('/api/admin-password', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` }, body: JSON.stringify({ userId: u.id }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error === 'sin_service_role' ? 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en Vercel y volver a desplegar.' : j.error || 'No se pudo generar la contraseña')
      setTemp(j.password)
    } catch (e) { flash(e.message) }
    setBusy(false)
  }
  const copyTemp = async () => { try { await navigator.clipboard.writeText(temp); flash('Contraseña copiada') } catch { flash('Cópiala manualmente') } }

  if (missing) return <div className="adm-box"><p className="notice">Falta ejecutar <code>009_resenas_usuarios.sql</code> en Supabase para ver la lista de usuarios.</p></div>
  if (!list) return <div className="skeleton tall" />

  return (
    <>
      <div className="adm-tools">
        <label className="adm-search"><Search size={17} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o correo" aria-label="Buscar usuario" /></label>
        <span className="muted">{shown.length} de {list.length} usuarios</span>
      </div>
      <div className="adm-box flush">
        {shown.length === 0 ? (
          <div className="adm-empty"><h3>Sin resultados</h3><p>Prueba con otro nombre o correo.</p></div>
        ) : (
          <div className="table-wrap">
            <table className="table adm-table">
              <thead><tr><th>Usuario</th><th>Registro</th><th>Compras</th><th>Entregadas</th><th /></tr></thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u.id} className="click" onClick={() => setOpen(u)}>
                    <td><b>{u.full_name || 'Sin nombre'}</b>{u.role === 'admin' && <span className="adm-tag"><ShieldCheck size={12} /> Admin</span>}<small className="cell-sub">{u.email}</small></td>
                    <td>{dateShort(u.created_at)}</td>
                    <td>{u.orders_count}</td>
                    <td>{u.delivered_count}</td>
                    <td className="adm-go">Ver</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && (
        <Modal title={open.full_name || 'Usuario'} subtitle={open.email} onClose={() => (setOpen(null), setTemp(null))}>
          <div className="adm-kv">
            <div><small>Se registró</small><b>{dateShort(open.created_at)}</b></div>
            <div><small>Compras</small><b>{open.orders_count}</b></div>
            <div><small>Última compra</small><b>{open.last_order ? dateShort(open.last_order) : '—'}</b></div>
          </div>
          <h3 className="adm-h3">Historial de compras</h3>
          {orders.length === 0 ? <p className="muted">Todavía no tiene compras.</p> : (
            <ul className="adm-hist">
              {orders.map((o) => (
                <li key={o.code}><div><b>{o.product_title}</b><small>{o.code} · {dateShort(o.created_at)}</small></div><div className="r"><span>{money(o.agreed_price)}</span><StatusPill value={o.status} labels={ORDER_STATUS} /></div></li>
              ))}
            </ul>
          )}
          <h3 className="adm-h3">Acceso a la cuenta</h3>
          <p className="adm-hint">Las contraseñas actuales no se pueden ver (se guardan cifradas). Si el cliente la olvidó, envíale un enlace o genera una contraseña temporal para dársela por WhatsApp; que la cambie al entrar.</p>
          {temp && (
            <div className="adm-temp" role="status">
              <small>Contraseña temporal (se muestra una sola vez)</small>
              <code>{temp}</code>
              <button type="button" className="btn sm" onClick={copyTemp}><Copy size={15} /> Copiar</button>
            </div>
          )}
          <div className="row">
            {open.role !== 'admin' && <button className="btn" disabled={busy} onClick={() => makeTemp(open)}><KeyRound size={16} /> {busy ? 'Generando…' : 'Generar contraseña temporal'}</button>}
            <button className="btn primary" onClick={() => sendReset(open)}><KeyRound size={16} /> Enviar enlace de nueva contraseña</button>
            {open.email && <a className="btn" href={`mailto:${open.email}`}><Mail size={16} /> Escribirle</a>}
          </div>
        </Modal>
      )}
    </>
  )
}

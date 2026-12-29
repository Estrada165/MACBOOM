import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isDemo } from '../lib/supabase'
import { ORDER_STATUS } from '../config'
import { getMyOrders } from '../lib/data'
import { pushSupported, enablePush, pushEnabled } from '../lib/push'
import { money } from '../lib/format'

export default function Account() {
  const [session, setSession] = useState(null)
  const [orders, setOrders] = useState([])
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const [push, setPush] = useState(false)
  const [pushMsg, setPushMsg] = useState('')

  useEffect(() => {
    if (isDemo) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    getMyOrders().then(setOrders).catch(() => setOrders([]))
    pushEnabled().then(setPush)
  }, [session])

  const google = () =>
    supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } })

  const magic = async (e) => {
    e.preventDefault()
    setErr('')
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.href } })
    error ? setErr('No pudimos enviar el correo. Revisa la dirección.') : setSent(true)
  }

  if (isDemo)
    return (
      <div className="wrap section narrow">
        <h1>Mi cuenta</h1>
        <p className="notice">
          Modo demo: conecta Supabase (ver README) para activar el inicio de sesión con Google o con un código por correo.
          Mientras tanto puedes ver el <Link className="link" to="/seguimiento?t=demo">seguimiento de ejemplo</Link>.
        </p>
      </div>
    )

  if (!session)
    return (
      <div className="wrap section narrow">
        <h1>Mi cuenta</h1>
        <p className="lead">Entra para ver tus pedidos y recibir avisos de cada actualización.</p>
        <div className="glass form">
          <button className="btn primary big" onClick={google}>Continuar con Google</button>
          <hr />
          {sent ? (
            <p className="ok">Te enviamos un enlace a {email}. Ábrelo desde este dispositivo.</p>
          ) : (
            <form onSubmit={magic}>
              <label>
                O recibe un enlace en tu correo
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
              </label>
              <button className="btn big">Enviarme el enlace</button>
              {err && <p className="error">{err}</p>}
            </form>
          )}
        </div>
      </div>
    )

  return (
    <div className="wrap section narrow">
      <h1>Mis pedidos</h1>
      {orders.length === 0 && <p className="muted">Todavía no tienes pedidos asociados a esta cuenta.</p>}
      <div className="stack">
        {orders.map((o) => (
          <Link key={o.id} to={`/seguimiento?t=${o.tracking_token}`} className="glass panel row-between">
            <div>
              <small className="muted">{o.code}</small>
              <h3>{o.product_title}</h3>
              <small>{money(o.agreed_price)}</small>
            </div>
            <span className="badge m-inmediata">{ORDER_STATUS[o.status]}</span>
          </Link>
        ))}
      </div>
      {pushSupported() && (
        <div className="glass panel">
          <h3 style={{ marginTop: 0 }}>Avisos en este dispositivo</h3>
          {push ? (
            <p className="ok">✓ Te avisaremos cuando tu pedido cambie de etapa.</p>
          ) : (
            <>
              <p className="muted">Recibe una notificación cada vez que avancemos tu pedido, como en una app de compras.</p>
              <button
                className="btn primary"
                onClick={async () => {
                  const r = await enablePush()
                  setPush(r.ok)
                  setPushMsg(r.ok ? '' : r.reason)
                }}
              >
                Activar avisos
              </button>
              {pushMsg && <p className="error">{pushMsg}</p>}
            </>
          )}
        </div>
      )}
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
    </div>
  )
}

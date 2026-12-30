import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Bell, Check, LogOut, Mail, ShieldCheck, Truck } from 'lucide-react'
import { supabase, noDb } from '../lib/supabase'
import { ORDER_STATUS } from '../config'
import { getMyOrders } from '../lib/data'
import { pushSupported, enablePush, pushEnabled } from '../lib/push'
import { LaptopArt } from '../components/art/Devices'
import { GoogleIcon, Wordmark } from '../components/ui/Brand'
import Price from '../components/ui/Price'

export default function Account() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [orders, setOrders] = useState([])
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const [push, setPush] = useState(false)
  const [pushMsg, setPushMsg] = useState('')

  useEffect(() => {
    if (noDb) return setReady(true)
    supabase.auth.getSession().then(({ data }) => (setSession(data.session), setReady(true)))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    getMyOrders().then(setOrders).catch(() => setOrders([]))
    pushEnabled().then(setPush)
  }, [session])

  const google = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } })

  const magic = async (e) => {
    e.preventDefault()
    setErr('')
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.href } })
    error ? setErr('No pudimos enviar el correo. Revisa la dirección.') : setSent(true)
  }

  if (!ready) return <div className="wrap section"><div className="skeleton tall" /></div>

  if (noDb)
    return (
      <div className="wrap page-head section narrow">
        <h1>Mi cuenta</h1>
        <p className="notice">La cuenta se activa al conectar la base de datos (ver README).</p>
      </div>
    )

  if (!session)
    return (
      <div className="wrap auth">
        <motion.aside className="auth-art" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }}>
          <Wordmark />
          <div>
            <h2>Tu compra, siempre a la vista.</h2>
            <p>Entra con tu cuenta y encuentra tus pedidos, tus pagos y cada etapa del envío.</p>
            <ul className="auth-list">
              <li><span className="ic"><Truck size={15} /></span> Seguimiento de cada etapa, sin pedir el DNI</li>
              <li><span className="ic"><Bell size={15} /></span> Avisos en tu celular cuando avance tu pedido</li>
              <li><span className="ic"><ShieldCheck size={15} /></span> Tus datos se ven solo con tu cuenta</li>
            </ul>
          </div>
          <LaptopArt variant="pro" />
        </motion.aside>

        <div className="auth-form">
          <motion.div className="auth-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }}>
            <p className="eyebrow">Bienvenido</p>
            <h1>Ingresa a tu cuenta</h1>
            <p className="muted" style={{ margin: 0 }}>Si ya compraste, tu pedido aparece solo al entrar con el mismo correo.</p>
            <button className="btn big google" onClick={google}><GoogleIcon /> Continuar con Google</button>
            <div className="divider">o</div>
            {sent ? (
              <p className="notice"><Check size={16} style={{ verticalAlign: '-3px' }} /> Te enviamos un enlace a <b>{email}</b>. Ábrelo desde este dispositivo.</p>
            ) : (
              <form onSubmit={magic} className="stack" style={{ margin: 0 }}>
                <label className="fld">
                  <span>Recibe un enlace en tu correo</span>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" autoComplete="email" />
                </label>
                <button className="btn primary big"><Mail size={18} /> Enviarme el enlace</button>
                {err && <p className="error">{err}</p>}
              </form>
            )}
            <small className="muted center">¿Solo quieres ver un pedido? <Link className="link" to="/seguimiento">Usa tu enlace de seguimiento</Link></small>
          </motion.div>
        </div>
      </div>
    )

  return (
    <div className="wrap page-head section narrow">
      <p className="eyebrow">{session.user.email}</p>
      <h1>Mis pedidos</h1>
      {orders.length === 0 && (
        <div className="empty-block">
          <h3>Todavía no tienes pedidos en esta cuenta</h3>
          <p>Cuando reserves un equipo con este correo, aparecerá aquí.</p>
          <Link className="btn primary" to="/catalogo">Ver catálogo <ArrowRight size={17} /></Link>
        </div>
      )}
      <div className="stack">
        {orders.map((o) => (
          <Link key={o.id} to={`/seguimiento?t=${o.tracking_token}`} className="order-link">
            <div>
              <small className="muted">{o.code}</small>
              <h3>{o.product_title}</h3>
              <Price value={o.agreed_price} size="sm" />
            </div>
            <span className="status-badge">{ORDER_STATUS[o.status]}</span>
          </Link>
        ))}
      </div>
      {pushSupported() && (
        <div className="glass panel">
          <h3><Bell size={18} style={{ verticalAlign: '-3px' }} /> Avisos en este dispositivo</h3>
          {push ? (
            <p className="ok"><Check size={15} style={{ verticalAlign: '-2px' }} /> Te avisaremos cuando tu pedido cambie de etapa.</p>
          ) : (
            <>
              <p className="muted">Recibe una notificación cada vez que avancemos tu pedido, como en una app de compras.</p>
              <button className="btn primary" onClick={async () => { const r = await enablePush(); setPush(r.ok); setPushMsg(r.ok ? '' : r.reason) }}>Activar avisos</button>
              {pushMsg && <p className="error">{pushMsg}</p>}
            </>
          )}
        </div>
      )}
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}><LogOut size={16} /> Cerrar sesión</button>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, BadgeCheck, Bell, Check, Eye, EyeOff, KeyRound, LogOut, Mail, ShieldCheck, Star, Truck } from 'lucide-react'
import { supabase, noDb } from '../lib/supabase'
import { ORDER_STATUS } from '../config'
import { getMyOrders } from '../lib/data'
import { authMessage, authSettings } from '../lib/auth'
import { DEFAULT_IMAGES, useSite } from '../lib/site'
import { pushSupported, enablePush, pushEnabled } from '../lib/push'
import { LaptopArt } from '../components/art/Devices'
import { GoogleIcon, Wordmark } from '../components/ui/Brand'
import SiteImg from '../components/ui/SiteImg'
import Price from '../components/ui/Price'
import { ReviewModal, usePendingReviews } from '../components/Reviews'
import { dateShort } from '../lib/format'

const BACK = () => `${window.location.origin}/cuenta`

export default function Account() {
  const { s } = useSite()
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [recovery, setRecovery] = useState(false)
  const [orders, setOrders] = useState([])
  const [push, setPush] = useState(false)
  const [pushMsg, setPushMsg] = useState('')
  const [methods, setMethods] = useState(null)
  const [mReady, setMReady] = useState(false)
  const rv = usePendingReviews()
  const [rate, setRate] = useState(null)

  useEffect(() => {
    if (noDb) return setReady(true)
    supabase.auth.getSession().then(({ data }) => (setSession(data.session), setReady(true)))
    const { data: sub } = supabase.auth.onAuthStateChange((ev, sn) => {
      setSession(sn)
      if (ev === 'PASSWORD_RECOVERY') setRecovery(true)
    })
    authSettings().then((m) => { setMethods(m); setMReady(true) })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    getMyOrders().then(setOrders).catch(() => setOrders([]))
    pushEnabled().then(setPush)
  }, [session])

  if (!ready || (!session && !noDb && !mReady)) return <div className="wrap section"><div className="skeleton tall" /></div>

  if (noDb)
    return (
      <div className="wrap page-head section narrow">
        <h1>Mi cuenta</h1>
        <p className="notice">La cuenta se activa al conectar la base de datos (ver README).</p>
      </div>
    )

  if (!session || recovery)
    return <AuthScreen s={s} methods={methods} recovery={recovery} onRecovered={() => setRecovery(false)} />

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
              <small className="muted">{o.code} · {dateShort(o.created_at)}</small>
              <h3>{o.product_title}</h3>
              <Price value={o.agreed_price} size="sm" />
            </div>
            <span className="status-badge">{ORDER_STATUS[o.status]}</span>
          </Link>
        ))}
      </div>
      {rv.pending.length > 0 && (
        <div className="glass panel rv-acc">
          <h3><Star size={18} style={{ verticalAlign: '-3px' }} /> Califica tu compra</h3>
          <p className="muted">Ya recibiste tu equipo. Cuéntanos cómo te fue.</p>
          {rv.pending.map((o) => <button key={o.id} type="button" className="btn primary" onClick={() => setRate(o)}>Calificar {o.product_title}</button>)}
        </div>
      )}
      {rate && <ReviewModal order={rate} user={rv.user} onClose={() => setRate(null)} onDone={rv.reload} />}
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

const POINTS = [
  [Truck, 'Seguimiento de cada etapa, sin pedir el DNI'],
  [Bell, 'Avisos en tu celular cuando avance tu pedido'],
  [ShieldCheck, 'Tus datos se ven solo con tu cuenta'],
]

function AuthScreen({ s, methods, recovery, onRecovered }) {
  const [mode, setMode] = useState(recovery ? 'new' : new URLSearchParams(window.location.search).get('modo') === 'enlace' ? 'magic' : 'in') // in | up | magic | forgot | new
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(null) // { kind, email }

  useEffect(() => { if (recovery) setMode('new') }, [recovery])
  const to = (m) => { setMode(m); setErr(''); setDone(null) }
  const photo = s.auth_image_url || DEFAULT_IMAGES.auth

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
        if (error) throw error
      } else if (mode === 'up') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: pass,
          options: { data: { full_name: name.trim() || null }, emailRedirectTo: BACK() },
        })
        if (error) throw error
        if (data.user && data.user.identities?.length === 0) throw { code: 'user_already_exists' }
        if (!data.session) setDone({ kind: 'confirm', email: email.trim() })
      } else if (mode === 'magic') {
        const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: BACK() } })
        if (error) throw error
        setDone({ kind: 'magic', email: email.trim() })
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: BACK() })
        if (error) throw error
        setDone({ kind: 'reset', email: email.trim() })
      } else if (mode === 'new') {
        const { error } = await supabase.auth.updateUser({ password: pass })
        if (error) throw error
        onRecovered()
      }
    } catch (ex) {
      setErr(authMessage(ex))
    }
    setBusy(false)
  }

  const google = async () => {
    setErr('')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: BACK() } })
    if (error) setErr(authMessage(error))
  }

  const TITLES = {
    in: ['Bienvenido de vuelta', 'Ingresa a tu cuenta', 'Entra para ver tus pedidos, tus pagos y cada etapa del envío.'],
    up: ['Cuenta nueva', 'Crea tu cuenta', 'Si ya compraste, tu pedido aparece solo al registrarte con el mismo correo.'],
    magic: ['Sin contraseña', 'Recibe un enlace', 'Te enviamos un enlace al correo. Con un toque entras, sin escribir nada.'],
    forgot: ['Recuperar acceso', 'Restablece tu contraseña', 'Escribe tu correo y te enviamos un enlace para elegir una nueva.'],
    new: ['Último paso', 'Elige tu nueva contraseña', 'Usa 6 caracteres o más.'],
  }
  const [eyebrow, title, sub] = TITLES[mode]
  const tabs = mode === 'in' || mode === 'up'
  const showPass = mode === 'in' || mode === 'up' || mode === 'new'
  const showEmail = mode !== 'new'
  const cta = { in: 'Ingresar', up: 'Crear mi cuenta', magic: 'Enviarme el enlace', forgot: 'Enviarme el enlace', new: 'Guardar contraseña' }[mode]

  return (
    <div className="wrap auth">
      <aside className="auth-art">
        <SiteImg
          className="auth-photo"
          src={photo}
          fallback={<div className="auth-fallback"><LaptopArt variant="pro" /></div>}
        />
        <div className="auth-top">
          <Wordmark onDark />
          <span className="auth-badge"><BadgeCheck size={14} /> Equipos revisados</span>
        </div>
        <div className="auth-bottom">
          <h2>Tu compra, siempre a la vista.</h2>
          <ul className="auth-list">
            {POINTS.map(([Icon, t]) => (
              <li key={t}><span className="ic"><Icon size={15} /></span>{t}</li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="auth-form">
        <motion.div className="auth-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>
          {tabs && (
            <div className="seg" role="tablist" aria-label="Acceso">
              <button role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'on' : ''} onClick={() => to('in')} type="button">Ingresar</button>
              <button role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'on' : ''} onClick={() => to('up')} type="button">Crear cuenta</button>
            </div>
          )}
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="muted lead-sm">{sub}</p>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {done ? (
              <motion.div key="done" className="auth-done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <span className="done-ic"><Mail size={22} /></span>
                <h3>{done.kind === 'confirm' ? 'Confirma tu correo' : 'Revisa tu correo'}</h3>
                <p>
                  {done.kind === 'confirm' && <>Te enviamos un mensaje a <b>{done.email}</b>. Ábrelo para activar tu cuenta.</>}
                  {done.kind === 'magic' && <>Te enviamos un enlace a <b>{done.email}</b>. Ábrelo desde este dispositivo.</>}
                  {done.kind === 'reset' && <>Si <b>{done.email}</b> tiene cuenta, recibirá un enlace para elegir una nueva contraseña.</>}
                </p>
                <small className="muted">¿No llega? Revisa spam o promociones. Puede tardar un par de minutos.</small>
                <button type="button" className="btn ghost" onClick={() => to('in')}>Volver a ingresar</button>
              </motion.div>
            ) : (
              <motion.form key={mode} onSubmit={submit} className="auth-fields" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                {tabs && methods?.google !== false && (
                  <>
                    <button type="button" className="btn big google" onClick={google}><GoogleIcon /> Continuar con Google</button>
                    <div className="divider"><span>o con tu correo</span></div>
                  </>
                )}
                {mode === 'up' && (
                  <label className="fld">
                    <span>Tu nombre</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Como quieres que te llamemos" autoComplete="name" maxLength={60} />
                  </label>
                )}
                {showEmail && (
                  <label className="fld">
                    <span>Correo</span>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" autoComplete="email" inputMode="email" />
                    {mode === 'up' && <small className="muted">Usa un correo real al que tengas acceso: ahí te llegan tu enlace de seguimiento y los avisos de tu pedido.</small>}
                  </label>
                )}
                {showPass && (
                  <label className="fld">
                    <span className="fld-row">
                      {mode === 'new' ? 'Nueva contraseña' : 'Contraseña'}
                      {mode === 'in' && <button type="button" className="link-btn" onClick={() => to('forgot')}>¿La olvidaste?</button>}
                    </span>
                    <span className="pw">
                      <input type={show ? 'text' : 'password'} required minLength={6} value={pass} onChange={(e) => setPass(e.target.value)} placeholder={mode === 'up' ? 'Mínimo 6 caracteres' : '••••••••'} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
                      <button type="button" className="pw-eye" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </span>
                  </label>
                )}
                {err && <p className="error" role="alert">{err}</p>}
                <button className="btn primary big" disabled={busy}>
                  {mode === 'new' ? <KeyRound size={18} /> : mode === 'magic' || mode === 'forgot' ? <Mail size={18} /> : null}
                  {busy ? 'Un momento…' : cta}
                  {!busy && (mode === 'in' || mode === 'up') && <ArrowRight size={18} />}
                </button>
                {mode === 'in' && <button type="button" className="link-btn center" onClick={() => to('magic')}>Prefiero recibir un enlace por correo</button>}
                {(mode === 'magic' || mode === 'forgot') && <button type="button" className="link-btn center" onClick={() => to('in')}>Volver a ingresar</button>}
              </motion.form>
            )}
          </AnimatePresence>

          <small className="muted center">¿Solo quieres ver un pedido? <Link className="link" to="/seguimiento">Usa tu enlace de seguimiento</Link></small>
        </motion.div>
      </div>
    </div>
  )
}

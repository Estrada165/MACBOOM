import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Bell, Check, Eye, EyeOff, Heart, KeyRound, LogOut, Package, ShoppingBag, Star, Trash2, User } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { ORDER_STATUS } from '../config'
import { getMyOrders } from '../lib/data'
import { pushSupported, enablePush, pushEnabled } from '../lib/push'
import { useCart } from '../lib/cart'
import Price from './ui/Price'
import { ReviewModal, usePendingReviews } from './Reviews'
import { dateShort } from '../lib/format'

const SECTIONS = [
  ['pedidos', 'Mis pedidos', Package],
  ['carrito', 'Mi pedido', ShoppingBag],
  ['datos', 'Mis datos', User],
  ['seguridad', 'Contraseña', KeyRound],
  ['avisos', 'Avisos', Bell],
]

const initials = (n) => (n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase()).join('') || '?'

export default function AccountPanel({ session }) {
  const [q, setQ] = useSearchParams()
  const user = session.user
  const meta = user.user_metadata || {}
  const [name, setName] = useState(meta.username || meta.full_name || meta.name || '')
  const sec = SECTIONS.some(([k]) => k === q.get('s')) ? q.get('s') : 'pedidos'
  const go = (k) => setQ(k === 'pedidos' ? {} : { s: k }, { replace: true })
  useEffect(() => { document.querySelector('.acc-nav .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [sec])
  const shown = name || user.email.split('@')[0]

  return (
    <div className="wrap section acc">
      <aside className="acc-side">
        <div className="acc-who">
          <span className="acc-av" aria-hidden="true">{initials(shown)}</span>
          <div><b>{shown}</b><small>{user.email}</small></div>
        </div>
        <nav className="acc-nav" aria-label="Mi cuenta">
          {SECTIONS.map(([k, label, Icon]) => (
            <button key={k} type="button" className={sec === k ? 'on' : ''} aria-current={sec === k ? 'page' : undefined} onClick={() => go(k)}><Icon size={18} /><span>{label}</span></button>
          ))}
          <button type="button" className="out" onClick={() => supabase.auth.signOut()}><LogOut size={18} /><span>Cerrar sesión</span></button>
        </nav>
      </aside>
      <main className="acc-main" key={sec}>
        {sec === 'pedidos' && <Orders />}
        {sec === 'carrito' && <CartSection />}
        {sec === 'datos' && <Data user={user} name={name} setName={setName} />}
        {sec === 'seguridad' && <Password user={user} />}
        {sec === 'avisos' && <Alerts />}
      </main>
    </div>
  )
}

const Head = ({ title, sub }) => <header className="acc-head"><h1>{title}</h1>{sub && <p>{sub}</p>}</header>

function Orders() {
  const [orders, setOrders] = useState(null)
  const rv = usePendingReviews()
  const [rate, setRate] = useState(null)
  useEffect(() => { getMyOrders().then(setOrders).catch(() => setOrders([])) }, [])
  return (
    <>
      <Head title="Mis pedidos" sub="Sigue cada compra etapa por etapa." />
      {rv.pending.length > 0 && (
        <div className="acc-card rv-acc">
          <h3><Star size={18} /> Califica tu compra</h3>
          <p className="muted">Ya recibiste tu equipo. Cuéntanos cómo te fue.</p>
          <div className="row">{rv.pending.map((o) => <button key={o.id} type="button" className="btn primary" onClick={() => setRate(o)}>Calificar {o.product_title}</button>)}</div>
        </div>
      )}
      {orders === null ? <div className="skeleton tall" /> : orders.length === 0 ? (
        <div className="acc-empty">
          <Package size={30} />
          <h3>Todavía no tienes pedidos</h3>
          <p>Cuando reserves un equipo con este correo, aparecerá aquí con su seguimiento.</p>
          <Link className="btn primary" to="/catalogo">Ver catálogo <ArrowRight size={17} /></Link>
        </div>
      ) : (
        <div className="stack">
          {orders.map((o) => (
            <Link key={o.id} to={`/seguimiento?t=${o.tracking_token}`} className="order-link">
              <div><small className="muted">{o.code} · {dateShort(o.created_at)}</small><h3>{o.product_title}</h3><Price value={o.agreed_price} size="sm" /></div>
              <span className="status-badge">{ORDER_STATUS[o.status]}</span>
            </Link>
          ))}
        </div>
      )}
      {rate && <ReviewModal order={rate} user={rv.user} onClose={() => setRate(null)} onDone={rv.reload} />}
    </>
  )
}

function CartSection() {
  const cart = useCart()
  return (
    <>
      <Head title="Mi pedido" sub="Los equipos que elegiste. Aún no pagas nada: lo coordinas con un asesor." />
      {cart.items.length === 0 ? (
        <div className="acc-empty">
          <ShoppingBag size={30} />
          <h3>Tu pedido está vacío</h3>
          <p>Agrega equipos desde el catálogo y envíalos por WhatsApp cuando estés listo.</p>
          <Link className="btn primary" to="/catalogo">Explorar equipos <ArrowRight size={17} /></Link>
        </div>
      ) : (
        <div className="acc-card">
          <ul className="acc-lines">
            {cart.items.map((i) => (
              <li key={i.id}>
                <div><b>{i.title.split('|')[0].trim()}</b>{i.title.includes('|') && <small>{i.title.split('|').slice(1).map((x) => x.trim()).join(' · ')}</small>}</div>
                <Price value={i.price} size="sm" />
                <button type="button" className="icon-btn" onClick={() => cart.remove(i.id)} aria-label={`Quitar ${i.title}`}><Trash2 size={17} /></button>
              </li>
            ))}
          </ul>
          <div className="acc-total"><span>Total referencial</span><Price value={cart.total} size="md" /></div>
          <button type="button" className="btn primary" onClick={() => cart.setOpen(true)}>Enviar pedido por WhatsApp <ArrowRight size={17} /></button>
        </div>
      )}
    </>
  )
}

function Data({ user, name, setName }) {
  const meta = user.user_metadata || {}
  const [full, setFull] = useState(meta.full_name || meta.name || '')
  const [uname, setUname] = useState(meta.username || '')
  const [phone, setPhone] = useState(meta.phone || '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null)
    const u = uname.trim().replace(/^@/, '')
    if (u && !/^[\p{L}\p{N}_.-]{3,24}$/u.test(u)) { setBusy(false); return setMsg(['err', 'El nombre de usuario debe tener de 3 a 24 caracteres: letras, números, punto, guion o guion bajo.']) }
    const { error } = await supabase.auth.updateUser({ data: { full_name: full.trim(), username: u, phone: phone.trim() } })
    if (!error) { await supabase.from('profiles').update({ full_name: full.trim() || null }).eq('id', user.id); setName(u || full.trim()) }
    setBusy(false)
    setMsg(error ? ['err', 'No se pudo guardar. Intenta de nuevo.'] : ['ok', 'Datos guardados'])
  }
  return (
    <>
      <Head title="Mis datos" sub="Así te vemos en la tienda." />
      <form className="acc-card acc-form" onSubmit={save}>
        <label className="fld"><span>Correo</span><input value={user.email} disabled readOnly /><small className="muted">El correo es tu acceso y no se puede cambiar aquí.</small></label>
        <label className="fld"><span>Nombre completo</span><input value={full} onChange={(e) => setFull(e.target.value)} maxLength={80} autoComplete="name" placeholder="Tu nombre" /></label>
        <label className="fld"><span>Nombre de usuario (opcional)</span><input value={uname} onChange={(e) => setUname(e.target.value)} maxLength={24} autoComplete="username" placeholder="ej. carlos_e" /><small className="muted">Es el nombre que se muestra en tu cuenta.</small></label>
        <label className="fld"><span>Celular (opcional)</span><input value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, ''))} maxLength={16} inputMode="tel" autoComplete="tel" placeholder="9XX XXX XXX" /></label>
        {msg && <p className={msg[0] === 'ok' ? 'ok' : 'error'} role="status">{msg[0] === 'ok' && <Check size={15} style={{ verticalAlign: '-2px' }} />} {msg[1]}</p>}
        <div><button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button></div>
      </form>
    </>
  )
}

function Password({ user }) {
  const hasPass = (user.app_metadata?.providers || [user.app_metadata?.provider]).includes('email')
  const [cur, setCur] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const submit = async (e) => {
    e.preventDefault(); setMsg(null)
    if (pw.length < 6) return setMsg(['err', 'La nueva contraseña debe tener al menos 6 caracteres.'])
    if (pw !== pw2) return setMsg(['err', 'Las contraseñas nuevas no coinciden.'])
    if (hasPass && pw === cur) return setMsg(['err', 'La nueva contraseña debe ser distinta a la actual.'])
    setBusy(true)
    if (hasPass) {
      const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: cur })
      if (error) { setBusy(false); return setMsg(['err', 'La contraseña actual no es correcta.']) }
    }
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setMsg(['err', /same|different/i.test(error.message) ? 'La nueva contraseña debe ser distinta a la actual.' : 'No se pudo cambiar la contraseña. Intenta de nuevo.'])
    setCur(''); setPw(''); setPw2(''); setMsg(['ok', 'Contraseña actualizada'])
  }
  const type = show ? 'text' : 'password'
  return (
    <>
      <Head title="Contraseña" sub="Cámbiala cuando quieras." />
      <form className="acc-card acc-form" onSubmit={submit}>
        {hasPass && <label className="fld"><span>Contraseña actual</span><input type={type} value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required /></label>}
        <label className="fld"><span>Nueva contraseña</span><input type={type} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" minLength={6} required /></label>
        <label className="fld"><span>Confirmar nueva contraseña</span><input type={type} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" minLength={6} required /></label>
        <button type="button" className="acc-eye" onClick={() => setShow(!show)}>{show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? 'Ocultar' : 'Mostrar'} contraseñas</button>
        {msg && <p className={msg[0] === 'ok' ? 'ok' : 'error'} role="status">{msg[0] === 'ok' && <Check size={15} style={{ verticalAlign: '-2px' }} />} {msg[1]}</p>}
        <div><button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Cambiar contraseña'}</button></div>
      </form>
    </>
  )
}

function Alerts() {
  const [push, setPush] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { pushEnabled().then(setPush) }, [])
  return (
    <>
      <Head title="Avisos" sub="Entérate cuando tu pedido avance." />
      <div className="acc-card">
        {!pushSupported() ? <p className="muted">Este dispositivo no admite avisos. Prueba desde tu celular, con la web instalada.</p> : push ? (
          <p className="ok"><Check size={15} style={{ verticalAlign: '-2px' }} /> Te avisaremos cuando tu pedido cambie de etapa.</p>
        ) : (
          <>
            <p className="muted">Recibe una notificación cada vez que avancemos tu pedido, como en una app de compras.</p>
            <div><button className="btn primary" onClick={async () => { const r = await enablePush(); setPush(r.ok); setMsg(r.ok ? '' : r.reason) }}>Activar avisos</button></div>
            {msg && <p className="error">{msg}</p>}
          </>
        )}
      </div>
    </>
  )
}

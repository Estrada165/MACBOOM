import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ShieldCheck, ArrowRight, AtSign, Bell, BellRing, CalendarDays, Check, Eye, EyeOff, Download, KeyRound, Laptop, Lock, LogOut, Mail, MapPin, Package, PackageSearch, Phone, Receipt, ShoppingBag, Smartphone, Star, Trash2, User } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { statusLabels } from '../config'
import { getMyOrders } from '../lib/data'
import { browserCanPush, enablePush, pushConfigured, pushEnabled } from '../lib/push'
import { detectDevice } from '../lib/device'
import { canPrompt, onInstallChange, promptInstall } from '../lib/install'
import { useCart } from '../lib/cart'
import ClearCartBar from './ui/ClearCartBtn'
import Price from './ui/Price'
import Modal from './ui/Modal'
import { onlyLetters } from '../lib/input'
import Photo from './Photo'
import { CategoryArt } from './art/Devices'
import { openContact } from '../lib/contact'
import { modalityLabel, splitName } from '../lib/waText'
import PhoneField, { phoneDigits, phoneFull, phoneValid } from './ui/PhoneField'
import { ReviewModal, usePendingReviews } from './Reviews'
import { dateShort } from '../lib/format'
import { ADMIN_PREFS, CUSTOMER_PREFS, useNotifyPrefs } from '../lib/prefs'

const GROUPS = [
  ['Compras', [
    ['seguimiento', 'Seguimiento', 'Etapa de tu pedido', PackageSearch],
    ['compras', 'Mis compras', 'Historial y documentos', Receipt],
    ['pedido', 'Mi pedido', 'El que armas ahora', ShoppingBag],
  ]],
  ['Cuenta', [
    ['datos', 'Mis datos', 'Perfil y contacto', User],
    ['contrasena', 'Contraseña', 'Seguridad', KeyRound],
  ]],
  ['Aplicación', [
    ['app', 'App y avisos', 'Instalar y notificaciones', Smartphone],
  ]],
]
const FLAT = GROUPS.flatMap(([, l]) => l)
const initials = (n) => (n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase()).join('') || '?'

export default function AccountPanel({ session }) {
  const [q, setQ] = useSearchParams()
  const user = session.user
  const meta = user.user_metadata || {}
  const [shownName, setShownName] = useState(meta.username || meta.full_name || meta.name || '')
  const [out, setOut] = useState(false)
  const [isAdm, setIsAdm] = useState(false)
  useEffect(() => { supabase.from('profiles').select('role').eq('id', user.id).maybeSingle().then(({ data }) => setIsAdm(data?.role === 'admin')) }, [user.id])
  const qs = q.get('s') === 'notificaciones' ? 'app' : q.get('s')
  // Un administrador no compra: su cuenta solo muestra datos, contraseña, app y el acceso al panel
  const groups = isAdm ? GROUPS.filter(([g]) => g !== 'Compras') : GROUPS
  const flat = groups.flatMap(([, l]) => l)
  const home = isAdm ? 'datos' : 'seguimiento'
  const sec = flat.some(([k]) => k === qs) ? qs : home
  const go = (k) => setQ(k === home ? {} : { s: k }, { replace: true })
  const label = shownName || user.email.split('@')[0]

  useEffect(() => { const nav = document.querySelector('.acc-nav'); const on = nav?.querySelector('.on'); if (nav && on && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }) }, [sec])

  return (
    <div className="acc">
      <aside className="acc-side">
        <div className="acc-who">
          <span className="acc-av" aria-hidden="true">{initials(label)}</span>
          <b>{label}</b>
          <button type="button" className="acc-out-m" onClick={() => setOut(true)} aria-label="Cerrar sesión"><LogOut size={18} /></button>
          <small>{user.email}</small>
        </div>
        <nav className="acc-nav" aria-label="Mi cuenta">
          {groups.map(([g, items]) => (
            <div className="acc-grp" key={g} role="group" aria-label={g}>
              <p>{g}</p>
              {items.map(([k, name, sub, Icon]) => (
                <button key={k} type="button" className={sec === k ? 'on' : ''} aria-current={sec === k ? 'page' : undefined} onClick={() => go(k)}>
                  <Icon size={19} /><span><b>{name}</b><small>{sub}</small></span>
                </button>
              ))}
            </div>
          ))}
          {isAdm && <Link className="acc-adm" to="/admin"><ShieldCheck size={19} /><span><b>Panel de administración</b><small>Pedidos, equipos y ajustes</small></span></Link>}
          <button type="button" className="out" onClick={() => setOut(true)}><LogOut size={19} /><span><b>Cerrar sesión</b></span></button>
        </nav>
      </aside>
      <main className="acc-main" key={sec}>
        {sec === 'seguimiento' && <Follow go={go} />}
        {sec === 'compras' && <Orders />}
        {sec === 'pedido' && <CartSection />}
        {sec === 'datos' && <Data user={user} onName={setShownName} />}
        {sec === 'contrasena' && <Password user={user} />}
        {sec === 'app' && <AppSection user={user} isAdm={isAdm} />}
      </main>
      {out && (
        <Modal title="¿Cerrar sesión?" subtitle="Tendrás que ingresar de nuevo para ver tus pedidos." size="sm" onClose={() => setOut(false)}
          footer={<><button type="button" className="btn ghost" onClick={() => setOut(false)}>Cancelar</button><button type="button" className="btn primary" onClick={() => supabase.auth.signOut()}><LogOut size={16} /> Cerrar sesión</button></>}>
          <p className="muted" style={{ margin: 0 }}>Tu pedido en curso y tus datos quedan guardados.</p>
        </Modal>
      )}
    </div>
  )
}

const Head = ({ title, sub }) => <header className="acc-head"><h1>{title}</h1>{sub && <p>{sub}</p>}</header>
const Msg = ({ m }) => m && <p className={`acc-msg ${m[0]}`} role="status">{m[0] === 'ok' && <Check size={15} />} {m[1]}</p>

const FLOW = ['reservado', 'en_proceso', 'en_tienda', 'enviado', 'listo_recojo', 'entregado']
const pct = (st) => { const i = FLOW.indexOf(st); return i < 0 ? 0 : Math.round(((i + 1) / FLOW.length) * 100) }

function OrderThumb({ o }) {
  return <div className="ord-img">{o.product_image ? <Photo src={o.product_image} thumb alt="" /> : <Package size={26} />}</div>
}

function OrderCard({ o, onRate }) {
  const [name, spec] = splitName(o.product_title)
  const done = o.status === 'entregado', cancel = o.status === 'cancelado'
  return (
    <article className="ord">
      <OrderThumb o={o} />
      <div className="ord-main">
        <small className="muted">{o.code} · {dateShort(o.created_at)}</small>
        <h3>{name}</h3>
        {spec && <small className="muted">{spec}</small>}
        <div className="ord-meta"><Price value={o.agreed_price} size="sm" /><span className={`status-badge ${cancel ? 'off' : ''}`}>{statusLabels(o.delivery_type)[o.status]}</span></div>
        {!cancel && <div className="ord-bar" aria-label={`Avance ${pct(o.status)}%`}><i style={{ width: `${pct(o.status)}%` }} /></div>}
      </div>
      <div className="ord-act">
        <Link className="btn primary" to={`/seguimiento?t=${o.tracking_token}`}><PackageSearch size={16} /> {done ? 'Ver documentos' : 'Seguir pedido'}</Link>
        {onRate && <button type="button" className="btn rate" onClick={() => onRate(o)}><Star size={16} /> Calificar este equipo</button>}
      </div>
    </article>
  )
}

function useOrders() {
  const [orders, setOrders] = useState(null)
  useEffect(() => { getMyOrders().then(setOrders).catch(() => setOrders([])) }, [])
  return orders
}

function Follow({ go }) {
  const orders = useOrders()
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const open = (orders || []).filter((o) => o.status !== 'entregado' && o.status !== 'cancelado')
  const find = (e) => {
    e.preventDefault()
    const v = code.trim()
    if (!v) return
    let t = v
    try { t = new URL(v).searchParams.get('t') || v } catch {}
    nav(`/seguimiento?t=${encodeURIComponent(t)}`)
  }
  return (
    <>
      <Head title="Seguimiento" sub="Mira en qué etapa va tu compra: importación, envío, pagos y documentos." />
      {orders === null ? <div className="skeleton tall" /> : open.length === 0 ? (
        <div className="acc-empty">
          <span className="acc-empty-ic"><PackageSearch size={26} /></span>
          <h3>No tienes pedidos en curso</h3>
          <p>{orders.length ? 'Tus compras anteriores están en Mis compras, con su boleta y certificado.' : 'Cuando reserves un equipo, aquí verás cada etapa de su recorrido.'}</p>
          {orders.length ? <button type="button" className="btn primary" onClick={() => go('compras')}>Ver mis compras <ArrowRight size={17} /></button> : <Link className="btn primary" to="/catalogo">Ver catálogo <ArrowRight size={17} /></Link>}
        </div>
      ) : <div className="stack">{open.map((o) => <OrderCard key={o.id} o={o} />)}</div>}
      <section className="acc-card">
        <h3>¿Tienes un enlace o código?</h3>
        <p className="muted">Si la tienda te envió un enlace de seguimiento, pégalo aquí.</p>
        <form className="acc-find" onSubmit={find}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Pega tu enlace o código" aria-label="Enlace o código de seguimiento" />
          <button className="btn" type="submit">Buscar <ArrowRight size={16} /></button>
        </form>
      </section>
    </>
  )
}

function Orders() {
  const orders = useOrders()
  const rv = usePendingReviews()
  const [rate, setRate] = useState(null)
  const [tab, setTab] = useState('todas')
  const list = orders || []
  const open = list.filter((o) => o.status !== 'entregado' && o.status !== 'cancelado')
  const done = list.filter((o) => o.status === 'entregado' || o.status === 'cancelado')
  const pend = new Set(rv.pending.map((o) => o.id))
  const card = (o) => <OrderCard key={o.id} o={o} onRate={pend.has(o.id) ? setRate : null} />
  const tabs = [['todas', 'Todas', list.length], ['curso', 'En curso', open.length], ['entregadas', 'Entregadas', done.length]]
  return (
    <>
      <Head title="Mis compras" sub="Primero lo que está en camino, después lo que ya recibiste, con su boleta y certificado." />
      {orders === null ? <div className="skeleton tall" /> : list.length === 0 ? (
        <div className="acc-empty">
          <span className="acc-empty-ic"><Package size={26} /></span>
          <h3>Todavía no tienes compras</h3>
          <p>Cuando reserves un equipo con este correo, aparecerá aquí con su seguimiento.</p>
          <Link className="btn primary" to="/catalogo">Ver catálogo <ArrowRight size={17} /></Link>
        </div>
      ) : (
        <>
          <div className="acc-tabs" role="tablist" aria-label="Filtrar compras">
            {tabs.map(([k, n, c]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{n}<em>{c}</em></button>)}
          </div>
          {tab !== 'entregadas' && open.length > 0 && (
            <section className="ord-grp"><h3 className="ord-h">En curso <em>{open.length}</em></h3><div className="stack">{open.map(card)}</div></section>
          )}
          {tab !== 'curso' && done.length > 0 && (
            <section className="ord-grp"><h3 className="ord-h">Entregadas <em>{done.length}</em></h3><div className="stack">{done.map(card)}</div></section>
          )}
          {((tab === 'curso' && !open.length) || (tab === 'entregadas' && !done.length)) && <p className="muted acc-none">No hay compras en esta lista.</p>}
        </>
      )}
      {rate && <ReviewModal order={rate} user={rv.user} onClose={() => setRate(null)} onDone={rv.reload} />}
    </>
  )
}

function CartSection() {
  const cart = useCart()
  return (
    <>
      <Head title="Mi pedido" sub="Los equipos que estás eligiendo ahora. No pagas en línea: lo coordinas con un asesor." />
      {cart.items.length === 0 ? (
        <div className="acc-empty">
          <span className="acc-empty-ic"><ShoppingBag size={26} /></span>
          <h3>Tu pedido está vacío</h3>
          <p>Agrega equipos desde el catálogo y envíalos por WhatsApp cuando estés listo.</p>
          <Link className="btn primary" to="/catalogo">Explorar equipos <ArrowRight size={17} /></Link>
        </div>
      ) : (
        <div className="acc-card">
          <ClearCartBar />
          <ul className="acc-lines">
            {cart.items.map((i) => {
              const [name, spec] = splitName(i.title)
              return (
                <li key={i.id}>
                  <div className="cl-img">{i.image ? <Photo src={i.image} thumb alt="" /> : <CategoryArt slug={i.category} />}</div>
                  <div className="cl-t"><b>{name}</b>{spec && <small>{spec}</small>}{i.modality && <small>{modalityLabel(i.modality)}</small>}</div>
                  <Price value={i.price} size="sm" />
                  <button type="button" className="icon-btn" onClick={() => cart.remove(i.id)} aria-label={`Quitar ${i.title}`}><Trash2 size={17} /></button>
                </li>
              )
            })}
          </ul>
          <div className="acc-total"><span>Total referencial</span><Price value={cart.total} size="md" /></div>
          <button type="button" className="btn wa big" onClick={() => openContact({ mode: 'order' })}>Enviar pedido por WhatsApp <ArrowRight size={17} /></button>
          <small className="muted">Te pediremos tu nombre y ciudad, y se abrirá WhatsApp con el mensaje listo.</small>
        </div>
      )}
    </>
  )
}

function Data({ user, onName }) {
  const meta = user.user_metadata || {}
  const init = {
    full: meta.full_name || meta.name || '', uname: meta.username || '', phone: phoneDigits(meta.phone), city: meta.city || '',
  }
  const [saved, setSaved] = useState(init)
  const [full, setFull] = useState(init.full)
  const [uname, setUname] = useState(init.uname)
  const [phone, setPhone] = useState(init.phone)
  const [city, setCity] = useState(init.city)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const dirty = full !== saved.full || uname !== saved.uname || phone !== saved.phone || city !== saved.city
  const fields = [full.trim(), uname.trim(), phone, city.trim()]
  const pct = Math.round((fields.filter(Boolean).length / fields.length) * 100)
  const since = user.created_at ? new Date(user.created_at).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }) : ''
  const shown = full.trim() || uname.trim() || user.email.split('@')[0]
  const discard = () => { setFull(saved.full); setUname(saved.uname); setPhone(saved.phone); setCity(saved.city); setMsg(null) }
  const save = async (e) => {
    e.preventDefault(); setMsg(null)
    const u = uname.trim().replace(/^@/, '')
    if (u && !/^[\p{L}\p{N}_.-]{3,24}$/u.test(u)) return setMsg(['err', 'El nombre de usuario debe tener de 3 a 24 caracteres: letras, números, punto, guion o guion bajo.'])
    if (!phoneValid(phone)) return setMsg(['err', 'Revisa tu celular: 9 dígitos que empiecen con 9.'])
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ data: { full_name: full.trim(), username: u, phone: phoneFull(phone), city: city.trim() } })
    if (!error) {
      await supabase.from('profiles').update({ full_name: full.trim() || null }).eq('id', user.id)
      onName(u || full.trim())
      setUname(u)
      setSaved({ full, uname: u, phone, city })
    }
    setBusy(false)
    setMsg(error ? ['err', 'No se pudo guardar. Intenta de nuevo.'] : ['ok', 'Datos guardados'])
  }
  return (
    <>
      <Head title="Mis datos" sub="Así te ve la tienda y así podemos contactarte." />
      <form className="md" onSubmit={save} noValidate>
        <aside className="md-id" aria-label="Resumen de tu perfil">
          <span className="md-av" aria-hidden="true">{shown.slice(0, 1).toUpperCase()}</span>
          <div className="md-who">
            <b>{shown}</b>
            <small>{uname.trim() ? `@${uname.trim().replace(/^@/, '')}` : 'Sin nombre de usuario'}</small>
          </div>
          <ul className="md-meta">
            <li><Mail size={15} /><span>{user.email}</span></li>
            <li><Phone size={15} /><span>{phone ? `+51 ${phone.replace(/(\d{3})(\d{3})(\d{0,3})/, '$1 $2 $3').trim()}` : 'Sin celular'}</span></li>
            <li><MapPin size={15} /><span>{city.trim() || 'Sin ciudad'}</span></li>
            {since && <li><CalendarDays size={15} /><span>Cliente desde {since}</span></li>}
          </ul>
          <div className="md-prog" role="img" aria-label={`Perfil completo al ${pct}%`}>
            <div><span>Perfil completo</span><b>{pct}%</b></div>
            <i><u style={{ width: `${pct}%` }} /></i>
            {pct < 100 && <small>Con tus datos completos, pedir por WhatsApp es más rápido.</small>}
          </div>
        </aside>

        <div className="md-fields">
          <section className="acc-card">
            <h3><User size={17} /> Perfil</h3>
            <div className="acc-grid">
              <label className="fld"><span>Nombre completo</span><input value={full} onChange={(e) => setFull(onlyLetters(e.target.value))} maxLength={80} autoComplete="name" placeholder="Tu nombre" /></label>
              <label className="fld"><span>Nombre de usuario <em>(opcional)</em></span><span className="acc-ro md-at"><AtSign size={15} /><input value={uname} onChange={(e) => setUname(e.target.value.replace(/^@/, ''))} maxLength={24} autoComplete="username" placeholder="ej. carlos_e" /></span><small className="muted">Es el que verás en tu cuenta.</small></label>
            </div>
          </section>
          <section className="acc-card">
            <h3><Phone size={17} /> Contacto</h3>
            <div className="acc-grid">
              <label className="fld"><span>Correo</span><span className="acc-ro"><Lock size={15} /><input value={user.email} disabled readOnly /></span><small className="muted">Es tu acceso: no se puede cambiar aquí.</small></label>
              <PhoneField id="acc-phone" value={phone} onChange={setPhone} label="Celular (opcional)" hint="Para avisarte de tu pedido." />
              <label className="fld md-wide"><span>Ciudad</span><input value={city} onChange={(e) => setCity(onlyLetters(e.target.value))} maxLength={60} autoComplete="address-level2" placeholder="Ej. Ica, Lima, Piura" /><small className="muted">Se rellena sola cuando envías un pedido por WhatsApp.</small></label>
            </div>
          </section>
          <Msg m={msg} />
          <div className={`md-bar ${dirty ? 'on' : ''}`}>
            <span className="md-state">{dirty ? 'Tienes cambios sin guardar' : 'Todo guardado'}</span>
            <div className="md-btns">
              {dirty && <button type="button" className="btn" onClick={discard} disabled={busy}>Descartar</button>}
              <button className="btn primary" disabled={busy || !dirty}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
            </div>
          </div>
        </div>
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
      <form className="acc-stack" onSubmit={submit}>
        <section className="acc-card acc-narrow">
          {hasPass && <label className="fld"><span>Contraseña actual</span><input type={type} value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required /></label>}
          <label className="fld"><span>Nueva contraseña</span><input type={type} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" minLength={6} required /></label>
          <label className="fld"><span>Confirmar nueva contraseña</span><input type={type} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" minLength={6} required /></label>
          <button type="button" className="acc-eye" onClick={() => setShow(!show)}>{show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? 'Ocultar' : 'Mostrar'} contraseñas</button>
        </section>
        <Msg m={msg} />
        <div><button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Cambiar contraseña'}</button></div>
      </form>
    </>
  )
}

function installSteps(d) {
  if (d.os === 'ios') return ['Abre esta página en Safari.', 'Toca el botón Compartir y elige Añadir a pantalla de inicio.', 'Abre MacBoom desde su nuevo ícono.']
  if (d.os === 'android') return [`En el menú de ${d.browser} (los tres puntos) elige Instalar app o Añadir a pantalla de inicio.`, 'Confirma y abre MacBoom desde su ícono.']
  return [`En ${d.browser}, busca el ícono de instalar al final de la barra de direcciones, o abre el menú y elige Instalar MacBoom.`, 'Confirma y se abrirá como una app aparte.']
}
function notifSteps(d, denied) {
  if (denied) return d.mobile
    ? ['Abre los ajustes del navegador o de la app.', 'Entra en Notificaciones del sitio macboom.vercel.app.', 'Cámbialo a Permitir y vuelve a esta página.']
    : ['Toca el candado a la izquierda de la dirección web.', 'Busca Notificaciones y cámbialo a Permitir.', 'Recarga la página y pulsa Activar.']
  return ['Pulsa Activar notificaciones.', d.mobile ? 'Cuando aparezca el aviso, toca Permitir.' : `Junto a la barra de direcciones de ${d.browser} aparecerá un aviso: elige Permitir.`, 'Listo: te avisaremos cada vez que tu pedido cambie de etapa.']
}

function Step({ n, title, done, children }) {
  return (
    <section className={`acc-card acc-step ${done ? 'done' : ''}`}>
      <span className="acc-step-n" aria-hidden="true">{done ? <Check size={16} /> : n}</span>
      <div className="acc-step-b"><h3>{title}</h3>{children}</div>
    </section>
  )
}

function Switch({ on, onChange, label }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`sw ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><i /></button>
}

function AppSection({ user, isAdm }) {
  const d = useMemo(detectDevice, [])
  const [, tick] = useState(0)
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [more, setMore] = useState(false)
  const list = isAdm ? ADMIN_PREFS : CUSTOMER_PREFS
  const [prefs, setPref] = useNotifyPrefs(user.id, Object.fromEntries(list.map(([k]) => [k, true])))
  const denied = typeof Notification !== 'undefined' && Notification.permission === 'denied'
  const configured = pushConfigured()
  useEffect(() => onInstallChange(() => tick((x) => x + 1)), [])
  useEffect(() => { pushEnabled().then(setOn) }, [])
  const installed = d.standalone
  const needsInstall = d.os === 'ios' && !installed
  const Dev = d.mobile ? Smartphone : Laptop
  const act = async () => { setBusy(true); setErr(''); const r = await enablePush(); setOn(r.ok); if (!r.ok) setErr(r.reason); setBusy(false) }
  return (
    <>
      <Head title="App y avisos" sub={isAdm ? 'Instala el panel como app y elige qué avisos quieres ver.' : 'Instala MacBoom como una app y entérate cuando tu pedido avance.'} />
      <div className="acc-dev"><Dev size={18} /><div><b>Detectamos: {d.label}</b><small>{d.browser}{installed ? ' · app instalada' : ''}</small></div></div>

      <div className="ap-grid">
        <section className="ap-card">
          <header><span className="ap-ic"><Download size={18} /></span><h3>App</h3><em className={`ap-pill ${installed ? 'ok' : ''}`}>{installed ? 'Instalada' : 'Sin instalar'}</em></header>
          {installed ? <p className="muted">Ya usas MacBoom como app en este dispositivo.</p> : (
            <>
              <p className="muted">Se abre más rápido, sin barra del navegador y desde su ícono.</p>
              {canPrompt() ? <div><button type="button" className="btn primary" onClick={promptInstall}><Download size={16} /> Instalar app</button></div> : (
                <>
                  <button type="button" className="ap-more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Ocultar pasos' : 'Ver cómo instalarla'}</button>
                  {more && <ol className="acc-steps">{installSteps(d).map((t) => <li key={t}>{t}</li>)}</ol>}
                </>
              )}
            </>
          )}
        </section>

        <section className="ap-card">
          <header><span className="ap-ic"><Bell size={18} /></span><h3>Notificaciones</h3><em className={`ap-pill ${on ? 'ok' : ''}`}>{on ? 'Activas' : 'Desactivadas'}</em></header>
          {on ? <p className="muted">Este dispositivo recibirá los avisos que elijas abajo.</p> : needsInstall ? (
            <p className="muted">En iPhone y iPad funcionan después de instalar la app. Vuelve aquí desde su ícono.</p>
          ) : !browserCanPush() ? (
            <p className="muted">Este navegador no admite notificaciones. Prueba con Chrome, Edge, Firefox o Safari.</p>
          ) : !configured ? (
            <p className="muted">La tienda aún no las habilitó. Cuando lo haga, aquí aparecerá el botón para activarlas.</p>
          ) : denied ? (
            <ol className="acc-steps">{notifSteps(d, denied).map((t) => <li key={t}>{t}</li>)}</ol>
          ) : (
            <>
              <p className="muted">{isAdm ? 'Recibe en este dispositivo lo que necesita tu atención.' : 'Te avisamos en cada etapa de tu pedido.'}</p>
              <div><button type="button" className="btn primary" disabled={busy} onClick={act}><Bell size={16} /> {busy ? 'Activando…' : 'Activar notificaciones'}</button></div>
            </>
          )}
          {err && <p className="acc-msg err">{err}</p>}
        </section>

        <section className="ap-card ap-wide">
          <header><span className="ap-ic"><BellRing size={18} /></span><h3>{isAdm ? 'Avisos del panel' : 'Qué avisos quiero recibir'}</h3></header>
          <ul className="ap-prefs">
            {list.map(([k, t, sub]) => (
              <li key={k}><span><b>{t}</b><small>{sub}</small></span><Switch on={prefs[k] !== false} onChange={(v) => setPref(k, v)} label={t} /></li>
            ))}
          </ul>
          {isAdm && <small className="muted">Estos avisos también aparecen en la campana del panel.</small>}
        </section>
      </div>
    </>
  )
}

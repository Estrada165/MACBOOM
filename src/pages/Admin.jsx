import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClipboardList, ExternalLink, Laptop, LayoutDashboard, ListChecks, LogOut, MoreHorizontal, Moon, Sun, Percent, QrCode, Radio, Settings, Sparkles, Star, Users, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase, noDb } from '../lib/supabase'
import OrdersTab from './admin/OrdersTab'
import ProductsTab from './admin/ProductsTab'
import SettingsTab from './admin/SettingsTab'
import LiveTab from './admin/LiveTab'
import CampaignsTab from './admin/CampaignsTab'
import OverviewTab from './admin/OverviewTab'
import ReviewsTab from './admin/ReviewsTab'
import UsersTab from './admin/UsersTab'
import ShareTab from './admin/ShareTab'
import ContentTab from './admin/ContentTab'
import AssistantTab from './admin/AssistantTab'
import AdminLogin from './admin/AdminLogin'
import { AlertsButton, AlertsModal, useAdminAlerts } from './admin/Alerts'
import { Wordmark } from '../components/ui/Brand'
import { toggleTheme } from '../lib/theme'

const TABS = [
  ['resumen', 'Resumen', LayoutDashboard, 'Cómo va tu tienda hoy'],
  ['pedidos', 'Pedidos', ClipboardList, 'Reservas, pagos y envíos'],
  ['equipos', 'Equipos', Laptop, 'Catálogo, fotos y precios'],
  ['ofertas', 'Ofertas', Percent, 'Campañas con fecha y hora'],
  ['resenas', 'Reseñas', Star, 'Opiniones de tus clientes'],
  ['usuarios', 'Usuarios', Users, 'Cuentas y compras'],
  ['asistente', 'Asistente', Sparkles, 'Textos y análisis con IA'],
  ['contenido', 'Contenido', ListChecks, 'Plantillas y ejemplos'],
  ['compartir', 'Compartir', QrCode, 'Código QR del catálogo'],
  ['ajustes', 'Ajustes', Settings, 'Tienda, pagos y regalos'],
  ['live', 'En vivo', Radio, 'Aviso de transmisión'],
]
const MAIN = ['resumen', 'pedidos', 'equipos']

// Si la carga se alarga (mala señal, sesión por renovar) lo decimos en vez de dejar la pantalla en blanco.
function SlowHint() {
  const [slow, setSlow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t) }, [])
  if (!slow) return null
  return (
    <div className="adm-slow" role="status">
      <p>Está tardando más de lo normal. Puede ser la señal o que tu sesión se esté renovando.</p>
      <div className="row"><button type="button" className="btn" onClick={() => window.location.reload()}>Reintentar</button><Link className="btn ghost" to="/">Ir a la tienda</Link></div>
    </div>
  )
}

export default function Admin() {
  const [session, setSession] = useState(undefined)
  const [isAdmin, setIsAdmin] = useState(null)
  const [q, setQ] = useSearchParams()
  const tab = TABS.some(([k]) => k === q.get('tab')) ? q.get('tab') : 'resumen'
  const [more, setMore] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const alerts = useAdminAlerts(isAdmin ? session?.user?.id || '' : '')
  const themeBtn = useRef(null)
  const themeBtn2 = useRef(null)
  const [msg, setMsg] = useState('')
  const [refs, setRefs] = useState({ gifts: [], methods: [], categories: [], tags: [] })

  const go = useCallback((k) => { setQ({ tab: k }, { replace: false }); setMore(false); window.scrollTo(0, 0) }, [setQ])
  const flash = useCallback((t) => {
    setMsg(t)
    clearTimeout(flash.t)
    flash.t = setTimeout(() => setMsg(''), 3200)
  }, [])

  useEffect(() => {
    if (noDb) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (noDb || !session) return
    supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle().then(({ data }) => setIsAdmin(data?.role === 'admin'))
  }, [session])

  const loadRefs = useCallback(async () => {
    const [g, m, c, t] = await Promise.all([
      supabase.from('gifts').select('*').order('id'),
      supabase.from('payment_methods').select('*').order('sort').order('id'),
      supabase.from('categories').select('*').order('sort'),
      supabase.from('tags').select('*').order('sort').order('id'),
    ])
    setRefs({ gifts: g.data || [], methods: m.data || [], categories: c.data || [], tags: t.data || [] })
  }, [])
  // Los datos de apoyo se piden a la vez que se verifica el rol (no uno detrás del otro)
  useEffect(() => { if (session) loadRefs() }, [session, loadRefs])

  useEffect(() => { document.documentElement.classList.add('is-admin'); return () => document.documentElement.classList.remove('is-admin') }, [])

  if (noDb)
    return (
      <div className="wrap page-head section narrow">
        <h1>Panel de administración</h1>
        <p className="notice">Falta conectar la base de datos: define <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> (ver README).</p>
      </div>
    )

  if (session === undefined || (session && isAdmin === null)) return <div className="adm-gate"><div className="skeleton tall" /><SlowHint /></div>
  if (!session) return <AdminLogin />

  if (!isAdmin)
    return (
      <div className="adm-gate">
        <div className="adm-card">
          <h1>Sin acceso</h1>
          <p className="muted">La cuenta <b>{session.user.email}</b> no tiene permisos de administrador. Si es tu tienda, asígnale el rol en Supabase (README, paso del administrador).</p>
          <div className="row"><button className="btn" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button><Link className="btn ghost" to="/">Ir a la tienda</Link></div>
        </div>
      </div>
    )

  const cur = TABS.find(([k]) => k === tab)
  const Item = ({ k, label, Icon, cls = '' }) => (
    <button type="button" role="tab" aria-selected={tab === k} className={`adm-item ${tab === k ? 'on' : ''} ${cls}`} onClick={() => go(k)}><Icon size={19} /><span>{label}</span></button>
  )

  return (
    <div className="adm">
      <aside className="adm-side">
        <Link to="/admin" className="adm-brand" aria-label="MacBoom, panel"><Wordmark /><em>Panel</em></Link>
        <nav className="adm-nav" role="tablist" aria-label="Secciones del panel">
          {TABS.map(([k, label, Icon]) => <Item key={k} k={k} label={label} Icon={Icon} />)}
        </nav>
        <div className="adm-foot">
          <div className="adm-user" title={session.user.email}>
            <span className="adm-av" aria-hidden="true">{(session.user.email || '?')[0].toUpperCase()}</span>
            <span className="adm-mail"><b>Administrador</b><small>{session.user.email}</small></span>
          </div>
          <div className="adm-foot-act">
            <a className="adm-sq" href="/" target="_blank" rel="noreferrer" title="Ver la tienda"><ExternalLink size={17} /><span>Tienda</span></a>
            <button type="button" className="adm-sq" ref={themeBtn} onClick={() => toggleTheme(themeBtn.current)} title="Cambiar entre modo claro y oscuro"><Moon size={17} className="ic-moon" /><Sun size={17} className="ic-sun" /><span>Tema</span></button>
            <button type="button" className="adm-sq" onClick={() => supabase.auth.signOut()} title="Cerrar sesión"><LogOut size={17} /><span>Salir</span></button>
          </div>
        </div>
      </aside>

      <div className="adm-main">
        <div className="adm-mtop">
          <Link to="/admin" className="adm-mbrand" aria-label="MacBoom, panel"><Wordmark /><em>Panel</em></Link>
          <div className="adm-mact">
            <AlertsButton count={alerts.items.length} onClick={() => { alerts.reload(); setAlertsOpen(true) }} />
            <button type="button" className="adm-ic" ref={themeBtn2} onClick={() => toggleTheme(themeBtn2.current)} aria-label="Cambiar entre modo claro y oscuro"><Moon size={18} className="ic-moon" /><Sun size={18} className="ic-sun" /></button>
            <button type="button" className="adm-ic" onClick={() => supabase.auth.signOut()} aria-label="Cerrar sesión"><LogOut size={18} /></button>
          </div>
        </div>
        <header className="adm-top">
          <div>
            <h1>{cur[1]}</h1>
            <p>{cur[3]}</p>
          </div>
          <div className="adm-top-act">
            <a className="btn sm" href="/" target="_blank" rel="noreferrer"><ExternalLink size={15} /> Ver tienda</a>
          </div>
        </header>
        <div className="adm-body" key={tab}>
          {tab === 'resumen' && <OverviewTab go={go} />}
          {tab === 'pedidos' && <OrdersTab flash={flash} methods={refs.methods} categories={refs.categories} />}
          {tab === 'equipos' && <ProductsTab flash={flash} categories={refs.categories} gifts={refs.gifts} tags={refs.tags} />}
          {tab === 'ofertas' && <CampaignsTab flash={flash} />}
          {tab === 'resenas' && <ReviewsTab flash={flash} />}
          {tab === 'usuarios' && <UsersTab flash={flash} />}
          {tab === 'asistente' && <AssistantTab flash={flash} />}
          {tab === 'contenido' && <ContentTab flash={flash} />}
          {tab === 'compartir' && <ShareTab />}
          {tab === 'ajustes' && <SettingsTab flash={flash} {...refs} reload={loadRefs} />}
          {tab === 'live' && <LiveTab flash={flash} />}
        </div>
      </div>

      <nav className="adm-bottom" aria-label="Secciones">
        {MAIN.map((k) => { const [, label, Icon] = TABS.find(([x]) => x === k); return <Item key={k} k={k} label={label} Icon={Icon} /> })}
        <button type="button" className={`adm-item ${!MAIN.includes(tab) ? 'on' : ''}`} onClick={() => setMore(true)} aria-haspopup="dialog"><MoreHorizontal size={19} /><span>Más</span></button>
      </nav>

      <AnimatePresence>
        {more && (
          <motion.div className="pp-back adm-more-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && setMore(false)}>
            <motion.div className="pp-sheet adm-more" role="dialog" aria-label="Más secciones" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
              <span className="pp-grip" aria-hidden="true" />
              <div className="pp-top"><b>Secciones</b><button type="button" onClick={() => setMore(false)} aria-label="Cerrar"><X size={18} /></button></div>
              <div className="adm-more-grid">
                {TABS.filter(([k]) => !MAIN.includes(k)).map(([k, label, Icon, d]) => (
                  <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => go(k)}><Icon size={20} /><b>{label}</b><small>{d}</small></button>
                ))}
                <a href="/" target="_blank" rel="noreferrer"><ExternalLink size={20} /><b>Ver tienda</b><small>Se abre en otra pestaña</small></a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {alertsOpen && <AlertsModal items={alerts.items} loading={alerts.loading} onClose={() => setAlertsOpen(false)} onOpen={(i) => { setAlertsOpen(false); if (i.order) setQ({ tab: 'pedidos', o: i.order }); else setQ({ tab: i.tab || 'resumen' }) }} />}
      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  )
}

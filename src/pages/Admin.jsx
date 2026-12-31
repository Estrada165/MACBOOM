import { useCallback, useEffect, useState } from 'react'
import { supabase, noDb } from '../lib/supabase'
import OrdersTab from './admin/OrdersTab'
import ProductsTab from './admin/ProductsTab'
import SettingsTab from './admin/SettingsTab'
import LiveTab from './admin/LiveTab'
import CampaignsTab from './admin/CampaignsTab'
import { GoogleIcon } from '../components/ui/Brand'

const TABS = [['pedidos', 'Pedidos'], ['equipos', 'Equipos'], ['ofertas', 'Ofertas'], ['ajustes', 'Ajustes'], ['live', 'En vivo']]

export default function Admin() {
  const [session, setSession] = useState(undefined)
  const [isAdmin, setIsAdmin] = useState(null)
  const [tab, setTab] = useState('pedidos')
  const [msg, setMsg] = useState('')
  const [refs, setRefs] = useState({ gifts: [], methods: [], categories: [], tags: [] })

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

  // Tablas de apoyo que usan varias pestañas
  const loadRefs = useCallback(async () => {
    const [g, m, c, t] = await Promise.all([
      supabase.from('gifts').select('*').order('id'),
      supabase.from('payment_methods').select('*').order('sort').order('id'),
      supabase.from('categories').select('*').order('sort'),
      supabase.from('tags').select('*').order('sort').order('id'),
    ])
    setRefs({ gifts: g.data || [], methods: m.data || [], categories: c.data || [], tags: t.data || [] })
  }, [])
  useEffect(() => { if (isAdmin) loadRefs() }, [isAdmin, loadRefs])

  if (noDb)
    return (
      <div className="wrap page-head section narrow">
        <h1>Panel de administración</h1>
        <p className="notice">Falta conectar la base de datos: define <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> (ver README).</p>
      </div>
    )

  if (session === undefined) return <div className="wrap section"><div className="skeleton tall" /></div>

  if (!session)
    return (
      <div className="wrap page-head section narrow">
        <p className="eyebrow">Solo administradores</p>
        <h1>Panel de administración</h1>
        <p className="lead">Entra con la cuenta de Google autorizada.</p>
        <button className="btn primary big" onClick={() => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } })}>
          <GoogleIcon /> Entrar con Google
        </button>
      </div>
    )

  if (isAdmin === null) return <div className="wrap section"><div className="skeleton tall" /></div>

  if (!isAdmin)
    return (
      <div className="wrap page-head section narrow">
        <h1>Sin acceso</h1>
        <p className="notice">La cuenta {session.user.email} no tiene permisos de administrador.</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
      </div>
    )

  return (
    <div className="wrap page-head section">
      <div className="admin-bar">
        <h1>Panel de administración</h1>
        <button className="btn sm ghost" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
      </div>
      {msg && <div className="toast" role="status">{msg}</div>}
      <div className="admin-tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`pill ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'pedidos' && <OrdersTab flash={flash} methods={refs.methods} />}
      {tab === 'equipos' && <ProductsTab flash={flash} categories={refs.categories} gifts={refs.gifts} tags={refs.tags} />}
      {tab === 'ofertas' && <CampaignsTab flash={flash} />}
      {tab === 'ajustes' && <SettingsTab flash={flash} {...refs} reload={loadRefs} />}
      {tab === 'live' && <LiveTab flash={flash} />}
    </div>
  )
}

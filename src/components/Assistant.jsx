import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ArrowUp, ChevronRight, MessageSquareQuote, PackageSearch, Sparkles, UserRound, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase, noDb } from '../lib/supabase'
import { getMyOrders } from '../lib/data'
import { statusLabels, wa } from '../config'
import { useCatalog } from '../lib/hooks'
import { localAnswer } from '../lib/assistantLocal'
import { money } from '../lib/format'
import { splitTitle } from './ProductCard'

const HELLO = { role: 'model', text: 'Hola, soy MacAI. Te ayudo a elegir tu equipo: dime tu presupuesto, el tamaño que prefieres o para qué lo usarás. También resuelvo dudas de batería, garantía y envío.', products: [] }
const QUICK = ['Tengo S/ 3,000 de presupuesto', 'MacBook para diseño', '¿Qué es un ciclo de batería?', 'No veo el que busco']
// Texto con **negrita** y listas sencillas, sin librerías.
function Rich({ text }) {
  const lines = String(text || '').split('\n')
  const inline = (t) => t.split(/(\*\*[^*]+\*\*)/g).map((x, i) => (x.startsWith('**') ? <strong key={i}>{x.slice(2, -2)}</strong> : x))
  const out = []
  let list = []
  const flush = () => { if (list.length) { out.push(<ul key={out.length}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = [] } }
  lines.forEach((l) => {
    const m = l.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)/)
    if (m) list.push(m[1])
    else { flush(); if (l.trim()) out.push(<p key={out.length}>{inline(l)}</p>) }
  })
  flush()
  return <div className="ai-bub">{out}</div>
}

const ASKS_ORDER = /\b(mi|mis|ver)\b.*\b(pedido|pedidos|compra|compras)\b|seguimiento|rastre|donde esta mi|estado de mi/i

// Fila deslizable: se arrastra con el mouse (PC) y la rueda también la mueve de lado.
function dragScroll() {
  let down = false, x0 = 0, s0 = 0, moved = false
  return {
    onMouseDown: (e) => { down = true; moved = false; x0 = e.pageX; s0 = e.currentTarget.scrollLeft; e.currentTarget.classList.add('grabbing') },
    onMouseMove: (e) => { if (!down) return; const dx = e.pageX - x0; if (Math.abs(dx) > 4) moved = true; e.currentTarget.scrollLeft = s0 - dx },
    onMouseUp: (e) => { down = false; e.currentTarget.classList.remove('grabbing') },
    onMouseLeave: (e) => { down = false; e.currentTarget.classList.remove('grabbing') },
    onClickCapture: (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } },
    onWheel: (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY },
  }
}

export default function Assistant() {
  const { products } = useCatalog()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([HELLO])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [session, setSession] = useState(false)
  const [myName, setMyName] = useState('')
  const [hint, setHint] = useState(false)
  useEffect(() => {
    const a = setTimeout(() => setHint(true), 3500), b = setTimeout(() => setHint(false), 9500)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  const end = useRef(null)
  const sendRef = useRef(null)
  const input = useRef(null)

  useEffect(() => {
    document.documentElement.classList.toggle('chat-open', open)
    if (open) setTimeout(() => input.current?.focus(), 300)
    return () => document.documentElement.classList.remove('chat-open')
  }, [open])
  useEffect(() => {
    if (noDb) return
    const nameOf = async (sn) => {
      if (!sn?.user) return setMyName('')
      const m = sn.user.user_metadata || {}
      let n = m.full_name || m.name || ''
      if (!n) { try { const { data } = await supabase.from('profiles').select('full_name').eq('id', sn.user.id).maybeSingle(); n = data?.full_name || '' } catch {} }
      setMyName(String(n).trim().split(/\s+/)[0] || '')
    }
    supabase.auth.getSession().then(({ data }) => { setSession(!!data.session); nameOf(data.session) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sn) => { setSession(!!sn); nameOf(sn) })
    return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, busy])
  useEffect(() => {
    const on = (e) => {
      setOpen(true)
      const ask = e?.detail?.ask
      if (ask) setTimeout(() => sendRef.current?.(ask), 350)
    }
    window.addEventListener('mb:assistant', on)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', esc)
    return () => { window.removeEventListener('mb:assistant', on); document.removeEventListener('keydown', esc) }
  }, [])

  const ordersReply = async () => {
    if (!session) return { role: 'model', text: 'Para ver tus pedidos aquí, inicia sesión con tu cuenta. Si solo tienes el enlace de seguimiento que te enviamos, también puedes abrirlo directamente.', products: [], action: 'login' }
    try {
      const list = await getMyOrders()
      const open = list.filter((o) => !['entregado', 'cancelado'].includes(o.status))
      if (!list.length) return { role: 'model', text: 'Todavía no veo pedidos en tu cuenta. Cuando separes un equipo, aparecerá aquí con cada etapa.', products: [] }
      const shown = open.length ? open : list.slice(0, 3)
      return { role: 'model', text: open.length ? `Tienes ${open.length} pedido${open.length === 1 ? '' : 's'} en curso. Toca uno para ver sus etapas, fechas y documentos.` : 'No tienes pedidos pendientes. Estos son los más recientes:', products: [], orders: shown }
    } catch {
      return { role: 'model', text: 'No pude cargar tus pedidos ahora. Puedes verlos en Mi cuenta.', products: [], action: 'account' }
    }
  }

  const send = async (raw) => {
    const q = (raw ?? text).trim()
    if (!q || busy) return
    setText('')
    const history = [...msgs, { role: 'user', text: q }]
    setMsgs(history)
    setBusy(true)
    if (ASKS_ORDER.test(q)) {
      const out = await ordersReply()
      setMsgs((m) => [...m, out])
      return setBusy(false)
    }
    let out
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.filter((m) => m !== HELLO).map(({ role, text }) => ({ role, text })) }),
        signal: AbortSignal.timeout(16000),
      })
      if (!r.ok) throw new Error(String(r.status))
      out = await r.json()
      if (!out.reply) throw new Error('vacío')
    } catch {
      out = localAnswer(q, products) // sin IA disponible: respuesta con el catálogo cargado
    }
    setMsgs((m) => [...m, { role: 'model', text: out.reply, products: out.products || [], cotizar: !!out.cotizar }])
    setBusy(false)
  }

  const byCode = (p) => products.find((x) => x.code === p.code || x.slug === p.slug) || p

  sendRef.current = send

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button className={`ai-fab ${hint ? 'hint' : ''}`} onClick={() => setOpen(true)} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} aria-label="Abrir asistente MacAI">
            <span className="ai-fab-ic"><Sparkles size={20} /></span>
            <span className="ai-fab-t">Pregunta a MacAI</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.aside className="ai-panel" role="dialog" aria-label="Asistente MacAI" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }}>
            <header>
              <span className="ai-av"><Sparkles size={18} /></span>
              <div><strong>MacAI</strong><small>Asistente de MacBoom</small></div>
              <button className="icon-btn" onClick={() => { setMsgs([HELLO]); setText(''); setBusy(false) }} aria-label="Reiniciar chat" title="Reiniciar chat"><RotateCcw size={17} /></button>
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar asistente"><X size={18} /></button>
            </header>

            <div className="ai-log">
              {msgs.map((m, i) => (
                <div key={i} className={`ai-msg ${m.role}`}>
                  {m.role === 'model' && <span className="ai-mav"><Sparkles size={13} /></span>}
                  {m.role === 'user' ? <div className="ai-bub"><p>{m.text}</p></div> : <Rich text={m.text} />}
                  {m.products?.length > 0 && (
                    <div className="ai-prods">
                      {m.products.map((p) => {
                        const full = byCode(p)
                        return (
                          <Link key={p.code || p.slug} to={`/producto/${p.slug}`} onClick={() => window.innerWidth < 1100 && setOpen(false)} className="ai-prod">
                            <i className="ai-th">{full.images?.[0] ? <img src={full.images[0]} alt="" loading="lazy" /> : <Sparkles size={16} />}</i>
                            <span><b>{splitTitle(full.title)[0]}</b><small>{splitTitle(full.title)[1] || full.category}</small></span>
                            <em className="ai-pr">{money(full.price)}</em>
                            <ChevronRight size={16} />
                          </Link>
                        )
                      })}
                    </div>
                  )}
                  {m.orders?.length > 0 && (
                    <div className="ai-prods">
                      {m.orders.map((o) => (
                        <Link key={o.id} to={`/seguimiento?t=${o.tracking_token}`} onClick={() => setOpen(false)} className="ai-prod ai-order">
                          <span><b>{o.product_title}</b><small>{o.code}</small></span>
                          <em className="ai-st">{statusLabels(o.delivery_type)[o.status] || o.status}</em>
                          <ChevronRight size={16} />
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.action && (
                    <Link className="btn sm primary" to="/cuenta" onClick={() => setOpen(false)}><UserRound size={15} /> {m.action === 'login' ? 'Iniciar sesión' : 'Ir a mi cuenta'}</Link>
                  )}
                  {m.cotizar && (
                    <a className="btn sm primary" href={wa(myName ? `Hola, soy ${myName}. Tengo una duda, ¿me podrían orientar?` : 'Hola, tengo una duda, ¿me podrían orientar?')} target="_blank" rel="noreferrer">
                      <MessageSquareQuote size={15} /> Pedir cotización
                    </a>
                  )}
                </div>
              ))}
              {busy && <div className="ai-msg model"><div className="ai-bub"><p className="ai-typing"><i /><i /><i /></p></div></div>}
              <div ref={end} />
            </div>

            {msgs.length < 3 && !busy && (
              <div className="ai-quick" {...dragScroll()}>
                <button className="ai-q-orders" onClick={() => send('Ver mis pedidos')}><PackageSearch size={14} /> Ver mis pedidos</button>
                {QUICK.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}
              </div>
            )}
            <form className="ai-in" onSubmit={(e) => { e.preventDefault(); send() }}>
              <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe tu pregunta…" maxLength={400} aria-label="Tu mensaje" />
              <button type="submit" disabled={!text.trim() || busy} aria-label="Enviar"><ArrowUp size={19} /></button>
            </form>
            <small className="ai-foot">Respuestas orientativas. El precio y stock final los confirma un asesor.</small>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, ChevronRight, MessageSquareQuote, Sparkles, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCatalog } from '../lib/hooks'
import { localAnswer } from '../lib/assistantLocal'
import { openContact } from '../lib/contact'
import { money } from '../lib/format'
import { splitTitle } from './ProductCard'

const HELLO = { role: 'model', text: 'Hola, soy MacAI. Te ayudo a elegir tu equipo: dime tu presupuesto, el tamaño que prefieres o para qué lo usarás. También resuelvo dudas de batería, garantía y envío.', products: [] }
const QUICK = ['Tengo S/ 3,000 de presupuesto', 'MacBook para diseño', '¿Qué es un ciclo de batería?', 'No veo el que busco']

export default function Assistant() {
  const { products } = useCatalog()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([HELLO])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const input = useRef(null)

  useEffect(() => {
    document.documentElement.classList.toggle('chat-open', open)
    if (open) setTimeout(() => input.current?.focus(), 300)
    return () => document.documentElement.classList.remove('chat-open')
  }, [open])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, busy])
  useEffect(() => {
    const on = () => setOpen(true)
    window.addEventListener('mb:assistant', on)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', esc)
    return () => { window.removeEventListener('mb:assistant', on); document.removeEventListener('keydown', esc) }
  }, [])

  const send = async (raw) => {
    const q = (raw ?? text).trim()
    if (!q || busy) return
    setText('')
    const history = [...msgs, { role: 'user', text: q }]
    setMsgs(history)
    setBusy(true)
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

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button className="ai-fab" onClick={() => setOpen(true)} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} aria-label="Abrir asistente MacAI">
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
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar asistente"><X size={18} /></button>
            </header>

            <div className="ai-log">
              {msgs.map((m, i) => (
                <div key={i} className={`ai-msg ${m.role}`}>
                  <p>{m.text}</p>
                  {m.products?.length > 0 && (
                    <div className="ai-prods">
                      {m.products.map((p) => {
                        const full = byCode(p)
                        return (
                          <Link key={p.code || p.slug} to={`/producto/${p.slug}`} onClick={() => window.innerWidth < 1100 && setOpen(false)} className="ai-prod">
                            <span><b>{splitTitle(full.title)[0]}</b><small>{splitTitle(full.title)[1] || full.category}</small></span>
                            <em className="ai-pr">{money(full.price)}</em>
                            <ChevronRight size={16} />
                          </Link>
                        )
                      })}
                    </div>
                  )}
                  {m.cotizar && (
                    <button className="btn sm primary" onClick={() => openContact({ mode: 'consulta', title: 'Cotiza tu equipo', subject: 'cotización desde el asistente' })}>
                      <MessageSquareQuote size={15} /> Pedir cotización
                    </button>
                  )}
                </div>
              ))}
              {busy && <div className="ai-msg model"><p className="ai-typing"><i /><i /><i /></p></div>}
              <div ref={end} />
            </div>

            {msgs.length < 3 && (
              <div className="ai-quick">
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

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import Modal from './ui/Modal'
import StepArt from './art/StepArt'
import { GUIDE_KEY, useGuide } from '../lib/guide'
import { EXAMPLE_TOKEN } from '../config'

const STEPS = [
  ['Elige tu equipo', 'Explora el catálogo por categoría. Cada equipo muestra su estado, la batería, la garantía y si está en stock, en preventa o a pedido.'],
  ['Reserva por WhatsApp', 'Escribe desde el botón del equipo y conversa con una persona del equipo, no con un bot. Te confirmamos stock y envío.'],
  ['Paga en etapas', 'Separas tu equipo con un adelanto y pagas el saldo después, por Yape, Plin, transferencia o tarjeta. Cada abono queda registrado.'],
  ['Sigue tu pedido', 'Te enviamos un enlace privado con tus pagos y cada etapa: embalaje, envío con Shalom y llegada. Si entras con tu cuenta, te avisamos al celular.'],
  ['Recoge con tu clave', 'Cuando el pago está completo se libera tu clave de recojo. La presentas con tu DNI en la agencia o en la tienda de Ica.'],
]

export default function Onboarding() {
  const { open, setOpen } = useGuide()
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const last = i === STEPS.length - 1

  const close = () => {
    try {
      localStorage.setItem(GUIDE_KEY, '1')
    } catch {}
    setOpen(false)
    setTimeout(() => setI(0), 300)
  }
  const go = (n) => {
    setDir(n > i ? 1 : -1)
    setI(n)
  }

  return (
    <Modal open={open} onClose={close} size="md" hideClose className="bare" label="Guía de compra">
      <div className="guide-art">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, x: 30 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 * dir }} transition={{ duration: 0.22 }}>
            <StepArt step={i} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="guide-copy">
        <div className="eyebrow">Paso {i + 1} de {STEPS.length}</div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} style={{ minHeight: 128 }}>
            <h3>{STEPS[i][0]}</h3>
            <p>{STEPS[i][1]}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="guide-foot">
        <div className="dots" role="tablist" aria-label="Pasos">
          {STEPS.map((s, n) => (
            <button key={s[0]} role="tab" aria-selected={n === i} aria-label={`Paso ${n + 1}: ${s[0]}`} className={n === i ? 'on' : ''} onClick={() => go(n)} />
          ))}
        </div>
        <div className="row" style={{ margin: 0, flexWrap: 'nowrap' }}>
          {i === 0 ? (
            <button className="btn ghost" onClick={close}>Omitir</button>
          ) : (
            <button className="btn ghost icon" onClick={() => go(i - 1)} aria-label="Paso anterior"><ArrowLeft size={18} /></button>
          )}
          {last ? (
            <button className="btn primary" onClick={close}>Empezar <Check size={17} /></button>
          ) : (
            <button className="btn primary" onClick={() => go(i + 1)}>Siguiente <ArrowRight size={17} /></button>
          )}
        </div>
      </div>
      {last && (
        <div style={{ padding: '0 1.5rem 1.3rem' }}>
          <Link className="link" to={`/seguimiento?t=${EXAMPLE_TOKEN}`} onClick={close}>
            Ver cómo se ve el seguimiento de un pedido completo <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </Modal>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Receipt, Smartphone } from 'lucide-react'
import Modal from './ui/Modal'
import StepArt from './art/StepArt'
import { GUIDE_KEY, useGuide } from '../lib/guide'
import { EXAMPLE_TOKEN } from '../config'

const STEPS = [
  {
    t: 'Elige tu equipo',
    d: 'Explora el catálogo por categoría y compara con calma. Cada ficha te dice qué estás comprando, sin letra chica.',
    pts: ['Estado, batería y garantía a la vista', 'Stock inmediato, preventa o a pedido', 'Fotos reales de cada unidad'],
  },
  {
    t: 'Reserva por WhatsApp',
    d: 'Escribe desde el botón del equipo y conversa con una persona del equipo, no con un bot.',
    pts: ['Confirmamos stock y envío', 'Resolvemos tus dudas antes de pagar', 'Separas con un adelanto'],
  },
  {
    t: 'Paga en etapas',
    d: 'Separas tu equipo con un adelanto y pagas el saldo después. Cada abono queda registrado.',
    pts: ['Adelanto, saldo y pagos parciales', 'Yape, Plin, transferencia o tarjeta', 'Comprobante de cada pago'],
  },
  {
    t: 'Sigue tu pedido',
    d: 'Te enviamos un enlace privado con tus pagos y dos líneas de tiempo: la importación USA → Perú y el envío en Perú con Shalom.',
    pts: ['Importación desde USA: compra, almacén, embarque y aduana', 'Envío en Perú: guía, Shalom y recojo', 'Avisos en tu celular si entras con tu cuenta'],
  },
  {
    t: 'Recoge con tu clave',
    d: 'Cuando el pago está completo se libera tu clave de recojo en tu seguimiento.',
    pts: ['Preséntala con tu DNI', 'Recoge en la agencia o en la tienda de Ica'],
  },
  {
    t: 'Instala la app',
    d: 'Ten MacBoom como una app en tu celular o computador y activa las notificaciones para saber cuándo avanza tu pedido.',
    pts: ['Necesitas iniciar sesión con tu cuenta', 'En Mi cuenta → App y avisos está el botón para instalar', 'Activa las notificaciones y te avisamos en cada etapa'],
  },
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

  const st = STEPS[i]
  return (
    <Modal open={open} onClose={close} size="md" hideClose className="bare" label="Guía de compra">
      <div className="guide-art">
        <div className="guide-prog" role="tablist" aria-label="Pasos de la guía">
          {STEPS.map((x, n) => (
            <button key={x.t} role="tab" aria-selected={n === i} aria-label={`Paso ${n + 1}: ${x.t}`} className={n === i ? 'on' : n < i ? 'done' : ''} onClick={() => go(n)} />
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, x: 30 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 * dir }} transition={{ duration: 0.22 }}>
            <StepArt step={i} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="guide-copy">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div className="eyebrow">Paso {i + 1} de {STEPS.length}</div>
            <h3>{st.t}</h3>
            <p>{st.d}</p>
            <ul className="points">
              {st.pts.map((x) => (
                <li key={x}><span className="tick"><Check size={12} strokeWidth={3} /></span>{x}</li>
              ))}
            </ul>
            {i === 3 && (
              <Link className="guide-example" to={`/seguimiento?t=${EXAMPLE_TOKEN}`} onClick={close}>
                <span>
                  <small>Mira cómo queda</small>
                  Un pedido de ejemplo ya completado
                </span>
                <Receipt size={20} />
              </Link>
            )}
            {last && (
              <Link className="guide-example" to="/cuenta?s=app" onClick={close}>
                <span>
                  <small>Cuando quieras</small>
                  Entrar a mi cuenta e instalar la app
                </span>
                <Smartphone size={20} />
              </Link>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="guide-foot">
        {i === 0 ? (
          <button className="btn ghost" onClick={close}>Omitir guía</button>
        ) : (
          <button className="btn ghost" onClick={() => go(i - 1)}><ArrowLeft size={17} /> Atrás</button>
        )}
        {last ? (
          <button className="btn primary" onClick={close}>Empezar a explorar <Check size={17} /></button>
        ) : (
          <button className="btn primary" onClick={() => go(i + 1)}>Siguiente <ArrowRight size={17} /></button>
        )}
      </div>
    </Modal>
  )
}

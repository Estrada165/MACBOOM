import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus } from 'lucide-react'

export const FAQ_ITEMS = [
  ['¿Puedo probar el equipo antes de pagar?', 'Sí. En la tienda de Ica puedes revisarlo en persona. Si estás en otra ciudad, te lo mostramos por videollamada encendido y funcionando antes de que reserves.'],
  ['¿Cómo pago y cuánto debo adelantar?', 'Aceptamos Yape, Plin, transferencia y tarjeta. En preventa y a pedido separas con un adelanto (suele ser el 30%) y pagas el saldo cuando el equipo está listo. Cada abono queda registrado en tu seguimiento.'],
  ['¿Los equipos tienen garantía?', 'Sí. Todos pasan por revisión antes de entregarse e incluyen garantía MacBoom. La fecha de vencimiento aparece en tu seguimiento.'],
  ['¿Emiten boleta o factura?', 'Depende del equipo: cada ficha indica si incluye comprobante. Si lo necesitas, pregúntanos antes de reservar.'],
  ['¿Cómo recibo mi compra si vivo fuera de Ica?', 'Lo enviamos por Shalom a la agencia que elijas. Cuando el pago está completo se libera tu clave de recojo, que presentas con tu DNI.'],
  ['¿Qué diferencia hay entre inmediata, preventa y a pedido?', 'Inmediata: está en tienda y lo llevas o te lo enviamos. Preventa: ya viene en camino y reservas con adelanto. A pedido: lo importamos con la configuración que elijas, con precio referencial.'],
]

export default function Faq({ items = FAQ_ITEMS }) {
  const [open, setOpen] = useState(0)
  return (
    <div className="faq">
      {items.map(([q, a], i) => {
        const on = open === i
        return (
          <div key={q} className={`faq-item ${on ? 'open' : ''}`}>
            <button className="faq-q" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
              <span>{q}</span>
              <span className="pm"><Plus size={16} /></span>
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div className="faq-a" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
                  <p>{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

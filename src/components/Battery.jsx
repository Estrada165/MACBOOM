import { useEffect, useRef, useState } from 'react'
import { BatteryCharging, Info, RefreshCw, ShieldCheck } from 'lucide-react'
import Modal from './ui/Modal'

// Ciclos de carga nominales que Apple indica antes de llegar al 80 % de capacidad.
const RATED = { laptop: 1000, tablet: 1000, acc: 500 }

const level = (h) => (h >= 90 ? { k: 'ok', t: 'Excelente' } : h >= 85 ? { k: 'good', t: 'Muy buena' } : h >= 80 ? { k: 'mid', t: 'Buena' } : { k: 'low', t: 'Desgastada' })

export default function Battery({ health, cycles, kind = 'laptop' }) {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) return setSeen(true)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  if (health == null) return null
  const lv = level(health)
  const rated = RATED[kind] || 1000
  const used = cycles != null ? Math.min(100, Math.round((cycles / rated) * 100)) : null

  return (
    <div ref={ref} className={`batt b-${lv.k} ${seen ? 'in' : ''}`}>
      <div className="batt-top">
        <span className="batt-ic"><BatteryCharging size={17} /></span>
        <div className="batt-title">
          <strong>Salud de la batería</strong>
          <small>{lv.t}</small>
        </div>
        <button type="button" className="batt-info" onClick={() => setOpen(true)} aria-label="¿Qué significa la salud de la batería y los ciclos?" title="¿Qué significa esto?">
          <Info size={16} />
        </button>
      </div>

      <div className="batt-main">
        <div className="batt-cell" role="img" aria-label={`Salud de la batería ${health}%`}>
          <span style={{ width: `${Math.max(4, Math.min(100, health))}%` }} />
          <b>{health}%</b>
        </div>
        <span className="batt-cap" aria-hidden="true" />
      </div>
      <p className="batt-line">Conserva el <strong>{health}%</strong> de su capacidad original.</p>

      {cycles != null && (
        <div className="batt-cycles">
          <div className="batt-cyc-head">
            <span><RefreshCw size={14} /> Ciclos de carga</span>
            <strong>{cycles} <small>de {rated} (referencial)</small></strong>
          </div>
          <div className="batt-bar"><span style={{ width: `${Math.max(2, used)}%` }} /></div>
          <small>Equivale al {used}% del uso de referencia. Es una guía, no una garantía de duración.</small>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Entiende la batería" subtitle="Dos datos que te dicen cuánto le queda" size="sm">
        <div className="batt-help">
          <section>
            <h4><BatteryCharging size={16} /> Salud (porcentaje)</h4>
            <p>Es cuánta carga aguanta hoy comparada con cuando era nueva. Una batería al <strong>{health}%</strong> dura {health}% de lo que duraba de fábrica. Sobre 85% es un uso normal del día a día; bajo 80% ya se nota que dura menos.</p>
          </section>
          {cycles != null && (
            <section>
              <h4><RefreshCw size={16} /> Ciclos de carga</h4>
              <p>Un ciclo es usar el 100% de la batería, aunque sea en varias cargas parciales (por ejemplo 50% hoy y 50% mañana). No importa cuántas veces lo conectes, solo cuánta energía gastas. Este equipo lleva <strong>{cycles}</strong>; Como referencia, Apple indica unos <strong>{rated}</strong> ciclos antes de bajar al 80% de capacidad; es un valor orientativo y no asegura cuánto durará este equipo.</p>
            </section>
          )}
          <section className="batt-good">
            <h4><ShieldCheck size={16} /> Qué ganas con esto</h4>
            <p>Medimos ambos datos antes de publicar el equipo, así sabes exactamente lo que compras. Si algo no coincide al recibirlo, la garantía MacBoom te cubre.</p>
          </section>
        </div>
      </Modal>
    </div>
  )
}

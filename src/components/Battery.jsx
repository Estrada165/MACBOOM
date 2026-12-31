import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BatteryCharging, Gauge, RefreshCw, ShieldCheck, Zap } from 'lucide-react'

// Ciclos de carga nominales que Apple indica antes de llegar al 80 % de capacidad.
const RATED = { laptop: 1000, tablet: 1000, acc: 500 }
const SCALE = [
  { min: 90, k: 'ok', t: 'Excelente', d: 'Casi como nueva' },
  { min: 85, k: 'good', t: 'Muy buena', d: 'Uso normal de todo el día' },
  { min: 80, k: 'mid', t: 'Buena', d: 'Dura algo menos que nueva' },
  { min: 0, k: 'low', t: 'Desgastada', d: 'Se nota que dura menos' },
]
const level = (h) => SCALE.find((s) => h >= s.min)

export default function Battery({ health, cycles, kind = 'laptop' }) {
  const [seen, setSeen] = useState(false)
  const [tab, setTab] = useState('salud')
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) return setSeen(true)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  if (health == null) return null

  const lv = level(health)
  const rated = RATED[kind] || 1000
  const used = cycles != null ? Math.min(100, Math.round((cycles / rated) * 100)) : null
  const tabs = [['salud', Gauge, 'Salud'], ...(cycles != null ? [['ciclos', RefreshCw, 'Ciclos']] : []), ['escala', ShieldCheck, 'Cómo leerla']]

  return (
    <section ref={ref} className={`bt box b-${lv.k} ${seen ? 'in' : ''}`} aria-label="Salud de la batería">
      <div className="bt-viz">
        <div className="bt-shell" role="img" aria-label={`Salud de la batería ${health}%`}>
          <span className="bt-fill" style={{ '--h': `${Math.max(4, Math.min(100, health))}%` }} />
          <span className="bt-bolt"><Zap size={30} /></span>
          <b className="bt-num">{health}<small>%</small></b>
        </div>
        <span className="bt-nub" aria-hidden="true" />
        <p className="bt-lv"><strong>{lv.t}</strong><span>{lv.d}</span></p>
      </div>

      <div className="bt-info">
        <h2><BatteryCharging size={19} /> Salud de la batería</h2>
        <div className="bt-tabs" role="tablist">
          {tabs.map(([k, Icon, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon size={15} /> {label}</button>
          ))}
        </div>

        <div className="bt-panel">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {tab === 'salud' && (
                <>
                  <p>Es cuánta carga aguanta hoy comparada con cuando era nueva. Este equipo conserva el <strong>{health}%</strong>.</p>
                  <div className="bt-cmp">
                    <div><small>Batería nueva</small><span className="bar"><i style={{ '--w': '100%' }} /></span><b>100%</b></div>
                    <div className="me"><small>Este equipo</small><span className="bar"><i style={{ '--w': `${health}%` }} /></span><b>{health}%</b></div>
                  </div>
                  <p className="bt-tip">Por cada 10 horas que duraba nueva, hoy te da unas <strong>{(health / 10).toFixed(1).replace('.0', '')}</strong>.</p>
                </>
              )}
              {tab === 'ciclos' && (
                <>
                  <p>Un ciclo es gastar el 100% de la batería, aunque sea en varias cargas parciales. Este equipo lleva <strong>{cycles}</strong>.</p>
                  <div className="bt-demo" aria-hidden="true">
                    <span className="mini"><i style={{ '--w': '50%' }} /></span>
                    <em>+</em>
                    <span className="mini"><i style={{ '--w': '50%' }} /></span>
                    <em>=</em>
                    <b>1 ciclo</b>
                  </div>
                  <div className="bt-cyc">
                    <div><span>{cycles} ciclos</span><span>referencia: {rated}</span></div>
                    <span className="bar"><i style={{ '--w': `${Math.max(2, used)}%` }} /></span>
                    <small>Equivale al {used}% del uso de referencia de Apple. Es una guía, no una promesa de duración.</small>
                  </div>
                </>
              )}
              {tab === 'escala' && (
                <>
                  <p>Así leemos el porcentaje. Medimos la salud antes de publicar cada equipo.</p>
                  <ul className="bt-scale">
                    {SCALE.map((s) => (
                      <li key={s.k} className={`${s.k} ${s.k === lv.k ? 'cur' : ''}`}>
                        <i />
                        <span><b>{s.t}</b> <small>{s.min ? `${s.min}% o más` : 'menos de 80%'}</small></span>
                        <em>{s.d}</em>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}

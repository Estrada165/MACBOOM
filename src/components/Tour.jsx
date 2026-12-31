import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, X } from 'lucide-react'

// Guía interactiva de primera visita: resalta una parte de la pantalla y la explica.
export default function Tour({ id, steps }) {
  const key = `mb-tour-${id}`
  const [i, setI] = useState(-1)
  const [box, setBox] = useState(null)
  const seen = () => { try { return localStorage.getItem(key) } catch { return '1' } }
  const done = () => { try { localStorage.setItem(key, '1') } catch { /* sin almacenamiento */ } setI(-1) }

  useEffect(() => { if (!seen()) { const t = setTimeout(() => setI(0), 1400); return () => clearTimeout(t) } }, [])

  useLayoutEffect(() => {
    if (i < 0) return
    const el = document.querySelector(steps[i].sel)
    if (!el) { i + 1 < steps.length ? setI(i + 1) : done(); return }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    el.classList.add('tour-hl')
    const measure = () => { const r = el.getBoundingClientRect(); setBox({ top: r.top, left: r.left, w: r.width, h: r.height }) }
    const t = setTimeout(measure, 350); measure()
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true)
    return () => { clearTimeout(t); el.classList.remove('tour-hl'); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true) }
  }, [i])

  if (i < 0 || !box) return null
  const s = steps[i]
  const below = box.top + box.h + 230 < window.innerHeight
  const style = { left: Math.max(12, Math.min(box.left, window.innerWidth - 332)), top: below ? box.top + box.h + 14 : Math.max(12, box.top - 190) }
  return createPortal(
    <div className="tour" role="dialog" aria-label="Guía rápida">
      <div className="tour-ring" style={{ top: box.top - 6, left: box.left - 6, width: box.w + 12, height: box.h + 12 }} />
      <div className="tour-pop" style={style}>
        <button className="icon-btn tour-x" onClick={done} aria-label="Cerrar guía"><X size={16} /></button>
        <small>{i + 1} de {steps.length}</small>
        <b>{s.title}</b>
        <p>{s.text}</p>
        <div className="tour-act">
          <button className="btn sm" onClick={done}>Omitir</button>
          <button className="btn sm primary" onClick={() => (i + 1 < steps.length ? setI(i + 1) : done())}>{i + 1 < steps.length ? <>Siguiente <ArrowRight size={14} /></> : 'Entendido'}</button>
        </div>
      </div>
    </div>,
    document.body
  )
}

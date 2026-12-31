import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import Photo from './Photo'
import { splitTitle } from './ProductCard'
import { money } from '../lib/format'
import { CATEGORY_LABEL } from '../config'

// Selector de equipo: buscador + filtro por tipo. En PC se despliega siempre hacia abajo;
// en móvil sube como hoja inferior.
export default function ProductPicker({ products, value, onPick, taken = [], label }) {
  const btn = useRef(null)
  const panel = useRef(null)
  const input = useRef(null)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [pos, setPos] = useState(null)
  const [mobile, setMobile] = useState(false)
  const drag = useRef(null)
  // Arrastrar los filtros con el mouse (en pantalla táctil ya se desliza solo)
  const catDown = (e) => {
    if (e.pointerType === 'touch') return
    const el = e.currentTarget
    drag.current = { x: e.clientX, left: el.scrollLeft, moved: false }
    const move = (ev) => { const d = drag.current; if (!d) return; const dx = ev.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true; el.scrollLeft = d.left - dx }
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); setTimeout(() => (drag.current = null), 0) }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
  }
  const catClick = (e) => { if (drag.current?.moved) e.stopPropagation() }

  const current = products.find((p) => p.slug === value)
  const cats = useMemo(() => [...new Set(products.map((p) => p.category).filter(Boolean))], [products])
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return products.filter((p) => (!cat || p.category === cat) && (!t || `${p.title} ${CATEGORY_LABEL[p.category] || ''}`.toLowerCase().includes(t)))
  }, [products, q, cat])

  const place = () => {
    const small = window.innerWidth <= 640
    setMobile(small)
    const r = btn.current?.getBoundingClientRect()
    if (!r || small) return setPos({})
    const room = window.innerHeight - r.bottom - 16
    setPos({ left: r.left, width: Math.max(r.width, 340), top: r.bottom + 8, max: Math.max(260, Math.min(430, room)) })
  }

  useLayoutEffect(() => {
    if (!open) return
    // si queda poco espacio debajo, se baja la página en vez de abrir hacia arriba
    const r = btn.current?.getBoundingClientRect()
    if (r && window.innerWidth > 640 && window.innerHeight - r.bottom < 300) window.scrollBy({ top: 300 - (window.innerHeight - r.bottom), behavior: 'auto' })
    place()
  }, [open])

  useEffect(() => {
    if (!open) return
    setQ(''); setCat('')
    const t = setTimeout(() => window.innerWidth > 640 && input.current?.focus(), 60)
    const away = (e) => { if (!btn.current?.contains(e.target) && !panel.current?.contains(e.target)) setOpen(false) }
    const key = (e) => e.key === 'Escape' && (e.stopPropagation(), setOpen(false), btn.current?.focus())
    const onScroll = (e) => { if (window.innerWidth > 640 && !panel.current?.contains(e.target)) place() }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', key)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', onScroll, true)
    if (window.innerWidth <= 640) document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(t)
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', key)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', onScroll, true)
      document.body.style.overflow = ''
    }
  }, [open])

  const pick = (p) => { if (taken.includes(p.slug) && p.slug !== value) return; onPick(p.slug); setOpen(false) }

  const body = (
    <>
      <div className="pp-search">
        <Search size={17} aria-hidden="true" />
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar modelo, chip, memoria…" aria-label="Buscar equipo" />
        {q && <button type="button" onClick={() => setQ('')} aria-label="Borrar búsqueda"><X size={15} /></button>}
      </div>
      {cats.length > 1 && (
        <div className="pp-cats" role="group" aria-label="Tipo de equipo" onPointerDown={catDown} onClickCapture={catClick}>
          <button type="button" className={!cat ? 'on' : ''} onClick={() => setCat('')}>Todos</button>
          {cats.map((c) => <button key={c} type="button" className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{CATEGORY_LABEL[c] || c}</button>)}
        </div>
      )}
      <ul className="pp-list" role="listbox" style={!mobile && pos?.max ? { maxHeight: pos.max - 108 } : undefined}>
        {list.map((p) => {
          const [name, spec] = splitTitle(p.title)
          const used = taken.includes(p.slug) && p.slug !== value
          return (
            <li key={p.id} role="option" aria-selected={p.slug === value} aria-disabled={used || undefined} className={`${p.slug === value ? 'sel-on' : ''} ${used ? 'used' : ''}`} onClick={() => pick(p)}>
              <span className="pp-ph"><Photo src={p.images?.[0]} alt="" thumb label="" /></span>
              <span className="pp-tx"><b>{name}</b><small>{[spec, used ? 'Ya elegido' : null].filter(Boolean).join(' · ')}</small></span>
              <span className="pp-pr">{money(p.price)}</span>
              {p.slug === value && <Check size={16} aria-hidden="true" />}
            </li>
          )
        })}
        {!list.length && <li className="pp-none">No encontramos ese equipo. Prueba con otra palabra.</li>}
      </ul>
    </>
  )

  return (
    <>
      <button ref={btn} type="button" className={`pp-btn ${current ? 'has' : ''} ${open ? 'open' : ''}`} onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={label}>
        {current ? (
          <>
            <span className="pp-ph"><Photo src={current.images?.[0]} alt="" thumb label="" /></span>
            <span className="pp-tx"><b>{splitTitle(current.title)[0]}</b><small>{[splitTitle(current.title)[1], money(current.price)].filter(Boolean).join(' · ')}</small></span>
          </>
        ) : (
          <span className="pp-tx"><b>Elegir equipo</b><small>Busca por modelo o tipo</small></span>
        )}
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {createPortal(
        <AnimatePresence>
          {open && pos && (mobile ? (
            <motion.div className="pp-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
              <motion.div ref={panel} className="pp-sheet" role="dialog" aria-label={label} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
                <span className="pp-grip" aria-hidden="true" />
                <div className="pp-top"><b>{label}</b><button type="button" onClick={() => setOpen(false)} aria-label="Cerrar"><X size={18} /></button></div>
                {body}
              </motion.div>
            </motion.div>
          ) : (
            <motion.div ref={panel} className="pp-pop" role="dialog" aria-label={label} style={{ left: pos.left, top: pos.top, width: pos.width }} initial={{ opacity: 0, y: -6, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.16 }}>
              {body}
            </motion.div>
          ))}
        </AnimatePresence>,
        document.body
      )}
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, X } from 'lucide-react'
import { useScrollLock } from '../lib/scrollLock'
import Photo from './Photo'

// Galería a pantalla completa: muestra la foto ORIGINAL completa, sin zoom al tocarla.
// Varias fotos: flechas, teclado, deslizar con el dedo y tira de miniaturas numeradas.
// El zoom es opcional con el botón de la lupa; con zoom activo se arrastra para recorrer la foto.
export default function ImageViewer({ src, images, index = 0, title, onClose, children }) {
  const list = images?.length ? images : src ? [src] : []
  const [i, setI] = useState(Math.min(index, Math.max(list.length - 1, 0)))
  const [zoom, setZoom] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const stage = useRef(null)
  const drag = useRef(null)
  const many = list.length > 1
  useScrollLock(true)

  const go = (d) => {
    if (!many) return
    setZoom(false)
    setI((x) => (x + d + list.length) % list.length)
  }
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const down = (e) => { drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y } }
  const move = (e) => {
    const d = drag.current
    if (!d || !zoom || !stage.current) return
    const r = stage.current.getBoundingClientRect()
    setPos({
      x: Math.min(100, Math.max(0, d.px - ((e.clientX - d.x) / r.width) * 100)),
      y: Math.min(100, Math.max(0, d.py - ((e.clientY - d.y) / r.height) * 100)),
    })
  }
  const up = (e) => {
    const d = drag.current
    drag.current = null
    if (!d || zoom || !many) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y)) go(dx < 0 ? 1 : -1)
  }

  const cur = list[i]
  return createPortal(
    <div className="viewer" role="dialog" aria-modal="true" aria-label={title || 'Imagen'} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="viewer-bar">
        <strong>{title}{many && <span className="viewer-count"> · {i + 1} / {list.length}</span>}</strong>
        <span className="viewer-act">
          {cur && <button className="icon-btn bordered" onClick={() => { setZoom((z) => !z); setPos({ x: 50, y: 50 }) }} aria-label={zoom ? 'Alejar' : 'Acercar'} title={zoom ? 'Alejar' : 'Acercar'}>{zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}</button>}
          <button className="icon-btn bordered" onClick={onClose} aria-label="Cerrar visor"><X size={19} /></button>
        </span>
      </div>
      <div className="viewer-frame" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div ref={stage} className={`viewer-stage ${zoom ? 'zoomed' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (drag.current = null)}>
          {cur ? (
            <img key={cur} src={cur} alt={title || ''} draggable="false" style={zoom ? { transformOrigin: `${pos.x}% ${pos.y}%`, transform: 'scale(2.2)' } : undefined} />
          ) : (
            <div>{children}</div>
          )}
        </div>
        {many && !zoom && (
          <>
            <button className="nav-arrow left" onClick={() => go(-1)} aria-label="Foto anterior"><ChevronLeft size={22} /></button>
            <button className="nav-arrow right" onClick={() => go(1)} aria-label="Foto siguiente"><ChevronRight size={22} /></button>
          </>
        )}
      </div>
      {many && (
        <div className="viewer-thumbs">
          {list.map((u, k) => (
            <button key={u} className={k === i ? 'on' : ''} onClick={() => { setZoom(false); setI(k) }} aria-label={`Foto ${k + 1}`}><Photo src={u} thumb /><em>{k + 1}</em></button>
          ))}
        </div>
      )}
    </div>,
    document.body
  )
}

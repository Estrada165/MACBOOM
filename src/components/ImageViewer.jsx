import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, ZoomIn, X } from 'lucide-react'
import { useScrollLock } from '../lib/scrollLock'
import Photo from './Photo'

// Visor a pantalla completa: muestra el ARCHIVO ORIGINAL (no la miniatura) y permite zoom.
// Con varias fotos: flechas, teclado, deslizar con el dedo y tira de miniaturas.
// Clic alterna el zoom; con el zoom activo, mover el cursor o el dedo desplaza la imagen.
export default function ImageViewer({ src, images, index = 0, title, onClose, children }) {
  const list = images?.length ? images : src ? [src] : []
  const [i, setI] = useState(Math.min(index, Math.max(list.length - 1, 0)))
  const [zoom, setZoom] = useState(false)
  const [tall, setTall] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const box = useRef(null)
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

  const move = (e) => {
    if (!zoom || tall || !box.current) return
    const r = box.current.getBoundingClientRect()
    const p = e.touches ? e.touches[0] : e
    setPos({
      x: Math.min(100, Math.max(0, ((p.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((p.clientY - r.top) / r.height) * 100)),
    })
  }
  const down = (e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false } }
  const up = (e) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const dx = e.clientX - d.x
    if (!zoom && many && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { go(dx < 0 ? 1 : -1); d.moved = true }
    else if (Math.abs(dx) < 6 && Math.abs(e.clientY - d.y) < 6) setZoom((z) => !z)
  }

  const cur = list[i]
  return createPortal(
    <div className="viewer" role="dialog" aria-modal="true" aria-label={title || 'Imagen'}>
      <div className="viewer-bar">
        <strong>{title}{many && <span className="viewer-count"> · {i + 1} / {list.length}</span>}</strong>
        <button className="icon-btn bordered" onClick={onClose} aria-label="Cerrar visor"><X size={19} /></button>
      </div>
      <div ref={box} className={`viewer-stage ${zoom ? 'zoomed' : ''} ${tall ? 'tall' : ''}`} onPointerDown={down} onPointerUp={up} onMouseMove={move} onTouchMove={move}>
        {cur ? (
          <img
            key={cur}
            src={cur}
            alt={title || ''}
            draggable="false"
            onLoad={(e) => setTall(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth > 1.7)}
            style={tall ? { width: zoom ? 'min(1700px, 220%)' : 'min(780px, 100%)' } : zoom ? { transformOrigin: `${pos.x}% ${pos.y}%`, transform: 'scale(2.6)' } : undefined}
          />
        ) : (
          <div>{children}</div>
        )}
        {many && !zoom && (
          <>
            <button className="nav-arrow left" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => go(-1)} aria-label="Foto anterior"><ChevronLeft size={22} /></button>
            <button className="nav-arrow right" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => go(1)} aria-label="Foto siguiente"><ChevronRight size={22} /></button>
          </>
        )}
      </div>
      {many && (
        <div className="viewer-thumbs">
          {list.map((u, k) => (
            <button key={u} className={k === i ? 'on' : ''} onClick={() => { setZoom(false); setI(k) }} aria-label={`Foto ${k + 1}`}><Photo src={u} thumb /></button>
          ))}
        </div>
      )}
      <p className="viewer-hint"><ZoomIn size={14} style={{ verticalAlign: '-2px' }} /> {zoom ? (tall ? 'Desliza para recorrer · toca para alejar' : 'Mueve para recorrer · toca para alejar') : tall ? 'Desliza para leer todo · toca para acercar sin perder calidad' : many ? 'Toca para acercar · desliza para ver más fotos' : 'Toca para acercar'}</p>
    </div>,
    document.body
  )
}

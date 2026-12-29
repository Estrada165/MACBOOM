import { useEffect, useRef, useState } from 'react'

// Visor a pantalla completa: muestra el ARCHIVO ORIGINAL (no la miniatura) y permite zoom.
// Clic o doble toque alterna el zoom; con el zoom activo, mover el cursor o el dedo desplaza la imagen.
export default function ImageViewer({ src, title, onClose, children }) {
  const [zoom, setZoom] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const box = useRef(null)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const move = (e) => {
    if (!zoom || !box.current) return
    const r = box.current.getBoundingClientRect()
    const p = e.touches ? e.touches[0] : e
    setPos({
      x: Math.min(100, Math.max(0, ((p.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((p.clientY - r.top) / r.height) * 100)),
    })
  }

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={title || 'Imagen'}>
      <div className="viewer-bar">
        <strong>{title}</strong>
        <button className="btn ghost" onClick={onClose} aria-label="Cerrar visor">
          Cerrar ✕
        </button>
      </div>
      <div
        ref={box}
        className={`viewer-stage ${zoom ? 'zoomed' : ''}`}
        onClick={() => setZoom((z) => !z)}
        onMouseMove={move}
        onTouchMove={move}
      >
        {src ? (
          <img
            src={src}
            alt={title || ''}
            draggable="false"
            style={zoom ? { transformOrigin: `${pos.x}% ${pos.y}%`, transform: 'scale(2.6)' } : undefined}
          />
        ) : (
          <div className="viewer-art">{children}</div>
        )}
      </div>
      <p className="viewer-hint">{zoom ? 'Mueve para recorrer · clic para alejar' : 'Clic para acercar'}</p>
    </div>
  )
}

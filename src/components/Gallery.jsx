import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react'
import Photo from './Photo'
import ImageViewer from './ImageViewer'

// Galería del producto: flechas al pasar el cursor, deslizar en móvil, miniaturas y visor con zoom.
export default function Gallery({ images, title }) {
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const start = useRef(null)
  const many = images.length > 1
  const go = (d) => setI((x) => (x + d + images.length) % images.length)

  const down = (e) => { start.current = { x: e.clientX, y: e.clientY } }
  const up = (e) => {
    const s = start.current
    start.current = null
    if (!s) return
    const dx = e.clientX - s.x
    if (many && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1)
    else if (Math.abs(dx) < 6 && images[i]) setOpen(true)
  }
  const stop = (e) => e.stopPropagation()

  return (
    <div className="gallery">
      <div className={`gallery-main ${images[i] ? 'has-img' : ''}`} onPointerDown={down} onPointerUp={up} role="group" aria-roledescription="carrusel" aria-label={`Fotos de ${title}`}>
        <div className="g-track" style={{ transform: `translateX(-${i * 100}%)` }}>
          {(images.length ? images : [null]).map((src, k) => (
            <div className="g-slide" key={src || 'empty'} aria-hidden={k !== i}>
              <Photo src={src} alt={k === i ? title : ''} />
            </div>
          ))}
        </div>
        {many && (
          <>
            <button className="g-arrow left" onPointerDown={stop} onPointerUp={stop} onClick={() => go(-1)} aria-label="Foto anterior"><ChevronLeft size={20} /></button>
            <button className="g-arrow right" onPointerDown={stop} onPointerUp={stop} onClick={() => go(1)} aria-label="Foto siguiente"><ChevronRight size={20} /></button>
            <span className="g-count">{i + 1} / {images.length}</span>
          </>
        )}
        {images[i] && <span className="zoom-hint"><ZoomIn size={14} /> Toca para ampliar</span>}
      </div>
      {many && (
        <div className="thumbs">
          {images.map((src, k) => (
            <button key={src} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`}><Photo src={src} thumb /></button>
          ))}
        </div>
      )}
      {open && <ImageViewer images={images} index={i} title={title} onClose={() => setOpen(false)} />}
    </div>
  )
}

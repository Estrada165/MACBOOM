import { useState } from 'react'
import { thumbOf } from '../lib/images'

// Foto con espacio vacío cuando todavía no se subió ninguna (se carga desde el panel de administración).
// "thumb" usa la miniatura liviana; si no existe, cae al original.
export default function Photo({ src, alt = '', thumb = false, label = 'Foto próximamente', className = '', onLoad }) {
  const [failed, setFailed] = useState(false)
  const [origFallback, setOrigFallback] = useState(false)
  if (!src || failed)
    return (
      <div className={`photo-empty ${className}`} role="img" aria-label={label}>
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <circle cx="12" cy="12" r="3.2" />
          <path d="M8 5l1.2-2h5.6L16 5" />
        </svg>
        <span>{label}</span>
      </div>
    )
  const url = thumb && !origFallback ? thumbOf(src) : src
  return (
    <img
      className={className}
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={onLoad}
      onError={() => (thumb && !origFallback && url !== src ? setOrigFallback(true) : setFailed(true))}
    />
  )
}

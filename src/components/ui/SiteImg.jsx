import { useEffect, useState } from 'react'

// Foto con respaldo: si la imagen no carga (sin internet, enlace caído), se muestra el respaldo vectorial.
export default function SiteImg({ src, alt = '', className = '', fallback = null, ...rest }) {
  const [bad, setBad] = useState(!src)
  const [ok, setOk] = useState(false)
  useEffect(() => { setBad(!src); setOk(false) }, [src])
  if (bad) return fallback
  return (
    <img
      className={`${className} ${ok ? 'is-in' : ''}`}
      src={src}
      alt={alt}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => setOk(true)}
      onError={() => setBad(true)}
      {...rest}
    />
  )
}

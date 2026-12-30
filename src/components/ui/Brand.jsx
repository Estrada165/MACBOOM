import { useSite } from '../../lib/site'

// Marca: una "M" trazada con una sola línea y un punto de señal. Todo vectorial.
export function LogoMark({ size = 28, draw = false }) {
  return (
    <svg className={`logomark ${draw ? 'draw' : ''}`} width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="currentColor" className="lm-bg" />
      <path className="lm-path" d="M8 23V10.5L16 19l8-8.5V23" stroke="var(--bg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="lm-dot" cx="24" cy="8" r="2.6" fill="var(--sig)" />
    </svg>
  )
}

// Si la tienda subió su logo desde el panel, se usa ese (versión clara y, opcional, oscura).
// Si no, se muestra la marca vectorial de respaldo.
export function Wordmark({ size = 28, onDark = false }) {
  const { s } = useSite()
  const light = s.logo_url
  const dark = s.logo_dark_url
  if (light || dark) {
    const base = light || dark
    return (
      <span className="wordmark has-logo" style={{ '--logo-h': `${Math.round(size * 1.25)}px` }}>
        {onDark ? (
          <img className={`brand-img ${dark ? '' : 'to-white'}`} src={dark || base} alt="MacBoom" />
        ) : (
          <>
            <img className="brand-img for-light" src={base} alt="MacBoom" />
            <img className="brand-img for-dark" src={dark || base} alt="" aria-hidden="true" />
          </>
        )}
      </span>
    )
  }
  return (
    <span className="wordmark">
      <LogoMark size={size} />
      <span>MacBoom</span>
    </span>
  )
}

// Ícono de WhatsApp (vectorial)
export function WhatsAppIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

export function GoogleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23 12.27c0-.8-.07-1.57-.2-2.3H12v4.35h6.17a5.28 5.28 0 0 1-2.29 3.46v2.87h3.7C21.74 18.65 23 15.7 23 12.27z" />
      <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1.03 7.6-2.8l-3.7-2.87c-1.03.69-2.35 1.1-3.9 1.1-3 0-5.53-2.02-6.44-4.74H1.74v2.97A11.5 11.5 0 0 0 12 23.5z" />
      <path fill="#FBBC05" d="M5.56 14.19a6.9 6.9 0 0 1 0-4.38V6.84H1.74a11.5 11.5 0 0 0 0 10.32l3.82-2.97z" />
      <path fill="#EA4335" d="M12 5.07c1.69 0 3.2.58 4.4 1.72l3.3-3.3C17.7 1.6 15.1.5 12 .5A11.5 11.5 0 0 0 1.74 6.84l3.82 2.97C6.47 7.09 9 5.07 12 5.07z" />
    </svg>
  )
}

// Redes sociales (vectoriales, sin imágenes)
export function InstagramIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5.2" />
      <circle cx="12" cy="12" r="4.1" />
      <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function TikTokIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.37-2.48V9.66a5.7 5.7 0 0 0-.78-.05 5.69 5.69 0 0 0-5.7 5.69 5.69 5.69 0 0 0 5.7 5.7 5.7 5.7 0 0 0 5.69-5.7V9.1a7.4 7.4 0 0 0 4.3 1.38V7.43a4.3 4.3 0 0 1-3.24-1.61z" />
    </svg>
  )
}

export function FacebookIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" />
    </svg>
  )
}

export function YouTubeIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10.3 9.4v5.2l4.5-2.6-4.5-2.6z" fill="currentColor" />
    </svg>
  )
}

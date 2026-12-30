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
      <path d="M12.04 2A9.9 9.9 0 0 0 3.5 16.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.13 15.07l-.3-.18-3.1.82.83-3.02-.2-.31A8.1 8.1 0 0 1 12.04 3.8zM8.6 7.5c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.07 3.3 5.1 4.5 2.52 1 3.03.8 3.58.75.55-.05 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5z" />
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

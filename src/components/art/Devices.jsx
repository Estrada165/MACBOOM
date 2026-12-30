import { useId } from 'react'

// Ilustraciones vectoriales de los equipos. No son fotos: son la identidad visual de cada categoría
// hasta que se suban las fotos reales desde el panel.

function Wallpaper({ id, w, h, x, y, r = 6, hue = 'sig' }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-a`} cx="78%" cy="85%" r="75%">
          <stop offset="0" stopColor="var(--sig)" stopOpacity=".95" />
          <stop offset=".55" stopColor="var(--sig)" stopOpacity=".12" />
          <stop offset="1" stopColor="var(--sig)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-b`} cx="12%" cy="10%" r="70%">
          <stop offset="0" stopColor="#7c8cff" stopOpacity=".55" />
          <stop offset="1" stopColor="#7c8cff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-c`}>
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={r} fill="#0b0c0a" />
      <g clipPath={`url(#${id}-c)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-a)`} />
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-b)`} />
        <path d={`M${x} ${y + h * 0.72} C ${x + w * 0.25} ${y + h * 0.5}, ${x + w * 0.5} ${y + h * 0.95}, ${x + w} ${y + h * 0.6}`} fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="1.2" />
        <path d={`M${x} ${y + h * 0.82} C ${x + w * 0.3} ${y + h * 0.6}, ${x + w * 0.55} ${y + h * 1.02}, ${x + w} ${y + h * 0.72}`} fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="1.2" />
        <rect x={x} y={y} width={w} height="7" fill="#fff" fillOpacity=".06" />
        <rect x={x + w * 0.36} y={y + h - 11} width={w * 0.28} height="7" rx="3.5" fill="#fff" fillOpacity=".16" />
      </g>
    </g>
  )
}

export function LaptopArt({ variant = 'pro', className = '', bodyColor }) {
  const uid = useId().replace(/:/g, '')
  const pro = variant === 'pro'
  const neo = variant === 'neo'
  return (
    <svg className={`art art-laptop ${className}`} viewBox="0 0 420 270" fill="none" role="img" aria-label="Ilustración de laptop">
      <ellipse cx="210" cy="252" rx="170" ry="9" fill="var(--ink)" opacity=".08" />
      {/* tapa */}
      <rect x="58" y="14" width="304" height="196" rx={pro ? 14 : 16} className={neo ? 'neo-body' : 'art-body'} style={bodyColor ? { fill: bodyColor } : undefined} />
      <Wallpaper id={uid} x={68} y={24} w={284} h={174} r={pro ? 6 : 8} />
      {pro && <rect x="188" y="24" width="44" height="9" rx="4.5" className="art-body" />}
      {/* base */}
      <path d="M26 212h368l-9 24a10 10 0 0 1-9.4 6.5H44.4a10 10 0 0 1-9.4-6.5L26 212z" className={neo ? 'neo-body' : 'art-body'} style={bodyColor ? { fill: bodyColor } : undefined} />
      <path d="M26 212h368" stroke="#000" strokeOpacity=".25" />
      <rect x="172" y="212" width="76" height="6" rx="3" fill="#000" fillOpacity=".22" />
      {neo && <circle cx="210" cy="227" r="2" fill="#000" fillOpacity=".25" />}
    </svg>
  )
}

export function TabletArt({ className = '' }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg className={`art art-tablet ${className}`} viewBox="0 0 420 270" fill="none" role="img" aria-label="Ilustración de iPad">
      <ellipse cx="210" cy="250" rx="150" ry="8" fill="var(--ink)" opacity=".08" />
      <rect x="70" y="22" width="280" height="214" rx="22" className="art-body" />
      <Wallpaper id={uid} x={82} y={34} w={256} h={190} r={12} />
      <circle cx="210" cy="29" r="2" fill="#000" fillOpacity=".4" />
      {/* lápiz */}
      <g transform="rotate(-18 370 150)">
        <rect x="362" y="70" width="12" height="158" rx="6" fill="var(--paper)" stroke="var(--line-2)" />
        <rect x="362" y="70" width="12" height="20" rx="6" fill="var(--surface-2)" />
        <path d="M362 228h12l-6 12z" fill="var(--ink)" />
      </g>
    </svg>
  )
}

export function AccessoryArt({ className = '' }) {
  return (
    <svg className={`art art-acc ${className}`} viewBox="0 0 420 270" fill="none" role="img" aria-label="Ilustración de accesorios">
      <ellipse cx="210" cy="250" rx="160" ry="8" fill="var(--ink)" opacity=".08" />
      {/* cargador */}
      <rect x="60" y="86" width="104" height="104" rx="20" fill="var(--paper)" stroke="var(--line-2)" strokeWidth="1.5" />
      <rect x="82" y="190" width="60" height="22" rx="4" fill="var(--surface-2)" stroke="var(--line-2)" />
      <rect x="96" y="212" width="32" height="12" rx="3" fill="var(--ink)" opacity=".7" />
      <circle cx="112" cy="124" r="5" fill="var(--sig)" />
      <path d="M112 224c0 22 40 20 60 26 40 12 86-4 102-34" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" opacity=".75" />
      {/* mouse */}
      <path d="M262 112c0-26 22-44 44-44s44 18 44 44v44c0 28-20 48-44 48s-44-20-44-48v-44z" fill="var(--paper)" stroke="var(--line-2)" strokeWidth="1.5" />
      <path d="M306 68v52" stroke="var(--line-2)" strokeWidth="1.5" />
      <rect x="298" y="80" width="16" height="22" rx="8" fill="var(--surface-2)" />
      {/* lápiz */}
      <g transform="rotate(24 210 150)">
        <rect x="190" y="40" width="12" height="150" rx="6" fill="var(--paper)" stroke="var(--line-2)" strokeWidth="1.5" />
        <rect x="190" y="40" width="12" height="18" rx="6" fill="var(--surface-2)" />
        <path d="M190 190h12l-6 14z" fill="var(--ink)" />
      </g>
    </svg>
  )
}

// Figura según categoría: sirve de ilustración para tarjetas y mosaicos
export function CategoryArt({ slug, className = '' }) {
  if (slug === 'ipad') return <TabletArt className={className} />
  if (slug === 'accesorios') return <AccessoryArt className={className} />
  if (slug === 'macbook-neo') return <LaptopArt variant="neo" className={className} />
  if (slug === 'macbook-air') return <LaptopArt variant="air" className={className} />
  return <LaptopArt variant="pro" className={className} />
}

// Ilustración vectorial de respaldo cuando un equipo aún no tiene fotos reales.
const hue = (s = '') => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)

export default function DeviceArt({ kind = 'laptop', seed = '', className = '' }) {
  const h = hue(seed)
  const id = `g${h}${kind}`
  return (
    <svg className={`art ${className}`} viewBox="0 0 400 260" role="img" aria-label="Ilustración del equipo">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`hsl(${h} 70% 62%)`} />
          <stop offset="1" stopColor={`hsl(${(h + 60) % 360} 70% 48%)`} />
        </linearGradient>
      </defs>
      {kind === 'tablet' ? (
        <>
          <rect x="120" y="22" width="160" height="216" rx="18" fill="#1c1c1e" stroke="#3a3a3c" strokeWidth="2" />
          <rect x="130" y="34" width="140" height="192" rx="8" fill={`url(#${id})`} />
        </>
      ) : kind === 'accessory' ? (
        <>
          <rect x="140" y="80" width="120" height="100" rx="18" fill="#2a2a2d" stroke="#3a3a3c" strokeWidth="2" />
          <circle cx="200" cy="130" r="22" fill={`url(#${id})`} />
        </>
      ) : (
        <>
          <rect x="82" y="36" width="236" height="150" rx="12" fill="#1c1c1e" stroke="#3a3a3c" strokeWidth="2" />
          <rect x="92" y="46" width="216" height="130" rx="5" fill={`url(#${id})`} />
          <path d="M52 192h296l-14 24a10 10 0 0 1-9 5H75a10 10 0 0 1-9-5z" fill="#2a2a2d" stroke="#3a3a3c" strokeWidth="2" />
          <rect x="172" y="194" width="56" height="5" rx="2.5" fill="#1c1c1e" />
        </>
      )}
    </svg>
  )
}

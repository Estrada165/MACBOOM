// Celular peruano: prefijo +51 con la bandera de Perú (SVG) y 9 dígitos que empiezan en 9.
export const phoneDigits = (v) => String(v || '').replace(/^\+?51/, '').replace(/\D/g, '').slice(0, 9)
export const phoneValid = (d) => d === '' || /^9\d{8}$/.test(d)
export const phoneFull = (d) => (d ? `+51${d}` : '')
export const phoneShow = (d) => d.replace(/^(\d{3})(\d{0,3})(\d{0,3}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '))

export function PeruFlag({ size = 20 }) {
  return (
    <svg width={size} height={Math.round(size * 0.72)} viewBox="0 0 30 22" role="img" aria-label="Perú" style={{ borderRadius: 4, flex: 'none', boxShadow: '0 0 0 1px rgba(0,0,0,.12)' }}>
      <rect width="30" height="22" fill="#fff" />
      <rect width="10" height="22" fill="#D91023" />
      <rect x="20" width="10" height="22" fill="#D91023" />
    </svg>
  )
}

export default function PhoneField({ value, onChange, label = 'Celular', hint, required = false, id = 'phone' }) {
  const bad = !phoneValid(value)
  return (
    <div className="fld">
      <label htmlFor={id}><span>{label}</span></label>
      <div className={`phone ${bad ? 'bad' : ''}`}>
        <span className="phone-pre"><PeruFlag /> +51</span>
        <input id={id} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="9XX XXX XXX" value={phoneShow(value)} onChange={(e) => onChange(phoneDigits(e.target.value))} required={required} maxLength={11} aria-invalid={bad || undefined} />
      </div>
      {bad ? <small className="error">Debe tener 9 dígitos y empezar con 9.</small> : hint && <small className="muted">{hint}</small>}
    </div>
  )
}

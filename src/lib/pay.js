// Agrupa los medios de pago por entidad: dos cuentas del mismo banco (soles y dólares) muestran un solo logo.
const CUR = /\s*[-·(]?\s*(soles|sol|dólares|dolares|dólar|usd|pen|s\/|\$)\s*\)?\s*$/i
export function groupPayments(list = []) {
  const map = new Map()
  for (const m of list) {
    const name = String(m.label || '').replace(CUR, '').trim() || m.label
    const key = m.logo_url || `${m.kind}:${name.toLowerCase()}`
    if (!map.has(key)) map.set(key, { key, kind: m.kind, name, logo_url: m.logo_url })
  }
  return [...map.values()]
}

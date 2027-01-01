// Agrupa los medios de pago por entidad: dos cuentas del mismo banco (soles y dólares) muestran un solo logo y un solo nombre.
// Se ignora la moneda al final del nombre ("BBVA soles" y "BBVA dólares" → "BBVA").
const CUR = /\s*[-·(]?\s*(soles|sol|dólares|dolares|dólar|usd|pen|s\/|\$)\s*\)?\s*$/i
export function groupPayments(list = []) {
  const map = new Map()
  for (const m of list) {
    const name = String(m.label || '').replace(CUR, '').trim() || m.label
    const key = `${m.kind}:${name.toLowerCase()}`
    const prev = map.get(key)
    if (!prev) map.set(key, { key, kind: m.kind, name, logo_url: m.logo_url, items: [m] })
    else { prev.items.push(m); if (!prev.logo_url && m.logo_url) prev.logo_url = m.logo_url }
  }
  return [...map.values()]
}

// Plan de pagos por cuotas (opcional) de un pedido.
// El plan es un calendario; lo pagado sale de order_payments y se aplica a las cuotas en orden.
const r2 = (n) => Math.round(Number(n) * 100) / 100

export const PRESETS = [
  { id: '30-20-50', name: '30% · 20% · 50%', parts: [30, 20, 50] },
  { id: '50-50', name: '50% · 50%', parts: [50, 50] },
  { id: '30-70', name: '30% · 70%', parts: [30, 70] },
]

export const labelFor = (i, n) => (i === 0 ? 'Separación' : i === n - 1 ? 'Pago final' : `Cuota ${i + 1}`)

export const fromPreset = (parts) => parts.map((p, i) => ({ label: labelFor(i, parts.length), percent: p, due_on: '' }))

export const sumPercent = (rows) => r2(rows.reduce((s, r) => s + (Number(r.percent) || 0), 0))

// Monto de cada cuota sobre el total; la última absorbe el redondeo si suma 100 %.
export function schedule(rows, total) {
  const n = rows.length
  const all = rows.length > 0 && rows.every((x) => x.percent != null && x.percent !== '')
  const closes = all && Math.abs(sumPercent(rows) - 100) < 0.001
  let acc = 0
  return rows.map((r, i) => {
    let amount
    if (r.percent != null && r.percent !== '') {
      amount = closes && i === n - 1 ? r2(total - acc) : r2((total * Number(r.percent)) / 100)
    } else amount = r2(r.amount)
    acc = r2(acc + amount)
    return { ...r, amount, upTo: acc }
  })
}

// Estado de cada cuota según lo pagado hasta ahora (pagos libres incluidos).
export function coverage(sched, paid) {
  let taken = false
  return sched.map((r) => {
    const prev = r2(r.upTo - r.amount)
    const done = paid >= r.upTo - 0.005
    const part = !done && paid > prev + 0.005 ? r2(paid - prev) : 0
    const remaining = done ? 0 : r2(r.upTo - Math.max(paid, prev))
    const next = !done && !taken
    if (next) taken = true
    return { ...r, state: done ? 'paid' : part ? 'partial' : 'pending', partAmount: part, remaining, next }
  })
}

export const dueText = (d) => {
  if (!d) return ''
  const x = new Date(`${d}T00:00`)
  return Number.isNaN(x.getTime()) ? '' : x.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })
}

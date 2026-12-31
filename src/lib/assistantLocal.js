// Respaldo sin IA: entiende presupuesto, pulgadas, chip y nombres mal escritos con el catálogo cargado.
const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}
const near = (words, target) => words.some((w) => w === target || (w.length > 3 && target.length > 3 && lev(w, target) <= (target.length > 5 ? 2 : 1)))

const money = (n) => `S/ ${Number(n).toLocaleString('en-US')}`

export function budgetOf(text) {
  const t = norm(text).replace(/s\//g, ' ').replace(/(\d)[.,](\d{3})\b/g, '$1$2')
  const mil = t.match(/(\d+(?:[.,]\d+)?)\s*(?:mil|k)\b/)
  if (mil) return Math.round(parseFloat(mil[1].replace(',', '.')) * 1000)
  const n = [...t.matchAll(/\b(\d{3,5})\b/g)].map((m) => Number(m[1])).filter((v) => v >= 500 && v <= 30000)
  return n.length ? n[0] : null
}

const OFF = /\b(imagen|imagenes|foto de|dibuja|genera|generame|tesis|ensayo|poema|cancion|codigo|programa en|python|javascript|receta|tarea|traduce|chiste|horoscopo|politica|presidente|futbol|clima)\b/

export function localAnswer(text, products) {
  const t = norm(text)
  const words = t.split(/[^a-z0-9]+/).filter(Boolean)
  if (OFF.test(t) && !/(mac|ipad|apple|bateria|precio|equipo)/.test(t))
    return { reply: 'Solo puedo ayudarte con equipos Apple y compras en MacBoom. ¿Qué presupuesto tienes o para qué lo usarás?', products: [], cotizar: false }

  if (/bateri|ciclo|salud/.test(t) || near(words, 'bateria'))
    return { reply: 'La salud de la batería (%) indica cuánta carga aguanta hoy frente a cuando era nueva. Un ciclo es usar el 100% de la batería, aunque sea en varias cargas parciales. Los 1000 ciclos son solo una referencia de Apple, no una promesa de duración. Con 85% o más, el uso diario suele ser normal. En cada ficha verás ambos datos medidos.', products: [], cotizar: false }
  if (/garant/.test(t)) return { reply: 'Todos los equipos tienen garantía MacBoom. El plazo y la fecha de vencimiento figuran en el certificado de tu compra, que verás en la sección Seguimiento.', products: [], cotizar: false }
  if (/(como|donde).*(compr|reserv|pag)|yape|plin|adelanto|separ/.test(t)) return { reply: 'Eliges tu equipo, envías el pedido por WhatsApp y lo separamos con un adelanto. Pagas por Yape, Plin o transferencia; no se paga en línea. Luego sigues tu compra en la sección Seguimiento.', products: [], cotizar: false }
  if (/envi|shalom|provincia|recoj|tienda/.test(t)) return { reply: 'Enviamos a todo el Perú con Shalom, o puedes recogerlo en nuestra tienda en Ica. En Seguimiento ves cada etapa, y al final te damos tu clave de recojo.', products: [], cotizar: false }

  const budget = budgetOf(text)
  const inch = (t.match(/\b(11|12|13|14|15|16)\b/) || [])[1]
  const chip = (t.match(/\bm([1-4])\b/) || [])[1]
  const wantAir = near(words, 'air'), wantPro = near(words, 'pro'), wantIpad = near(words, 'ipad'), wantNeo = near(words, 'neo')
  const wantAcc = /accesor|cargador|mouse|raton|pencil|funda|teclado/.test(t)
  const ram = (t.match(/\b(8|16|18|24|32|36)\s*(?:gb|g)?\s*(?:de\s*)?(?:ram|memoria)?/) || [])[1]

  const scored = products
    .filter((p) => p.status === 'disponible' || p.status === 'separado')
    .map((p) => {
      const title = norm(`${p.title} ${Object.values(p.specs || {}).join(' ')}`)
      let s = 0
      if (wantAir && /air/.test(title)) s += 3
      if (wantPro && /pro/.test(title)) s += 3
      if (wantIpad && /ipad/.test(p.category + title)) s += 3
      if (wantNeo && /neo/.test(title)) s += 3
      if (wantAcc && p.category === 'accesorios') s += 3
      if (inch && new RegExp(`\\b${inch}\\b`).test(title)) s += 2
      if (chip && new RegExp(`\\bm${chip}\\b`).test(title)) s += 2
      if (ram && new RegExp(`\\b${ram}\\s*gb`).test(title)) s += 1
      for (const w of words) if (w.length > 3 && title.includes(w)) s += 0.5
      if (budget) s += p.price <= budget ? 1.5 - Math.min(1, (budget - p.price) / budget) : -3
      if (p.status === 'separado') s -= 2
      return { p, s }
    })
    .filter((x) => x.s > 0.9)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.p)

  if (scored.length) {
    const lines = budget ? `Con ${money(budget)} te recomiendo estos equipos disponibles.` : 'Esto es lo que tenemos que encaja con lo que buscas.'
    return { reply: `${lines} ¿Para qué lo usarás principalmente? Así te digo cuál te conviene más.`, products: scored, cotizar: false }
  }
  if (budget || inch || chip || wantAir || wantPro || wantIpad || wantNeo || wantAcc)
    return { reply: 'Ahora mismo no tengo un equipo en catálogo que encaje exacto con eso. Podemos cotizártelo y traerlo desde Estados Unidos.', products: [], cotizar: true }
  return { reply: 'Cuéntame qué buscas: tu presupuesto, el tamaño de pantalla o para qué lo usarás, y te sugiero equipos del catálogo. También puedo explicarte cómo funciona la batería, la garantía o el envío.', products: [], cotizar: false }
}

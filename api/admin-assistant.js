// Asistente del panel: redacta textos para el administrador. Solo administradores.
// Gemini tiene límites del plan gratis: se reintenta con otro modelo y se avisa con claridad si se agota.
import { ANON, SB_URL, SERVICE, body, limited, requireAdmin } from './_admin.js'

const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'].filter(Boolean)
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models'
const TONES = { cercano: 'cercano y amable, español peruano', formal: 'formal y profesional', corto: 'muy breve y directo', detallado: 'detallado y explicativo, sin exagerar', vendedor: 'entusiasta y persuasivo, sin mentir' }

const BASE = `Eres el asistente de redacción de MacBoom, tienda de equipos Apple revisados en Ica (Perú), con garantía, envíos con Shalom o recojo en tienda. Escribes en español. NUNCA inventes datos: usa solo lo que se te entrega (precio, especificaciones, batería, estado). Si falta un dato, no lo menciones. Entrega SOLO el texto final, sin explicaciones, sin comillas y sin encabezados tipo "Aquí tienes".`

const ACTIONS = {
  descripcion: (d) => `${BASE}\nTarea: escribe la descripción de la ficha del producto (2 a 4 párrafos cortos o un párrafo y una lista breve). Sin emojis. Tono: ${TONES[d.tone] || TONES.cercano}.\nEquipo: ${d.product || ''}\nIndicaciones del dueño: ${d.extra || 'ninguna'}`,
  whatsapp: (d) => `${BASE}\nTarea: escribe una publicación para WhatsApp o redes sociales para promocionar este equipo. ${d.emojis === false ? 'Sin emojis.' : 'Usa emojis con moderación, bien ubicados.'} Incluye el precio solo si está en los datos, e invita a escribir por WhatsApp. Tono: ${TONES[d.tone] || TONES.vendedor}.\nEquipo: ${d.product || ''}\nIndicaciones del dueño: ${d.extra || 'ninguna'}`,
  responder: (d) => `${BASE}\nTarea: redacta la respuesta del dueño a este mensaje de un cliente, lista para copiar en WhatsApp. Máximo 6 líneas. ${d.emojis ? 'Puedes usar algún emoji.' : 'Sin emojis.'} Tono: ${TONES[d.tone] || TONES.cercano}. Si la consulta pide algo que no está en los datos, pide amablemente la información que falta en vez de inventar.\nMensaje del cliente: ${d.message || ''}\nEquipo relacionado (opcional): ${d.product || 'no indicado'}\nIndicaciones del dueño: ${d.extra || 'ninguna'}`,
}

async function gen(key, prompt) {
  let last
  for (const model of MODELS) {
    const r = await fetch(`${GEMINI}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt.slice(0, 6000) }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 900 } }),
      signal: AbortSignal.timeout(20000),
    })
    const data = await r.json().catch(() => ({}))
    if (r.ok) {
      const t = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim()
      if (t) return t
      last = { status: 502 }
      continue
    }
    last = { status: r.status }
    if (![404, 429, 503].includes(r.status)) break
  }
  throw last || { status: 502 }
}

async function probe(key) {
  const out = []
  for (const model of MODELS) {
    try {
      const r = await fetch(`${GEMINI}/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Responde solo con la palabra: listo' }] }], generationConfig: { maxOutputTokens: 20 } }),
        signal: AbortSignal.timeout(12000),
      })
      const d = await r.json().catch(() => ({}))
      out.push({ model, ok: r.ok, status: r.status, message: r.ok ? '' : String(d?.error?.message || '').slice(0, 180) })
    } catch (e) {
      out.push({ model, ok: false, status: 0, message: 'Sin respuesta de Gemini (tiempo agotado o sin conexión).' })
    }
  }
  return out
}

// ── Análisis del negocio ──
// El asistente recibe un resumen calculado con los datos reales (pedidos, pagos, equipos). Se lee con el
// token del propio administrador (RLS), y NO se envían nombres, DNI, teléfonos ni correos de clientes.
async function rest(token, path) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw Object.assign(new Error('datos'), { status: 502 })
  return r.json()
}
const ym = (d) => String(d || '').slice(0, 7)
const bump = (o, k, v = 1) => { o[k] = Math.round(((o[k] || 0) + v) * 100) / 100 }

async function snapshot(token) {
  const [orders, pays, prods, users] = await Promise.all([
    rest(token, 'orders?select=status,agreed_price,created_at,product_id&order=created_at.desc&limit=1000'),
    rest(token, 'order_payments?select=amount,paid_at&order=paid_at.desc&limit=2000'),
    rest(token, 'products?select=id,title,price,status,modality,created_at,categories(name)&limit=500'),
    rest(token, 'profiles?select=role,created_at&limit=2000'),
  ])
  const byId = Object.fromEntries(prods.map((p) => [p.id, p]))
  const pedidos_por_estado = {}, ventas_por_mes = {}, pedidos_por_mes = {}, cobrado_por_mes = {}, stock_por_categoria = {}, stock_por_estado = {}, top = {}
  for (const o of orders) {
    bump(pedidos_por_estado, o.status)
    bump(pedidos_por_mes, ym(o.created_at))
    if (!['cancelado'].includes(o.status)) bump(ventas_por_mes, ym(o.created_at), Number(o.agreed_price))
    const t = byId[o.product_id]?.title
    if (t && o.status !== 'cancelado') bump(top, t)
  }
  for (const p of pays) bump(cobrado_por_mes, ym(p.paid_at), Number(p.amount))
  for (const p of prods) { bump(stock_por_estado, p.status); if (p.status === 'disponible') bump(stock_por_categoria, p.categories?.name || 'Sin categoría') }
  const inStock = prods.filter((p) => p.status === 'disponible')
  return {
    hoy: new Date().toISOString().slice(0, 10),
    moneda: 'soles (S/)',
    pedidos_total: orders.length,
    pedidos_por_estado, pedidos_por_mes, ventas_acordadas_por_mes: ventas_por_mes, cobrado_por_mes,
    equipos_por_estado: stock_por_estado, equipos_disponibles_por_categoria: stock_por_categoria,
    valor_inventario_disponible: Math.round(inStock.reduce((a, p) => a + Number(p.price), 0)),
    equipos_mas_pedidos: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 8),
    equipos_disponibles: inStock.slice(0, 40).map((p) => ({ equipo: p.title, precio: Number(p.price), modalidad: p.modality, alta: ym(p.created_at) })),
    usuarios_registrados: users.length,
  }
}

const ANALISIS = (snap, q) => `Eres el analista de MacBoom, tienda de equipos Apple revisados en Ica (Perú). Respondes al dueño en español, claro y breve (máximo 6 oraciones), usando SOLO los datos de abajo. Si el dato no existe, dilo; nunca inventes cifras. Da cifras exactas y, si ayuda, una recomendación concreta.
Si una gráfica ayuda a responder (evolución por mes, comparación entre categorías o estados), incluye "chart" con type "bar" o "line", un title corto, labels (texto), values (números, mismo largo) y unit ("S/", "pedidos", "equipos"...). Máximo 12 puntos. Si no hace falta, chart = null.
DATOS (JSON):
${JSON.stringify(snap)}
PREGUNTA DEL DUEÑO: ${q}
Responde SOLO en JSON: {"answer": string, "chart": null | {"type": "bar"|"line", "title": string, "labels": string[], "values": number[], "unit": string}}`

async function genJson(key, prompt) {
  let last
  for (const model of MODELS) {
    const thinking = /gemini-3/.test(model) ? { thinkingLevel: 'minimal' } : /gemini-2\.5/.test(model) ? { thinkingBudget: 0 } : null
    for (const useThinking of thinking ? [true, false] : [false]) {
      const r = await fetch(`${GEMINI}/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 2048, responseMimeType: 'application/json', ...(useThinking ? { thinkingConfig: thinking } : {}) } }),
        signal: AbortSignal.timeout(20000),
      }).catch(() => null)
      if (!r) { last = { status: 0 }; break }
      const data = await r.json().catch(() => ({}))
      if (r.ok) {
        try {
          const t = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim()
          return JSON.parse(t)
        } catch { last = { status: 502 }; break }
      }
      last = { status: r.status }
      if (r.status === 400 && useThinking) continue
      break
    }
  }
  throw last || { status: 502 }
}

function cleanChart(c) {
  if (!c || !Array.isArray(c.labels) || !Array.isArray(c.values)) return null
  const n = Math.min(c.labels.length, c.values.length, 12)
  const values = c.values.slice(0, n).map(Number)
  if (n < 2 || values.some((v) => !Number.isFinite(v))) return null
  return { type: c.type === 'line' ? 'line' : 'bar', title: String(c.title || '').slice(0, 80), labels: c.labels.slice(0, n).map((x) => String(x).slice(0, 24)), values, unit: String(c.unit || '').slice(0, 12) }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' })
  const key = process.env.GEMINI_API_KEY
  let b = {}
  try { b = body(req) } catch {}
  try {
    // Prueba de conexión: solo administradores. Explica qué falta sin mostrar ninguna clave.
    if (b.action === 'test') {
      const env = { supabase_url: !!SB_URL, supabase_anon: !!ANON, gemini_key: !!key, service_role: !!SERVICE }
      if (!SB_URL || !ANON) return res.status(200).json({ env, stage: 'env' })
      const admin = await requireAdmin(req)
      if (!admin) return res.status(403).json({ error: 'No autorizado' })
      if (limited(`at:${admin.id}`, 6)) return res.status(429).json({ error: 'Espera un minuto para volver a probar.' })
      if (!key) return res.status(200).json({ env, stage: 'key' })
      return res.status(200).json({ env, stage: 'gemini', shape: key.length >= 20, models: await probe(key) })
    }
    if (!key) return res.status(503).json({ error: 'sin_clave' })
    const admin = await requireAdmin(req)
    if (!admin) return res.status(403).json({ error: 'No autorizado' })
    if (limited(`as:${admin.id}`, 12)) return res.status(429).json({ error: 'Vas muy rápido. Espera un minuto.' })
    if (b.action === 'analisis') {
      const q = String(b.question || '').slice(0, 400).trim()
      if (q.length < 3) return res.status(400).json({ error: 'Escribe tu pregunta' })
      const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
      const out = await genJson(key, ANALISIS(await snapshot(token), q))
      return res.status(200).json({ text: String(out.answer || '').slice(0, 1500), chart: cleanChart(out.chart) })
    }
    const make = ACTIONS[b.action]
    if (!make) return res.status(400).json({ error: 'Acción inválida' })
    const clip = (v, n) => String(v || '').slice(0, n)
    const text = await gen(key, make({ tone: b.tone, product: clip(b.product, 1500), extra: clip(b.extra, 500), message: clip(b.message, 1200), emojis: b.emojis }))
    return res.status(200).json({ text: text.slice(0, 2500) })
  } catch (e) {
    if (e?.status === 429) return res.status(429).json({ error: 'Se agotó el límite gratuito de Gemini por ahora. Intenta en un rato o mañana.' })
    return res.status(502).json({ error: 'No se pudo generar el texto. Intenta de nuevo.' })
  }
}

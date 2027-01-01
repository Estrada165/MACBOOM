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
      return res.status(200).json({ env, stage: 'gemini', shape: key.startsWith('AIza') && key.length >= 35, models: await probe(key) })
    }
    if (!key) return res.status(503).json({ error: 'sin_clave' })
    const admin = await requireAdmin(req)
    if (!admin) return res.status(403).json({ error: 'No autorizado' })
    if (limited(`as:${admin.id}`, 12)) return res.status(429).json({ error: 'Vas muy rápido. Espera un minuto.' })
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

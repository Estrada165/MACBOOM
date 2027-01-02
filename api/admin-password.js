// Contraseña temporal para un cliente. Solo administradores. Usa la service_role (solo en el servidor).
import { randomInt } from 'node:crypto'
import { SB_URL, SERVICE, body, limited, requireAdmin } from './_admin.js'

const ABC = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const temp = () => Array.from({ length: 10 }, () => ABC[randomInt(ABC.length)]).join('') + randomInt(10, 99)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' })
  if (!SERVICE) return res.status(503).json({ error: 'sin_service_role' })
  try {
    const admin = await requireAdmin(req)
    if (!admin) return res.status(403).json({ error: 'No autorizado' })
    if (limited(`pw:${admin.id}`, 10)) return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' })
    const { userId } = body(req)
    if (!/^[0-9a-f-]{36}$/i.test(String(userId || ''))) return res.status(400).json({ error: 'Usuario inválido' })
    const h = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' }
    // No se cambia la clave de otro administrador
    const pr = await fetch(`${SB_URL}/rest/v1/profiles?select=role&id=eq.${userId}`, { headers: h, signal: AbortSignal.timeout(6000) })
    const role = (await pr.json())?.[0]?.role
    if (role === 'admin' && userId !== admin.id) return res.status(403).json({ error: 'No se puede cambiar la clave de otro administrador' })
    const password = temp()
    const r = await fetch(`${SB_URL}/auth/v1/admin/users/${userId}`, { method: 'PUT', headers: h, body: JSON.stringify({ password }), signal: AbortSignal.timeout(8000) })
    if (!r.ok) return res.status(502).json({ error: 'No se pudo cambiar la contraseña' })
    return res.status(200).json({ password })
  } catch {
    return res.status(502).json({ error: 'upstream' })
  }
}

// Verifica que quien llama sea administrador. Usa el token de sesión del navegador (nunca una clave pública como prueba).
// SUPABASE_SERVICE_ROLE_KEY vive SOLO en las variables de entorno de Vercel (sin prefijo VITE_) y nunca llega al navegador.
export const SB_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
export const ANON = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
export const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY

const hits = new Map()
export function limited(id, max, ms = 60_000) {
  const now = Date.now()
  // Limpieza: el mapa no crece sin límite en instancias que viven mucho
  if (hits.size > 500) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > ms) hits.delete(k)
  const arr = (hits.get(id) || []).filter((t) => now - t < ms)
  if (arr.length >= max) return true
  arr.push(now); hits.set(id, arr)
  return false
}

export async function requireAdmin(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token || !SB_URL || !ANON) return null
  const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6000) })
  if (!u.ok) return null
  const user = await u.json()
  if (!user?.id) return null
  // El rol se lee con el propio token del usuario (RLS): solo ve su perfil
  const p = await fetch(`${SB_URL}/rest/v1/profiles?select=role&id=eq.${encodeURIComponent(user.id)}`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6000) })
  const rows = p.ok ? await p.json() : []
  return rows?.[0]?.role === 'admin' ? user : null
}

export const body = (req) => {
  try { return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body && typeof req.body === 'object' ? req.body : {} } catch { return {} }
}

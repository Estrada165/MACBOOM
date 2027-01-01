import { supabase, noDb } from './supabase'

// Equipos visibles en el catálogo (los vendidos solo se abren por su enlace)
export const isListed = (p) => p.status === 'disponible' || p.status === 'separado'

const normalize = (row) => ({
  ...row,
  category: row.categories?.slug ?? row.category,
  gift_name: row.gifts?.name ?? row.gift_name ?? null,
  gift_available: row.gifts ? row.gifts.stock > 0 : !!row.gift_available,
  images: row.images || [],
  tag_ids: row.tag_ids || [],
  specs: row.specs || {},
})

export async function getCategories() {
  if (noDb) return []
  const { data, error } = await supabase
    .from('categories')
    .select('slug,name,image_url')
    .eq('active', true)
    .order('sort')
  if (error) throw error
  return data
}

export async function getProducts() {
  if (noDb) return []
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(slug,name), gifts(name,stock)')
    .neq('status', 'oculto')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(normalize)
}

export async function getCampaigns() {
  if (noDb) return []
  const { data, error } = await supabase.from('campaigns').select('*, items:campaign_items(product_id,promo_price)').eq('active', true)
  if (error) return [] // la tabla puede no existir todavía (SQL 008)
  return data || []
}

export async function getLive() {
  if (noDb) return { active: false }
  const { data } = await supabase
    .from('live_sessions')
    .select('active,title,url,ends_at')
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!data) return { active: false }
  const expired = data.ends_at && new Date(data.ends_at) < new Date()
  return { ...data, active: data.active && !expired }
}

// El DNI se envía al servidor (RPC) y nunca viaja en la URL.
export async function getTracking(token, dni) {
  if (noDb) return null
  const { data, error } = await supabase.rpc('get_order_tracking', { p_token: token, p_dni: dni })
  if (error) throw error
  return data
}

// Con sesión iniciada y el pedido vinculado a la cuenta: no pide DNI.
export async function getMyTracking(token) {
  if (noDb) return null
  const { data, error } = await supabase.rpc('get_my_order_tracking', { p_token: token })
  if (error) throw error
  return data
}

// Vincula a la cuenta los pedidos hechos con el mismo correo y devuelve la lista.
export async function getMyOrders() {
  if (noDb) return []
  await supabase.rpc('claim_my_orders')
  const { data, error } = await supabase.rpc('my_orders')
  if (error) throw error
  return data || []
}

// Logos y nombres de los medios de pago activos (sin números de cuenta).
export async function getPaymentLogos() {
  if (noDb) return []
  // Con el SQL 012 la vista también trae titular, número, CCI y QR; sin él se piden solo logos y nombres.
  const full = await supabase.from('payment_methods_public').select('id,kind,label,logo_url,holder,account_number,cci,qr_url').order('sort')
  if (!full.error) return full.data || []
  const { data } = await supabase.from('payment_methods_public').select('id,kind,label,logo_url').order('sort')
  return data || []
}

// Traduce un error de la base de datos a una pista concreta para quien administra la tienda.
export function dbHint(e) {
  const code = e?.code || ''
  const m = (e?.message || '').toLowerCase()
  if (code === 'PGRST205' || code === '42P01' || m.includes('schema cache') || m.includes('does not exist'))
    return 'Faltan tablas en Supabase: ejecuta schema.sql y luego 002_admin.sql en el SQL Editor.'
  if (code === '42501' || m.includes('permission denied') || m.includes('row-level security'))
    return 'Faltan permisos de lectura: ejecuta 002_admin.sql en el SQL Editor.'
  if (code === 'PGRST200' || code === 'PGRST201' || m.includes('relationship'))
    return 'La estructura de las tablas no coincide: vuelve a ejecutar schema.sql.'
  if (m.includes('invalid api key') || m.includes('jwt') || e?.status === 401)
    return 'La clave pública (anon) no es válida para este proyecto: revisa VITE_SUPABASE_ANON_KEY en Vercel.'
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'No se pudo llegar a Supabase: revisa VITE_SUPABASE_URL en Vercel o tu conexión.'
  return null
}

// Etiquetas administrables. Si la tabla aún no existe (falta ejecutar 005), se ignora sin romper el catálogo.
export async function getTags() {
  if (noDb) return []
  const { data, error } = await supabase.from('tags').select('id,name,color,sort').order('sort').order('id')
  return error ? [] : data
}

import { supabase, isDemo } from './supabase'
import { demoCategories, demoProducts, demoLive, demoTracking } from './demo'

const normalize = (row) => ({
  ...row,
  category: row.categories?.slug ?? row.category,
  gift_name: row.gifts?.name ?? row.gift_name ?? null,
  gift_available: row.gifts ? row.gifts.stock > 0 : !!row.gift_available,
  images: row.images || [],
  specs: row.specs || {},
})

export async function getCategories() {
  if (isDemo) return demoCategories
  const { data, error } = await supabase
    .from('categories')
    .select('slug,name,image_url')
    .eq('active', true)
    .order('sort')
  if (error) throw error
  return data.map((c) => ({
    ...c,
    kind: c.slug === 'ipad' ? 'tablet' : c.slug === 'accesorios' ? 'accessory' : 'laptop',
  }))
}

export async function getProducts() {
  if (isDemo) return demoProducts
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(slug,name), gifts(name,stock)')
    .neq('status', 'oculto')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(normalize)
}

export async function getLive() {
  if (isDemo) return demoLive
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
  if (isDemo) {
    return token === 'demo' && dni === '12345678' ? demoTracking : null
  }
  const { data, error } = await supabase.rpc('get_order_tracking', { p_token: token, p_dni: dni })
  if (error) throw error
  return data
}

// Con sesión iniciada y el pedido vinculado a la cuenta: no pide DNI.
export async function getMyTracking(token) {
  if (isDemo) return null
  const { data, error } = await supabase.rpc('get_my_order_tracking', { p_token: token })
  if (error) throw error
  return data
}

// Vincula a la cuenta los pedidos hechos con el mismo correo y devuelve la lista.
export async function getMyOrders() {
  if (isDemo) return []
  await supabase.rpc('claim_my_orders')
  const { data, error } = await supabase.rpc('my_orders')
  if (error) throw error
  return data || []
}

// Logos y nombres de los medios de pago activos (sin números de cuenta).
export async function getPaymentLogos() {
  if (isDemo) return []
  const { data } = await supabase.from('payment_methods_public').select('id,kind,label,logo_url').order('sort')
  return data || []
}

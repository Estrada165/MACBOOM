// Envía un aviso push al cliente cuando se agrega una etapa a su pedido.
// Se conecta con un Database Webhook (tabla order_events, evento INSERT). Ver README.
//
// Secretos necesarios (supabase secrets set …):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (ej. mailto:tu@correo.com), SITE_URL, WEBHOOK_SECRET
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY ya existen dentro de las funciones.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

// Comparación en tiempo constante: no filtra el secreto por diferencias de tiempo
const same = (a: string, b: string) => {
  if (!a || !b || a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

Deno.serve(async (req) => {
  if (!same(req.headers.get('x-webhook-secret') || '', Deno.env.get('WEBHOOK_SECRET') || '')) return new Response('forbidden', { status: 403 })

  const { record } = await req.json() // fila nueva de order_events
  if (!record?.order_id) return new Response('ignored')

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: order } = await db
    .from('orders')
    .select('code, customer_id, tracking_token, products(title)')
    .eq('id', record.order_id)
    .single()
  if (!order?.customer_id) return new Response('sin cuenta vinculada') // solo cuentas con sesión reciben push

  const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', order.customer_id)
  if (!subs?.length) return new Response('sin suscripciones')

  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)
  const payload = JSON.stringify({
    title: `Pedido ${order.code}`,
    body: `${record.label}${record.note ? ` — ${record.note}` : ''}`,
    url: `${Deno.env.get('SITE_URL')}/seguimiento?t=${order.tracking_token}`,
  })

  let sent = 0
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload)
      sent++
    } catch (e) {
      // 404/410: la suscripción ya no existe (se desinstaló la app o se revocó el permiso)
      if (e?.statusCode === 404 || e?.statusCode === 410) await db.from('push_subscriptions').delete().eq('id', s.id)
    }
  }
  return new Response(`enviados ${sent}`)
})

import { supabase, noDb } from './supabase'

// Avisos push (Web Push). Requiere la clave pública VAPID (VITE_VAPID_PUBLIC_KEY) y la función
// "notify-order" desplegada en Supabase (ver README). En iPhone solo funciona con la app instalada
// en la pantalla de inicio (iOS 16.4 o superior).
const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

export const pushConfigured = () => !noDb && !!KEY
export const browserCanPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const pushSupported = () =>
  !noDb && !!KEY && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const b64 = (s) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export async function pushEnabled() {
  if (!pushSupported()) return false
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  return !!sub && Notification.permission === 'granted'
}

export async function enablePush() {
  try {
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') return { ok: false, reason: 'No diste permiso para las notificaciones.' }
    const reg = await navigator.serviceWorker.ready
    const sub =
      (await reg.pushManager.getSubscription()) ||
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(KEY) }))
    const j = sub.toJSON()
    const { data } = await supabase.auth.getSession()
    const { error } = await supabase.from('push_subscriptions').upsert(
      { user_id: data.session.user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth },
      { onConflict: 'endpoint' }
    )
    if (error) throw error
    return { ok: true }
  } catch {
    return { ok: false, reason: 'No se pudieron activar los avisos en este dispositivo.' }
  }
}

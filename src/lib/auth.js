import { useEffect, useState } from 'react'
import { supabase, noDb } from './supabase'

// Qué métodos de ingreso están activos en el proyecto de Supabase (endpoint público).
// Sirve para no mostrar un botón de Google que todavía no está habilitado.
export async function authSettings() {
  if (noDb) return null
  try {
    const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
    })
    if (!r.ok) return null
    const j = await r.json()
    return {
      google: !!j.external?.google,
      email: j.external?.email !== false,
      autoconfirm: !!j.mailer_autoconfirm,
      signup: !j.disable_signup,
    }
  } catch {
    return null
  }
}

// Mensajes claros en español para los errores de Supabase Auth.
export function authMessage(e) {
  const code = e?.code || ''
  const m = (e?.message || '').toLowerCase()
  if (code === 'invalid_credentials' || m.includes('invalid login')) return 'Correo o contraseña incorrectos.'
  if (code === 'user_already_exists' || m.includes('already registered')) return 'Ese correo ya tiene una cuenta. Prueba ingresando.'
  if (code === 'email_not_confirmed' || m.includes('not confirmed')) return 'Falta confirmar tu correo. Revisa tu bandeja y la carpeta de spam.'
  if (code === 'weak_password' || m.includes('at least')) return 'La contraseña es muy corta. Usa 6 caracteres o más.'
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || m.includes('rate limit') || e?.status === 429)
    return 'Se enviaron muchos correos seguidos. Espera unos minutos o ingresa con tu contraseña.'
  if (code === 'signup_disabled') return 'El registro está desactivado por ahora.'
  if (code === 'validation_failed' || m.includes('provider is not enabled')) return 'Ese método de ingreso todavía no está activado.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'Sin conexión. Revisa tu internet e intenta de nuevo.'
  return 'No pudimos completar la acción. Intenta de nuevo.'
}

// Usuario con sesión iniciada (o null). Se actualiza al ingresar, salir o editar el perfil.
export function useSessionUser() {
  const [user, setUser] = useState(null)
  useEffect(() => {
    if (noDb) return undefined
    let live = true
    supabase.auth.getSession().then(({ data }) => live && setUser(data.session?.user || null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => live && setUser(session?.user || null))
    return () => { live = false; sub.subscription.unsubscribe() }
  }, [])
  return user
}
export const displayName = (u) => {
  const m = u?.user_metadata || {}
  return m.username || m.full_name || m.name || (u?.email ? u.email.split('@')[0] : '')
}
export const initialOf = (u) => (displayName(u).trim()[0] || '?').toUpperCase()

import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

// Preferencias de avisos por cuenta. Se guardan en profiles.notify_prefs (SQL 015) y, por si esa
// columna aún no existe, también en este navegador.
const LS = (uid) => `mb-prefs-${uid}`

export const CUSTOMER_PREFS = [
  ['stages', 'Etapas de mi pedido', 'Importación, envío y cuando esté listo para recoger.'],
  ['installments', 'Próxima cuota', 'Un recordatorio cuando toque el siguiente pago de mi plan.'],
  ['review', 'Reseña al completar', 'Una invitación para calificar mi equipo cuando lo reciba.'],
]
export const ADMIN_PREFS = [
  ['users', 'Usuario nuevo', 'Cuando alguien crea su cuenta.'],
  ['orders', 'Pedido nuevo', 'Cuando se registra un pedido.'],
  ['balance', 'Saldo sin pagar', 'Cuando pasan varios días desde el último pago y aún hay saldo.'],
  ['missing', 'Pedido completo con datos faltantes', 'Clave de recojo, boleta, ticket, rótulo o serie sin llenar.'],
]

export function useNotifyPrefs(uid, defaults) {
  const [prefs, setPrefs] = useState(() => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(LS(uid)) || '{}') } } catch { return { ...defaults } }
  })
  useEffect(() => {
    let live = true
    supabase.from('profiles').select('notify_prefs').eq('id', uid).maybeSingle().then(({ data, error }) => {
      if (live && !error && data?.notify_prefs && Object.keys(data.notify_prefs).length) setPrefs((p) => ({ ...p, ...data.notify_prefs }))
    })
    return () => { live = false }
  }, [uid])
  const set = useCallback((k, v) => {
    setPrefs((p) => {
      const n = { ...p, [k]: v }
      try { localStorage.setItem(LS(uid), JSON.stringify(n)) } catch {}
      supabase.from('profiles').update({ notify_prefs: n }).eq('id', uid).then(() => {})
      return n
    })
  }, [uid])
  return [prefs, set]
}

// Lo que el panel del administrador enseña en su campana (este navegador)
export const adminAlertPrefs = (uid) => {
  try { return { users: true, orders: true, balance: true, missing: true, ...JSON.parse(localStorage.getItem(LS(uid)) || '{}') } } catch { return { users: true, orders: true, balance: true, missing: true } }
}

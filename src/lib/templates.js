import { BatteryCharging, Camera, Check, Cpu, Eye, Fingerprint, Heart, Keyboard, Monitor, Package, Plug, ShieldCheck, Smartphone, Sparkles, Star, Truck, Volume2, Wifi, Wrench, Zap } from 'lucide-react'

// Íconos (vectoriales) que se pueden elegir en las plantillas editables del panel
export const ICONS = { check: Check, shield: ShieldCheck, battery: BatteryCharging, cpu: Cpu, zap: Zap, eye: Eye, wrench: Wrench, sparkles: Sparkles, camera: Camera, keyboard: Keyboard, plug: Plug, wifi: Wifi, monitor: Monitor, sound: Volume2, touch: Fingerprint, star: Star, heart: Heart, box: Package, truck: Truck, phone: Smartphone }

export const KIND_LABEL = { laptop: 'Computadoras (MacBook)', tablet: 'iPad', acc: 'Accesorios' }

const d = (list) => list.map(([i, t]) => ({ i, t }))
export const DEFAULT_CHECKS = {
  laptop: d([['cpu', 'Diagnóstico de placa, batería y almacenamiento'], ['monitor', 'Pantalla sin píxeles muertos ni manchas'], ['keyboard', 'Teclado, trackpad y puertos probados uno a uno'], ['sparkles', 'Limpieza interna y revisión general']]),
  acc: d([['check', 'Funcionamiento probado uno a uno'], ['eye', 'Estado físico revisado'], ['plug', 'Compatibilidad verificada con tu equipo']]),
  tablet: d([['cpu', 'Diagnóstico de placa, batería y almacenamiento'], ['touch', 'Pantalla táctil sin píxeles muertos ni manchas'], ['camera', 'Botones, cámaras, altavoces y puerto de carga probados'], ['wifi', 'Revisión de conectividad Wi-Fi y celular']]),
}

// Plantilla guardada desde el panel (site_settings.tpl_checks); si no hay, se usa la de fábrica
export function checksFor(kind, settings) {
  try {
    const saved = settings?.tpl_checks ? JSON.parse(settings.tpl_checks) : null
    const list = saved?.[kind]
    if (Array.isArray(list) && list.length) return list.filter((x) => x?.t)
  } catch { /* JSON inválido: se usa la plantilla de fábrica */ }
  return DEFAULT_CHECKS[kind] || DEFAULT_CHECKS.laptop
}

// Condiciones y pagos editables (site_settings.tpl_cond y tpl_pay)
export const DEFAULT_INCLUDES = d([['check', 'Equipo revisado y probado uno a uno'], ['shield', 'Garantía MacBoom desde la entrega'], ['truck', 'Seguimiento etapa por etapa']])
export const DEFAULT_WARRANTY = 'Garantía MacBoom, revisado y probado'
export const DEFAULT_PAYSTEPS = [
  { t: 'Separas', d: 'Con un adelanto, tu equipo queda reservado.' },
  { t: 'Abonas', d: 'Pagas el saldo cuando puedas. Cada abono queda registrado.' },
  { t: 'Recibes', d: 'Con el pago completo se libera tu entrega y tu clave.' },
]
const parse = (v) => { try { return v ? JSON.parse(v) : null } catch { return null } }
export function condFor(settings) {
  const c = parse(settings?.tpl_cond) || {}
  return {
    warranty: typeof c.warranty === 'string' && c.warranty.trim() ? c.warranty : DEFAULT_WARRANTY,
    includes: Array.isArray(c.includes) && c.includes.length ? c.includes.filter((x) => x?.t) : DEFAULT_INCLUDES,
  }
}
export function payStepsFor(settings) {
  const l = parse(settings?.tpl_pay)
  return Array.isArray(l) && l.length ? l.filter((x) => x?.t) : DEFAULT_PAYSTEPS
}

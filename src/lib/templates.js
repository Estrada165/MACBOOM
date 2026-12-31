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

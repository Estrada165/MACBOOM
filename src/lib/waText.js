// Mensajes de WhatsApp: con emojis, negrita (*así*), espacios y una estructura fácil de leer.
import { MODALITIES } from '../config'
import { money } from './format'

const LINE = '━━━━━━━━━━━━━━'
const b = (t) => `*${String(t).trim()}*`

// Acepta la clave ("inmediata") o el texto corto ("Inmediata") y devuelve la etiqueta completa.
export const modalityLabel = (m) => {
  if (!m) return ''
  if (MODALITIES[m]) return MODALITIES[m].label
  const hit = Object.values(MODALITIES).find((x) => x.short.toLowerCase() === String(m).toLowerCase())
  return hit ? hit.label : String(m)
}

export const splitName = (title = '') => {
  const [name, ...rest] = String(title).split('|').map((x) => x.trim())
  return [name || title, rest.join(' · ')]
}

const origin = () => (typeof location !== 'undefined' ? location.origin : '')
export const productUrl = (slug) => (slug ? `${origin()}/producto/${slug}` : '')

const greet = (name, city) => {
  const who = name ? ` Soy ${b(name)}${city ? ` y escribo desde ${b(city)}` : ''}.` : ''
  return `👋 ${b('Hola MacBoom')}.${who}`
}

export function orderMessage({ name, city, items, total }) {
  const rows = items.map((i, n) => {
    const [title, spec] = splitName(i.title)
    const lab = modalityLabel(i.modality)
    return [
      `${b(`${n + 1}.`)} ${b(title)}`,
      spec && `   ▫️ ${spec}`,
      `   💰 ${money(i.price)}${lab ? `  ·  📦 ${lab}` : ''}`,
      i.code && `   🔖 Código: ${i.code}`,
      i.slug && `   🔗 ${productUrl(i.slug)}`,
    ].filter(Boolean).join('\n')
  })
  return [
    greet(name, city),
    '',
    `🛒 ${b(items.length === 1 ? 'Quiero reservar este equipo:' : `Quiero reservar estos ${items.length} equipos:`)}`,
    '',
    rows.join('\n\n'),
    '',
    LINE,
    `💳 ${b(`Total referencial: ${money(total)}`)}`,
    LINE,
    '',
    '¿Me confirman stock, forma de pago y envío? 🙏',
  ].join('\n')
}

export function productMessage(p, name) {
  const [title, spec] = splitName(p.title)
  const pre = p.modality === 'preventa'
  const lab = modalityLabel(p.modality)
  return [
    greet(name),
    '',
    `${pre ? '🕒' : '🛍️'} ${b(pre ? 'Quiero reservar este equipo:' : 'Quiero comprar este equipo:')}`,
    '',
    `💻 ${b(title)}`,
    spec && `▫️ ${spec}`,
    `💰 ${b(money(p.price))}`,
    lab && `📦 ${lab}`,
    p.code && `🔖 Código: ${p.code}`,
    p.slug && `🔗 ${productUrl(p.slug)}`,
    '',
    pre ? '¿Me confirman cómo reservarlo? 🙏' : '¿Sigue disponible? 🙏',
  ].filter((x) => x !== undefined && x !== false && x !== null).join('\n')
}

export function consultaMessage({ name, city, subject, category, model, budget, notes }) {
  return [
    greet(name, city),
    '',
    `💬 ${b(subject ? `Consulta sobre: ${subject}` : 'Quiero hacer una consulta o cotización')}`,
    '',
    category && `🗂️ Categoría: ${category}`,
    model && `💻 Busco: ${model}`,
    budget && `💰 Presupuesto: ${budget}`,
    notes && `📝 Detalle: ${notes}`,
    '',
    '¡Gracias! Quedo atento 🙏',
  ].filter((x) => x !== undefined && x !== false && x !== null).join('\n').replace(/\n{3,}/g, '\n\n')
}

export const simpleMessage = (text) => `👋 ${b('Hola MacBoom')}.\n\n${text}`
export const liveMessage = () => simpleMessage('🎥 Quiero reservar un equipo del *live*. ¿Me ayudan? 🙏')
export const channelMessage = () => simpleMessage('📣 Quiero unirme al *canal* para enterarme de las ofertas. 🙏')
export const availabilityMessage = () => simpleMessage('💻 ¿Qué equipos tienen *disponibles* ahora? 🙏')
export const shippingMessage = () => simpleMessage('🚚 Quiero coordinar el *envío* de un equipo a provincia. 🙏')
export const trackingLinkMessage = () => simpleMessage('📦 Necesito mi *enlace de seguimiento*. 🙏')

// Mensaje de la tienda al cliente (panel de administración).
export const trackingToCustomer = (first, link) =>
  [`👋 Hola ${b(first)}, gracias por comprar en ${b('MacBoom')} 💻`, '', '📦 Sigue tu compra aquí:', link, '', '🔐 Te pedirá tu DNI para mostrarte tus pagos y el estado de tu pedido.'].join('\n')

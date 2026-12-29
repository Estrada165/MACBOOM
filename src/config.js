// Número oficial de WhatsApp: confirmar con la tienda (hay dos números distintos en el sitio actual).
export const WHATSAPP = import.meta.env.VITE_WHATSAPP || '51904855184'

export const wa = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`

export const MODALITIES = {
  inmediata: {
    label: 'Entrega inmediata',
    short: 'Inmediata',
    cls: 'm-inmediata',
    desc: 'En tienda (Ica). Pruébalo y llévatelo, o te lo enviamos a todo el Perú.',
  },
  preventa: {
    label: 'Preventa',
    short: 'Preventa',
    cls: 'm-preventa',
    desc: 'Ya viene en camino. Reservas con un adelanto y te avisamos en cada etapa.',
  },
  a_pedido: {
    label: 'A pedido',
    short: 'A pedido',
    cls: 'm-pedido',
    desc: 'Precio referencial. Lo importamos con tu configuración exacta.',
  },
}

export const CONDITIONS = {
  excelente: 'Excelente',
  muy_bueno: 'Muy bueno',
  bueno: 'Bueno',
}

export const ORDER_STATUS = {
  reservado: 'Reservado',
  en_proceso: 'En proceso',
  en_tienda: 'En tienda',
  enviado: 'Enviado',
  listo_recojo: 'Listo para recoger',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

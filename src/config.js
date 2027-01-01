// Número oficial de WhatsApp: confirmar con la tienda (hay dos números distintos en el sitio actual).
export const WHATSAPP = import.meta.env.VITE_WHATSAPP || '51904855184'

// Texto bien formado (sin sustitutos sueltos que llegan como "?") y enlace que respeta emojis.
const clean = (t = '') => (typeof t.toWellFormed === 'function' ? t.toWellFormed() : t).normalize('NFC')
export const wa = (text) => `https://api.whatsapp.com/send?phone=${WHATSAPP}&text=${encodeURIComponent(clean(text))}`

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

// Tipo de entrega de cada pedido: se define al crearlo y se puede cambiar en el panel.
export const DELIVERY = {
  envio: { label: 'Envío con Shalom', short: 'Shalom' },
  contraentrega: { label: 'Contraentrega en Ica', short: 'Contraentrega' },
}
// Contraentrega: se separa con un adelanto y el saldo se paga en persona, al recibir el equipo.
export const MEET_STEPS = ['Equipo separado', 'Punto de encuentro coordinado', 'Listo para la entrega', 'Entregado y pagado']
// Estados que se usan en contraentrega (no hay envío ni agencia) y cómo se llaman.
export const ORDER_STATUS_MEET = {
  reservado: 'Separado',
  en_proceso: 'Coordinando entrega',
  listo_recojo: 'Listo para la entrega',
  entregado: 'Entregado y pagado',
  cancelado: 'Cancelado',
}
export const statusLabels = (type) => (type === 'contraentrega' ? ORDER_STATUS_MEET : ORDER_STATUS)

// Se muestran mientras no haya categorías cargadas desde la base de datos
export const FALLBACK_CATEGORIES = [
  { slug: 'macbook-pro', name: 'MacBook Pro' },
  { slug: 'macbook-air', name: 'MacBook Air' },
  { slug: 'ipad', name: 'iPad' },
  { slug: 'macbook-neo', name: 'MacBook Neo' },
  { slug: 'accesorios', name: 'Accesorios' },
]

// Pedido de ejemplo que se carga con supabase/seed_catalogo.sql
export const EXAMPLE_TOKEN = 'ejemplo-macboom'
export const EXAMPLE_DNI = '12345678'

export const CATEGORY_LABEL = {
  'macbook-pro': 'MacBook Pro',
  'macbook-air': 'MacBook Air',
  'macbook-neo': 'MacBook Neo',
  ipad: 'iPad',
  accesorios: 'Accesorios',
}

// Etapas del seguimiento (igual que la web original): importación desde USA y envío en Perú.
export const IMPORT_STEPS = ['Comprado en USA', 'Rumbo al almacén USA', 'En almacén USA', 'Embarcado a Perú', 'Llegó a Lima', 'En courier / aduana', 'Rumbo a tienda', 'En tienda']
export const SHIP_STEPS = ['Preparando envío', 'Guía creada', 'Entregado a Shalom', 'En camino', 'Listo para recoger', 'Entregado']

// Explicación corta de cada etapa (se muestra al tocarla en el seguimiento).
export const STEP_INFO = {
  'equipo separado': 'Reservamos tu equipo con tu adelanto. Nadie más puede comprarlo.',
  'punto de encuentro coordinado': 'Ya acordamos contigo el lugar, el día y la hora para la entrega.',
  'listo para la entrega': 'Tu equipo está revisado y listo. Lo llevamos al punto acordado.',
  'entregado y pagado': 'Revisaste tu equipo en persona, pagaste el saldo y te lo llevaste.',
  'comprado en usa': 'Compramos tu equipo en Estados Unidos y lo inspeccionamos antes de enviarlo.',
  'rumbo al almacén usa': 'El vendedor lo envía a nuestro almacén en Estados Unidos.',
  'en almacén usa': 'Ya llegó a nuestro almacén. Lo revisamos y lo preparamos para el viaje.',
  'embarcado a perú': 'Sale de Estados Unidos con destino a Lima.',
  'llegó a lima': 'Aterrizó en Lima. Falta pasar por aduana.',
  'en courier / aduana': 'Está en trámite de aduana. Esta etapa suele tomar unos días.',
  'rumbo a tienda': 'Ya salió de Lima hacia nuestra tienda en Ica.',
  'en tienda': 'Llegó a Ica. Lo revisamos y probamos de nuevo antes de entregártelo.',
  'preparando envío': 'Lo embalamos con protección antigolpes.',
  'guía creada': 'Se generó la guía de envío con Shalom.',
  'entregado a shalom': 'Shalom ya tiene tu paquete. Con tu orden y código lo rastreas en su web.',
  'en camino': 'Tu paquete viaja hacia la agencia Shalom de tu ciudad.',
  'listo para recoger': 'Ya puedes recogerlo en la agencia con tu DNI y tu clave de recojo.',
  entregado: 'Recogiste tu equipo. Tu garantía MacBoom ya está activa.',
}

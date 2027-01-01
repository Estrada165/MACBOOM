// Plantilla del certificado de garantía: todo el texto se edita en Ajustes. Lo que cambia por compra
// (cliente, DNI, equipo, serie, fechas) entra con {marcadores}. **texto** se muestra en negrita.
export const CERT_KEYS = ['cert_title', 'cert_intro', 'cert_h_client', 'cert_h_item', 'cert_h_terms', 'cert_warranty', 'warranty_terms', 'seller_name', 'seller_ruc']

export const CERT_DEFAULTS = {
  cert_title: 'CERTIFICADO DE GARANTÍA',
  cert_intro: 'Por medio del presente documento se deja constancia de que el siguiente equipo ha sido vendido con garantía limitada al siguiente cliente:',
  cert_h_client: 'DATOS DEL CLIENTE',
  cert_h_item: 'DETALLE DEL EQUIPO',
  cert_h_terms: 'CONDICIONES DE GARANTÍA',
  cert_warranty: 'El equipo cuenta con una **garantía de {meses}** a partir de la fecha de compra ({fecha_compra}). Válida hasta el {fecha_fin}.',
  warranty_terms: [
    'La garantía cubre únicamente fallas de funcionamiento de hardware no atribuibles al mal uso del cliente.',
    'No cubre daños por golpes, caídas, líquidos, manipulación indebida, variaciones de voltaje ni desgaste normal.',
    'La garantía se anula si el equipo fue abierto, reparado o alterado por terceros ajenos a MacBoom.',
    'Para hacerla valer presenta este certificado y tu comprobante de pago. Escríbenos por WhatsApp para coordinar la revisión.',
  ].join('\n'),
}

export const CERT_VARS = ['{cliente}', '{dni}', '{equipo}', '{serie}', '{meses}', '{fecha_compra}', '{fecha_fin}']

export const fill = (text, vars) => String(text || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m))

// Texto con **negrita** → nodos para React
export function rich(text) {
  return String(text || '').split('**').map((part, i) => (i % 2 ? { b: part, i } : { t: part, i }))
}

export const tplOf = (s = {}, key) => (s[key] && String(s[key]).trim() ? s[key] : CERT_DEFAULTS[key])

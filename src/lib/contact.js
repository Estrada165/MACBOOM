// Abre el formulario de contacto desde cualquier parte: openContact({ mode, ... })
//   mode "order"    → pide nombre y ciudad antes de enviar el pedido del carrito
//   mode "consulta" → consulta o cotización (categoría, modelo, presupuesto)
export const openContact = (detail = {}) => window.dispatchEvent(new CustomEvent('mb:contact', { detail }))

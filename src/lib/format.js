export const money = (n) =>
  'S/ ' +
  Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const dateShort = (d) =>
  d ? new Date(d).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) : ''

export const dateLong = (d) =>
  d
    ? new Date(d + (String(d).length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-PE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : ''

export const dateTime = (d) =>
  d
    ? new Date(d).toLocaleString('es-PE', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

// Precio con símbolo pequeño y céntimos en menor tamaño. Cifras tabulares para que alineen.
export default function Price({ value, size = 'md', strike = false, className = '' }) {
  const n = Number(value || 0)
  const [int, dec] = n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split('.')
  return (
    <span className={`price price-${size} ${strike ? 'is-strike' : ''} ${className}`} aria-label={`S/ ${int}.${dec}`}>
      <i aria-hidden="true">S/</i>
      <b aria-hidden="true">{int}</b>
      <sup aria-hidden="true">{dec}</sup>
    </span>
  )
}

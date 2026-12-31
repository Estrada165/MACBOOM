import { Star } from 'lucide-react'

export const Stars = ({ n, size = 16 }) => (
  <span className="stars" role="img" aria-label={`${n} de 5 estrellas`}>
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= n ? 'on' : ''} fill={i <= n ? 'currentColor' : 'none'} />)}
  </span>
)

export function StarsInput({ value, onChange, size = 30 }) {
  return (
    <div className="stars input" role="radiogroup" aria-label="Calificación">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} ${i === 1 ? 'estrella' : 'estrellas'}`} className={i <= value ? 'on' : ''} onClick={() => onChange(i)}>
          <Star size={size} fill={i <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  )
}

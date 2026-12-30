import { Link } from 'react-router-dom'
import { Check, Gift, Plus } from 'lucide-react'
import Photo from './Photo'
import Price from './ui/Price'
import { ModalityBadge, ConditionBadge } from './Badges'
import { useCart } from '../lib/cart'
import { dateShort } from '../lib/format'

export default function ProductCard({ p }) {
  const cart = useCart()
  const sold = p.status !== 'disponible'
  const inCart = cart.has(p.id)
  const specs = Object.entries(p.specs || {}).slice(0, 3)
  const priceLabel = p.modality === 'preventa' ? 'Precio de preventa' : p.modality === 'a_pedido' ? 'Precio referencial' : null

  return (
    <article className={`card ${sold ? 'is-sold' : ''}`}>
      <Link to={`/producto/${p.slug}`} className="card-media" aria-label={p.title}>
        <Photo src={p.images[0]} alt={p.title} thumb />
        <div className="card-badges">
          <ModalityBadge modality={p.modality} />
          <ConditionBadge condition={p.condition} />
        </div>
        {sold && <span className="ribbon">{p.status === 'vendido' ? 'VENDIDO' : 'SEPARADO'}</span>}
      </Link>

      <div className="card-body">
        <h3>
          <Link to={`/producto/${p.slug}`}>{p.title}</Link>
        </h3>
        <ul className="chips">
          {specs.map(([k, v]) => (
            <li key={k} title={k}>{v}</li>
          ))}
        </ul>
        <div className="price-block">
          {priceLabel && <small>{priceLabel}</small>}
          <Price value={p.price} size="md" />
          <small>
            {p.modality === 'preventa' && p.eta_date
              ? `Llegada tentativa ${dateShort(p.eta_date)} · reserva ${p.reserve_pct}%`
              : p.modality === 'inmediata'
              ? 'Disponible en tienda'
              : ''}
          </small>
          {p.gift_available && p.gift_name && (
            <span className="gift"><Gift size={15} /> {p.gift_name}</span>
          )}
        </div>
        <div className="card-actions">
          {sold ? (
            <span className="muted">No disponible por ahora</span>
          ) : (
            <>
              <Link to={`/producto/${p.slug}`} className="btn primary">Ver y comprar</Link>
              <button
                className="btn icon"
                onClick={() => cart.add({ id: p.id, title: p.title, price: p.price, modality: p.modality, category: p.category })}
                disabled={inCart}
                aria-label={inCart ? 'Ya está en tu pedido' : 'Agregar a mi pedido'}
                title={inCart ? 'Ya está en tu pedido' : 'Agregar a mi pedido'}
              >
                {inCart ? <Check size={18} /> : <Plus size={18} />}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

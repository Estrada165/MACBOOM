import { Link } from 'react-router-dom'
import { Check, Gift, Plus } from 'lucide-react'
import Photo from './Photo'
import Price from './ui/Price'
import { useCart } from '../lib/cart'
import { dateShort } from '../lib/format'
import { CATEGORY_LABEL, MODALITIES } from '../config'

// El título del equipo trae el nombre y, después de "|", sus datos clave.
export const splitTitle = (t = '') => {
  const [name, ...rest] = t.split('|').map((x) => x.trim())
  return [name, rest.join(' · ')]
}

export default function ProductCard({ p }) {
  const cart = useCart()
  const sold = p.status !== 'disponible'
  const inCart = cart.has(p.id)
  const [name, spec] = splitTitle(p.title)
  const mode = MODALITIES[p.modality]
  const note =
    p.modality === 'preventa' && p.eta_date
      ? `Llega ${dateShort(p.eta_date)} · reserva ${p.reserve_pct}%`
      : p.modality === 'a_pedido'
      ? 'Precio referencial'
      : p.modality === 'inmediata'
      ? 'En tienda, entrega inmediata'
      : ''

  return (
    <article className={`card ${sold ? 'is-sold' : ''}`}>
      <Link to={`/producto/${p.slug}`} className="card-media" aria-label={p.title}>
        <Photo src={p.images[0]} alt={p.title} thumb />
        {mode && (
          <span className={`pill-tag ${mode.cls}`}>
            <i aria-hidden="true" /> {mode.short}
          </span>
        )}
        {sold && <span className="ribbon">{p.status === 'vendido' ? 'Vendido' : 'Separado'}</span>}
      </Link>

      <div className="card-body">
        <p className="card-kicker">{CATEGORY_LABEL[p.category] || p.category}</p>
        <h3>
          <Link to={`/producto/${p.slug}`}>{name}</Link>
        </h3>
        {spec && <p className="card-spec">{spec}</p>}

        <div className="card-foot">
          <div className="card-price">
            <Price value={p.price} size="md" />
            {note && <small>{note}</small>}
          </div>
          {sold ? (
            <span className="muted card-na">No disponible</span>
          ) : (
            <button
              className={`add-btn ${inCart ? 'is-in' : ''}`}
              onClick={(e) => cart.add({ id: p.id, title: p.title, price: p.price, modality: p.modality, category: p.category }, e.currentTarget)}
              disabled={inCart}
              aria-label={inCart ? 'Ya está en tu pedido' : `Agregar ${name} a mi pedido`}
              title={inCart ? 'Ya está en tu pedido' : 'Agregar a mi pedido'}
            >
              {inCart ? <Check size={18} /> : <Plus size={18} />}
            </button>
          )}
        </div>
        {p.gift_available && p.gift_name && !sold && (
          <span className="gift"><Gift size={14} /> Incluye {p.gift_name.toLowerCase()}</span>
        )}
      </div>
    </article>
  )
}

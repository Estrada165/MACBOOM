import { Link } from 'react-router-dom'
import { Check, Gift, ShoppingBag } from 'lucide-react'
import Photo from './Photo'
import Price from './ui/Price'
import { WhatsAppIcon } from './ui/Brand'
import { useCart } from '../lib/cart'
import { useTagMap } from '../lib/hooks'
import { dateShort } from '../lib/format'
import { CATEGORY_LABEL, MODALITIES, wa } from '../config'

// El título del equipo trae el nombre y, después de "|", sus datos clave.
export const splitTitle = (t = '') => {
  const [name, ...rest] = t.split('|').map((x) => x.trim())
  return [name, rest.join(' · ')]
}

export function TagChip({ tag }) {
  return <span className={`tag c-${tag.color} on`}>{tag.name}</span>
}

export default function ProductCard({ p }) {
  const cart = useCart()
  const tagMap = useTagMap()
  const sold = p.status !== 'disponible'
  const inCart = cart.has(p.id)
  const [name, spec] = splitTitle(p.title)
  const mode = MODALITIES[p.modality]
  const tags = (p.tag_ids || []).map((id) => tagMap[id]).filter(Boolean).slice(0, 2)
  const chips = Object.values(p.specs || {}).slice(0, 3)
  const note =
    p.modality === 'preventa' && p.eta_date
      ? `Llega ${dateShort(p.eta_date)} · reserva ${p.reserve_pct}%`
      : p.modality === 'a_pedido'
      ? 'Precio referencial'
      : 'En tienda, entrega inmediata'
  const msg = `Hola MacBoom, quiero ${p.modality === 'preventa' ? 'reservar' : 'comprar'}: ${p.title}. Código ${p.code}.`

  return (
    <article className={`card ${mode?.cls || ''} ${sold ? 'is-sold' : ''}`}>
      <Link to={`/producto/${p.slug}`} className="card-media" aria-label={p.title}>
        <Photo src={p.images[0]} alt={p.title} thumb />
        <span className="card-badges">
          {mode && <span className={`pill-tag ${mode.cls}`}><i aria-hidden="true" /> {mode.short}</span>}
          {tags.map((t) => <TagChip key={t.id} tag={t} />)}
        </span>
        {sold && <span className="sash">{p.status === 'vendido' ? 'Vendido' : 'Separado'}</span>}
      </Link>

      <div className="card-body">
        <p className="card-kicker">{CATEGORY_LABEL[p.category] || p.category}</p>
        <h3><Link to={`/producto/${p.slug}`}>{name}</Link></h3>
        {spec && <p className="card-spec">{spec}</p>}
        {chips.length > 0 && <ul className="chips">{chips.map((c) => <li key={c}>{c}</li>)}</ul>}

        <div className="card-price">
          <small className="lbl">{p.modality === 'preventa' ? 'Precio de preventa' : p.modality === 'a_pedido' ? 'Precio referencial' : 'Precio'}</small>
          <Price value={p.price} size="md" />
          <small>{note}</small>
        </div>
        {p.gift_available && p.gift_name && !sold && (
          <span className="gift"><Gift size={14} /> {p.gift_name}</span>
        )}

        <div className="card-actions">
          {sold ? (
            <Link className="btn sold" to={`/producto/${p.slug}`}>{p.status === 'vendido' ? 'Vendido' : 'Separado'}</Link>
          ) : (
            <Link className="btn buy" to={`/producto/${p.slug}`}>{p.modality === 'preventa' ? 'Reservar' : 'Comprar'}</Link>
          )}
          {!sold && (
            <button
              className={`icon-btn bordered add-btn ${inCart ? 'is-in' : ''}`}
              onClick={(e) => cart.add({ id: p.id, title: p.title, price: p.price, modality: p.modality, category: p.category }, e.currentTarget)}
              disabled={inCart}
              aria-label={inCart ? 'Ya está en tu pedido' : `Agregar ${name} a mi pedido`}
              title={inCart ? 'Ya está en tu pedido' : 'Agregar a mi pedido'}
            >
              {inCart ? <Check size={18} /> : <ShoppingBag size={18} />}
            </button>
          )}
          <a className="icon-btn bordered wa-btn" href={wa(msg)} target="_blank" rel="noreferrer" aria-label="Consultar por WhatsApp" title="Consultar por WhatsApp"><WhatsAppIcon size={18} /></a>
        </div>
      </div>
    </article>
  )
}

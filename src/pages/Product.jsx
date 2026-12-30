import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BadgeCheck, Banknote, Check, ChevronRight, Clock, Cpu, FileText, Gift, MapPin, ShieldCheck, Store, Tag, Truck, ZoomIn, Zap } from 'lucide-react'
import { payIcon } from '../components/ui/PayIcon'
import { splitTitle } from '../components/ProductCard'
import Photo from '../components/Photo'
import ImageViewer from '../components/ImageViewer'
import { ModalityBadge } from '../components/Badges'
import Price from '../components/ui/Price'
import { WhatsAppIcon } from '../components/ui/Brand'
import ProductCard from '../components/ProductCard'
import { CATEGORY_LABEL, CONDITIONS, MODALITIES, wa } from '../config'
import { useCart } from '../lib/cart'
import { useCatalog, usePayments } from '../lib/hooks'
import { dateLong, money } from '../lib/format'

const CHECKS = {
  laptop: ['Diagnóstico de placa, batería y almacenamiento', 'Pantalla sin píxeles muertos ni manchas', 'Teclado, trackpad y puertos probados uno a uno', 'Limpieza interna y revisión general'],
  acc: ['Funcionamiento probado uno a uno', 'Estado físico revisado', 'Compatibilidad verificada con tu equipo'],
  tablet: ['Diagnóstico de placa, batería y almacenamiento', 'Pantalla táctil sin píxeles muertos ni manchas', 'Botones, cámaras, altavoces y puerto de carga probados', 'Revisión de conectividad Wi-Fi y celular'],
}

export default function Product() {
  const { slug } = useParams()
  const { loading, products } = useCatalog()
  const cart = useCart()
  const pays = usePayments()
  const [idx, setIdx] = useState(0)
  const [viewer, setViewer] = useState(false)

  if (loading) return <div className="wrap section"><div className="skeleton tall" /></div>
  const p = products.find((x) => x.slug === slug)
  if (!p)
    return (
      <div className="wrap section">
        <h1>No encontramos ese equipo</h1>
        <Link className="link" to="/catalogo">Volver al catálogo</Link>
      </div>
    )

  const kind = p.category === 'ipad' ? 'tablet' : p.category === 'accesorios' ? 'acc' : 'laptop'
  const sold = p.status !== 'disponible'
  const specs = Object.entries(p.specs || {})
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3)
  const msg = `Hola MacBoom, quiero ${p.modality === 'preventa' ? 'reservar' : 'comprar'}: ${p.title} (${money(p.price)}). Código ${p.code}.`
  const [name, spec] = splitTitle(p.title)
  const priceLabel = p.modality === 'preventa' ? 'Precio de preventa' : p.modality === 'a_pedido' ? 'Precio referencial' : 'Precio'

  return (
    <div className="wrap page-head section">
      <nav className="crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link> <ChevronRight size={14} /> <Link to={`/catalogo?categoria=${p.category}`}>{CATEGORY_LABEL[p.category] || p.category}</Link> <ChevronRight size={14} /> <span>{splitTitle(p.title)[0]}</span>
      </nav>

      <div className="product-top">
        <div className="gallery">
          <button className={`gallery-main ${p.images[idx] ? 'has-img' : ''}`} onClick={() => p.images[idx] && setViewer(true)} aria-label={p.images[idx] ? 'Ampliar imagen' : 'Foto próximamente'}>
            <Photo src={p.images[idx]} alt={p.title} />
            {p.images[idx] && <span className="zoom-hint"><ZoomIn size={15} /> Toca para ampliar</span>}
          </button>
          {p.images.length > 1 && (
            <div className="thumbs">
              {p.images.map((src, i) => (
                <button key={src} className={i === idx ? 'on' : ''} onClick={() => setIdx(i)} aria-label={`Foto ${i + 1}`}>
                  <Photo src={src} thumb />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="buybox">
          <ModalityBadge modality={p.modality} />
          <h1>{name}</h1>
          {spec && <p className="pdp-spec">{spec}</p>}
          {p.description && <p className="lead">{p.description}</p>}

          <div className="price-panel glass">
            <small>{priceLabel}</small>
            <Price value={p.price} size="xl" />
            <small>
              {p.issues_receipt ? 'Incluye boleta o factura' : 'Sin boleta ni factura · precio sin IGV'}
            </small>
            {p.gift_available && p.gift_name && (
              <div className="gift"><Gift size={17} /> Incluye de regalo: {p.gift_name} <em>(sujeto a disponibilidad)</em></div>
            )}
            {p.modality === 'preventa' && p.eta_date && (
              <p className="eta">
                <Clock size={17} />
                <span>Llegada referencial: <b>{dateLong(p.eta_date)}</b> (puede variar ± 1 semana) · reserva {p.reserve_pct}%</span>
              </p>
            )}
            {sold ? (
              <p className="notice">Este equipo está {p.status}. Escríbenos y te avisamos si vuelve a estar disponible.</p>
            ) : (
              <div className="row">
                <a className="btn wa big" href={wa(msg)} target="_blank" rel="noreferrer">
                  <WhatsAppIcon size={18} />
                  {p.modality === 'preventa' ? 'Reservar' : 'Comprar'}
                  <span className="hide-sm"> por WhatsApp</span>
                </a>
                <button
                  className="btn big"
                  disabled={cart.has(p.id)}
                  onClick={(e) => cart.add({ id: p.id, title: p.title, price: p.price, modality: MODALITIES[p.modality].short, category: p.category }, e.currentTarget)}
                >
                  {cart.has(p.id) ? <><Check size={18} /> En tu pedido</> : 'Agregar al pedido'}
                </button>
              </div>
            )}
            <ul className="trust small">
              <li><ShieldCheck size={15} /> Garantía incluida</li>
              <li><Truck size={15} /> Envío a todo el Perú</li>
              <li><Store size={15} /> Pruébalo en tienda (Ica)</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="two">
        <section className="box">
          <h2><Cpu size={19} /> Especificaciones</h2>
          <dl className="kv2">
            {specs.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
            {p.battery_health != null && (
              <div><dt>Batería</dt><dd>{p.battery_health}%{p.battery_cycles != null ? `, ${p.battery_cycles} ciclos` : ''}</dd></div>
            )}
          </dl>
        </section>

        <section className="box">
          <h2><FileText size={19} /> Condiciones de compra</h2>
          <dl className="kv2 with-ic">
            <div><dt><Zap size={16} /> Modalidad</dt><dd>{MODALITIES[p.modality].label}</dd></div>
            {p.condition && <div><dt><BadgeCheck size={16} /> Estado</dt><dd>{CONDITIONS[p.condition]}</dd></div>}
            <div><dt><MapPin size={16} /> Ubicación</dt><dd>{p.location}</dd></div>
            <div><dt><ShieldCheck size={16} /> Garantía</dt><dd>Garantía MacBoom, revisado y probado</dd></div>
            <div><dt><Tag size={16} /> Comprobante</dt><dd>{p.issues_receipt ? 'Boleta o factura' : 'No incluye boleta ni factura'}</dd></div>
            <div>
              <dt><Banknote size={16} /> Pago</dt>
              <dd>
                <span className="pay-chips">
                  {(pays.length ? pays : [{ id: 'y', kind: 'yape', label: 'Yape' }, { id: 'p', kind: 'plin', label: 'Plin' }, { id: 't', kind: 'transferencia', label: 'Transferencia' }, { id: 'c', kind: 'tarjeta', label: 'Tarjeta' }]).map((m) => {
                    const Icon = payIcon(m.kind)
                    return m.logo_url
                      ? <span key={m.id} className="pay-chip"><img src={m.logo_url} alt="" /> {m.label}</span>
                      : <span key={m.id} className="pay-chip"><Icon size={14} /> {m.label}</span>
                  })}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <section className="box wide">
          <h2><BadgeCheck size={19} /> Qué revisamos antes de entregarlo</h2>
          <ul className="checks grid2">
            {CHECKS[kind].map((c) => <li key={c}><span className="ck"><Check size={14} /></span> {c}</li>)}
          </ul>
          {p.modality === 'preventa' && (
            <div className="notice">
              <strong>Condiciones de entrega en preventa.</strong> La fecha es referencial y puede adelantarse o retrasarse hasta 1 semana por reprogramación de vuelos, temporada alta o tiempos de aduana. Te mantenemos informado en cada etapa.
            </div>
          )}
        </section>
      </div>

      {related.length > 0 && (
        <section className="section">
          <h2>También en esta categoría</h2>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}

      {viewer && (
        <ImageViewer src={p.images[idx]} title={p.title} onClose={() => setViewer(false)} />
      )}
    </div>
  )
}

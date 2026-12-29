import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Photo from '../components/Photo'
import ImageViewer from '../components/ImageViewer'
import { ModalityBadge } from '../components/Badges'
import ProductCard from '../components/ProductCard'
import { CONDITIONS, MODALITIES, wa } from '../config'
import { useCart } from '../lib/cart'
import { useCatalog, usePayments } from '../lib/hooks'
import { dateLong, money } from '../lib/format'

const CHECKS = {
  laptop: ['Diagnóstico de placa, batería y almacenamiento', 'Pantalla sin píxeles muertos ni manchas', 'Teclado, trackpad y puertos probados uno a uno', 'Limpieza interna y revisión general'],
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

  const kind = p.category === 'ipad' ? 'tablet' : 'laptop'
  const sold = p.status !== 'disponible'
  const specs = Object.entries(p.specs || {})
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3)
  const msg = `Hola MacBoom, quiero ${p.modality === 'preventa' ? 'reservar' : 'comprar'}: ${p.title} (${money(p.price)}). Código ${p.code}.`
  const priceLabel = p.modality === 'preventa' ? 'Precio de preventa' : p.modality === 'a_pedido' ? 'Precio referencial' : 'Precio'

  return (
    <div className="wrap section">
      <nav className="crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link> / <Link to={`/catalogo?categoria=${p.category}`}>{p.category.replace('-', ' ')}</Link> / <span>{p.title}</span>
      </nav>

      <div className="product-top">
        <div className="gallery">
          <button className="gallery-main glass" onClick={() => p.images[idx] && setViewer(true)} aria-label={p.images[idx] ? 'Ampliar imagen' : 'Foto próximamente'}>
            <Photo src={p.images[idx]} alt={p.title} />
            {p.images[idx] && <span className="zoom-hint">🔍 Toca para ampliar</span>}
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
          <h1>{p.title}</h1>
          {p.description && <p className="lead">{p.description}</p>}

          <div className="price-panel glass">
            <small>{priceLabel}</small>
            <strong className="price big">{money(p.price)}</strong>
            <small>
              {p.issues_receipt ? 'Incluye boleta o factura' : 'Sin boleta ni factura · precio sin IGV'}
            </small>
            {p.gift_available && p.gift_name && (
              <div className="gift">🎁 Incluye de regalo: {p.gift_name} <em>(sujeto a disponibilidad)</em></div>
            )}
            {p.modality === 'preventa' && p.eta_date && (
              <p className="eta">
                Llegada referencial: <b>{dateLong(p.eta_date)}</b> (puede variar ± 1 semana) · reserva {p.reserve_pct}%
              </p>
            )}
            {sold ? (
              <p className="notice">Este equipo está {p.status}. Escríbenos y te avisamos si vuelve a estar disponible.</p>
            ) : (
              <div className="row">
                <a className={`btn primary big ${p.modality}`} href={wa(msg)} target="_blank" rel="noreferrer">
                  {p.modality === 'preventa' ? 'Reservar' : 'Comprar'}
                  <span className="hide-sm"> por WhatsApp</span>
                </a>
                <button
                  className="btn big"
                  disabled={cart.has(p.id)}
                  onClick={() => cart.add({ id: p.id, title: p.title, price: p.price, modality: MODALITIES[p.modality].short })}
                >
                  {cart.has(p.id) ? '✓ En tu pedido' : 'Agregar al pedido'}
                </button>
              </div>
            )}
            <ul className="trust small">
              <li>Garantía incluida</li>
              <li>Envío a todo el Perú</li>
              <li>Pruébalo en tienda (Ica)</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="two">
        <section>
          <h2>Especificaciones</h2>
          <table className="kv">
            <tbody>
              {specs.map(([k, v]) => (
                <tr key={k}><th>{k}</th><td>{v}</td></tr>
              ))}
              {p.battery_health != null && (
                <tr><th>Batería</th><td>{p.battery_health}%{p.battery_cycles != null ? `, ${p.battery_cycles} ciclos` : ''}</td></tr>
              )}
            </tbody>
          </table>
        </section>

        <section>
          <h2>Condiciones de compra</h2>
          <table className="kv">
            <tbody>
              <tr><th>Modalidad</th><td>{MODALITIES[p.modality].label}</td></tr>
              {p.condition && <tr><th>Estado</th><td>{CONDITIONS[p.condition]}</td></tr>}
              <tr><th>Ubicación</th><td>{p.location}</td></tr>
              <tr><th>Garantía</th><td>Garantía MacBoom + revisado y probado</td></tr>
              <tr><th>Comprobante</th><td>{p.issues_receipt ? 'Boleta o factura' : 'No incluye boleta ni factura'}</td></tr>
              <tr><th>Pago</th><td>{pays.length ? pays.map((m) => m.label).join(', ') : 'Yape, Plin, transferencia, tarjeta'}</td></tr>
            </tbody>
          </table>

          <h2>Qué revisamos antes de entregarlo</h2>
          <ul className="checks">
            {CHECKS[kind].map((c) => <li key={c}>{c}</li>)}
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

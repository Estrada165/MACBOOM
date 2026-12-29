import { Link } from 'react-router-dom'
import Photo from '../components/Photo'
import ProductCard from '../components/ProductCard'
import { ModalityBadge } from '../components/Badges'
import { MODALITIES, wa } from '../config'
import { useCatalog } from '../lib/hooks'
import { money } from '../lib/format'

export default function Home() {
  const { loading, products, categories } = useCatalog()
  const featured = products.find((p) => p.status === 'disponible') || products[0]
  const available = products.filter((p) => p.status === 'disponible')
  const counts = Object.fromEntries(categories.map((c) => [c.slug, products.filter((p) => p.category === c.slug).length]))

  return (
    <>
      <section className="hero wrap">
        <div className="hero-copy">
          <p className="eyebrow">Equipos Apple revisados · Ica, Perú</p>
          <h1>Tu próximo Mac, revisado y con garantía.</h1>
          <p className="lead">
            Stock inmediato, preventas y equipos a pedido. Sigue cada etapa de tu compra, desde la importación hasta que lo recibes.
          </p>
          <div className="row">
            <Link to="/catalogo" className="btn primary big">
              Ver catálogo
            </Link>
            <a className="btn big" href={wa('Hola MacBoom, quiero asesoría para elegir un equipo.')} target="_blank" rel="noreferrer">
              Asesoría gratis
            </a>
          </div>
          <ul className="trust">
            <li>Revisado y probado</li>
            <li>Garantía incluida</li>
            <li>Boleta o factura</li>
            <li>Seguimiento en vivo</li>
          </ul>
        </div>

        {featured && (
          <Link to={`/producto/${featured.slug}`} className="hero-card glass" aria-label={`Destacado: ${featured.title}`}>
            <Photo src={featured.images[0]} alt={featured.title} thumb />
            <div>
              <ModalityBadge modality={featured.modality} />
              <h3>{featured.title}</h3>
              <strong className="price">{money(featured.price)}</strong>
            </div>
          </Link>
        )}
      </section>

      <section className="wrap section">
        <h2>Explora por categoría</h2>
        <div className="cat-grid">
          {categories.map((c) => (
            <Link key={c.slug} to={`/catalogo?categoria=${c.slug}`} className="cat glass">
              {c.image_url && <img className="cat-img" src={c.image_url} alt="" loading="lazy" />}
              <strong>{c.name}</strong>
              <small>{counts[c.slug] ? `${counts[c.slug]} equipos` : 'Próximamente'}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>Disponibles ahora</h2>
          <Link to="/catalogo" className="link">
            Ver todo →
          </Link>
        </div>
        {loading ? <div className="skeleton-grid">{[1, 2, 3].map((n) => <div key={n} className="skeleton" />)}</div> : (
          <div className="grid">
            {available.slice(0, 6).map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </section>

      <section className="wrap section">
        <h2>Tres formas de comprar</h2>
        <div className="modes">
          {Object.entries(MODALITIES).map(([k, m]) => (
            <div key={k} className="mode glass">
              <ModalityBadge modality={k} />
              <p>{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="channel glass">
          <div>
            <span className="badge m-inmediata">Canal de WhatsApp</span>
            <h2>Entérate primero de lo que llega</h2>
            <p>Publicamos cada equipo que entra, las preventas antes de abrirlas y los precios especiales de la semana. Tu número queda privado.</p>
          </div>
          <a className="btn wa big" href={wa('Hola MacBoom, quiero unirme al canal.')} target="_blank" rel="noreferrer">
            Unirme al canal
          </a>
        </div>
      </section>
    </>
  )
}

import { availabilityMessage, channelMessage } from '../lib/waText'
import { promoOf } from '../lib/promo'
import { dateLong } from '../lib/format'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, BadgeCheck, Headset, PackageCheck, Receipt, ShieldCheck, Sparkles, Store, Truck } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import HeroScene from '../components/art/HeroScene'
import { CategoryArt } from '../components/art/Devices'
import Faq from '../components/Faq'
import Reveal from '../components/ui/Reveal'
import Reviews from '../components/Reviews'
import { openContact } from '../lib/contact'
import { WhatsAppIcon } from '../components/ui/Brand'
import { FALLBACK_CATEGORIES, MODALITIES, wa } from '../config'
import { useCatalog } from '../lib/hooks'

const WORDS = [['Tu'], ['próximo'], ['Mac,'], ['revisado', true], ['y'], ['con'], ['garantía.']]
const MODE_META = {
  inmediata: { Icon: Store, tags: ['En tienda', 'Pruébalo antes'] },
  preventa: { Icon: PackageCheck, tags: ['Reserva con adelanto', 'Seguimiento por etapas'] },
  a_pedido: { Icon: Sparkles, tags: ['Precio referencial', 'Tu configuración'] },
}
const FEATURES = [
  [BadgeCheck, 'Revisado equipo por equipo', 'Probamos pantalla, teclado, puertos, batería y almacenamiento antes de publicarlo.'],
  [ShieldCheck, 'Garantía incluida', 'Cada compra tiene garantía MacBoom y su fecha de vencimiento a la vista.'],
  [Receipt, 'Boleta o factura', 'Cada ficha te dice si el equipo incluye comprobante, sin letra chica.'],
  [Truck, 'Seguimiento de verdad', 'Pagos, importación y envío con Shalom, en un enlace privado que se actualiza solo.'],
]
const STEPS = [
  ['Elige', 'Recorre el catálogo y filtra por categoría o modalidad.'],
  ['Reserva', 'Escríbenos por WhatsApp y separamos tu equipo con un adelanto.'],
  ['Sigue', 'Ves tus pagos y cada etapa del envío desde tu enlace o tu cuenta.'],
  ['Recibe', 'Recoges en tienda o en la agencia Shalom con tu clave y tu DNI.'],
]

const CAT_DESC = {
  'macbook-pro': 'Potencia para crear y programar',
  'macbook-air': 'Ligera, para el día a día',
  'macbook-neo': 'La nueva Mac, accesible',
  neo: 'La nueva Mac, accesible',
  ipad: 'Tablet para estudiar y crear',
  accesorios: 'Cargadores, estuches y más',
}

export default function Home() {
  const { loading, products, categories } = useCatalog()
  const available = products.filter((p) => p.status === 'disponible')
  const offers = available.filter((p) => promoOf(p))
  const cats = categories.length ? categories : FALLBACK_CATEGORIES
  const counts = Object.fromEntries(cats.map((c) => [c.slug, available.filter((p) => p.category === c.slug).length]))

  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-copy">
            <motion.p className="eyebrow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              Equipos Apple revisados · Ica, Perú
            </motion.p>
            <h1 aria-label="Tu próximo Mac, revisado y con garantía.">
              {WORDS.map(([w, em], i) => (
                <span key={w}>
                  <span className="w" aria-hidden="true">
                    <motion.span initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ duration: 0.7, delay: 0.15 + i * 0.07, ease: [0.2, 0.8, 0.2, 1] }}>
                      {em ? <em>{w}</em> : w}
                    </motion.span>
                  </span>{' '}
                </span>
              ))}
            </h1>
            <motion.p className="lead" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
              Stock inmediato, preventas y equipos a pedido. Sigue cada etapa de tu compra, desde la importación hasta que lo recibes.
            </motion.p>
            <motion.div className="row" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }}>
              <Link to="/catalogo" className="btn primary big">Ver catálogo <ArrowRight size={18} /></Link>
              <button type="button" className="btn big" onClick={() => openContact({ mode: 'consulta', title: 'Te asesoramos gratis', subject: 'asesoría para elegir un equipo' })}>
                <WhatsAppIcon size={18} /> Asesoría gratis
              </button>
            </motion.div>
            <motion.div className="hero-seal" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }}>
              <span className="hs-core"><BadgeCheck size={22} /></span>
              <span className="hs-txt"><strong>Garantía MacBoom</strong><small>Revisado y probado · Boleta o factura · Envío a todo el Perú</small></span>
            </motion.div>
          </div>
          <HeroScene />
        </div>
      </section>

      <section className="wrap section">
        <Reveal className="section-head">
          <div>
            <h2>Explora por categoría</h2>
            <p>Cinco familias, todas revisadas. Entra a la que buscas.</p>
          </div>
        </Reveal>
        <div className="bento">
          {cats.slice(0, 5).map((c, i) => (
            <Reveal key={c.slug} delay={i * 0.06} y={28} className={`cell c${i + 1}`}>
              <Link to={`/catalogo?categoria=${c.slug}`} className={`tile ${c.image_url ? 'photo' : ''}`}>
                {c.image_url && <img className="tile-photo" src={c.image_url} alt="" loading="lazy" />}
                <div>
                  <small>{counts[c.slug] ? `${counts[c.slug]} disponibles` : 'Próximamente'}</small>
                  <h3>{c.name}</h3>
                  {CAT_DESC[c.slug] && <p className="tile-d">{CAT_DESC[c.slug]}</p>}
                </div>
                {!c.image_url && <CategoryArt slug={c.slug} />}
                <span className="go"><ArrowRight size={18} /></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap section tight">
        <Reveal className="section-head">
          <div>
            <h2>Disponibles ahora</h2>
            <p>Lo más reciente que entró a la tienda.</p>
          </div>
          <Link to="/catalogo" className="link">Ver todo <ArrowRight size={16} /></Link>
        </Reveal>
        {loading ? (
          <div className="skeleton-grid">{[1, 2, 3].map((n) => <div key={n} className="skeleton" />)}</div>
        ) : available.length ? (
          <div className="grid">
            {available.slice(0, 6).map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        ) : (
          <div className="empty-block">
            <h3>Estamos preparando el catálogo</h3>
            <p>Escríbenos y te contamos qué equipos tenemos hoy.</p>
            <a className="btn wa" href={wa(availabilityMessage())} target="_blank" rel="noreferrer"><WhatsAppIcon size={17} /> Preguntar por WhatsApp</a>
          </div>
        )}
      </section>

      {offers.length > 0 && (
        <section className="wrap section tight offers-sec">
          <Reveal className="section-head">
            <div>
              <h2>{promoOf(offers[0]).label}: precios especiales</h2>
              <p>Equipos con descuento por tiempo limitado{promoOf(offers[0]).ends ? `, hasta el ${dateLong(promoOf(offers[0]).ends)}` : ''}.</p>
            </div>
            <Link to="/catalogo" className="link">Ver catálogo <ArrowRight size={16} /></Link>
          </Reveal>
          <div className="grid">{offers.slice(0, 3).map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      <section className="wrap section">
        <Reveal className="section-head">
          <div>
            <h2>Comprar con calma, sin sorpresas</h2>
            <p>Lo que hace distinta a MacBoom de un vendedor cualquiera.</p>
          </div>
        </Reveal>
        <Reveal className="feat-grid">
          {FEATURES.map(([Icon, t, d]) => (
            <div className="feat" key={t}>
              <div className="ic"><Icon size={21} /></div>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <section className="wrap section">
        <Reveal className="section-head">
          <div>
            <h2>Así funciona</h2>
            <p>Cuatro pasos, y siempre sabes en cuál estás.</p>
          </div>
          <Link to="/como-comprar" className="link">Ver el detalle <ArrowRight size={16} /></Link>
        </Reveal>
        <div className="process">
          {STEPS.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.1} className="p-step">
              <span className="n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <Reveal className="section-head">
          <div>
            <h2>Tres formas de comprar</h2>
            <p>Cada equipo indica su modalidad en la tarjeta.</p>
          </div>
        </Reveal>
        <div className="modes">
          {Object.entries(MODALITIES).map(([k, m], i) => {
            const { Icon, tags } = MODE_META[k]
            return (
              <Reveal key={k} delay={i * 0.08} className="cell">
                <div className="mode">
                  <Icon size={26} strokeWidth={1.6} />
                  <h3>{m.label}</h3>
                  <p>{m.desc}</p>
                  <div className="meta">{tags.map((t) => <span key={t}>{t}</span>)}</div>
                </div>
              </Reveal>
            )
          })}
        </div>
      </section>

      <section className="wrap section tight">
        <Reveal className="channel">
          <div>
            <h2>Entérate primero de lo que llega</h2>
            <p>Publicamos cada equipo que entra, las preventas antes de abrirlas y los precios especiales de la semana. Tu número queda privado.</p>
          </div>
          <a className="btn wa big" href={wa(channelMessage())} target="_blank" rel="noreferrer">
            <WhatsAppIcon size={19} /> Unirme al canal
          </a>
        </Reveal>
      </section>

      <Reviews />

      <section className="wrap section narrow">
        <Reveal className="section-head">
          <div>
            <h2>Preguntas frecuentes</h2>
            <p>Lo que más nos escriben antes de comprar.</p>
          </div>
          <Link to="/asesoria" className="link"><Headset size={16} /> Hablar con alguien</Link>
        </Reveal>
        <Reveal><Faq /></Reveal>
      </section>
    </>
  )
}

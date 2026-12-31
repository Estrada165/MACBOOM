import { promoOf } from '../lib/promo'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { BadgeCheck, Banknote, Check, ChevronRight, Clock, Cpu, FileText, Gift, MapPin, ShieldCheck, Store, Tag, Truck, Zap } from 'lucide-react'
import { payIcon } from '../components/ui/PayIcon'
import { splitTitle } from '../components/ProductCard'
import Gallery from '../components/Gallery'
import { ModalityBadge } from '../components/Badges'
import { openContact } from '../lib/contact'
import Battery from '../components/Battery'
import PayPlan from '../components/PayPlan'
import { TagChip } from '../components/ProductCard'
import { useTagMap } from '../lib/hooks'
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

const TABS = [['esp', Cpu, 'Especificaciones'], ['rev', BadgeCheck, 'Qué revisamos'], ['cond', FileText, 'Condiciones'], ['pago', Banknote, 'Pagos']]

function InfoTabs({ p, kind, specs, pays }) {
  const [tab, setTab] = useState('esp')
  const methods = pays.length ? pays : [{ id: 'y', kind: 'yape', label: 'Yape' }, { id: 'p', kind: 'plin', label: 'Plin' }, { id: 't', kind: 'transferencia', label: 'Transferencia' }, { id: 'c', kind: 'tarjeta', label: 'Tarjeta' }]
  return (
    <section className="box itabs">
      <div className="it-bar" role="tablist">
        {TABS.map(([k, Icon, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon size={16} /> <span>{label}</span></button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} className="it-body" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          {tab === 'esp' && (
            <div className="spec-grid">
              {specs.map(([k, v]) => <div key={k} className="spec-tile"><small>{k}</small><b>{v}</b></div>)}
            </div>
          )}
          {tab === 'rev' && (
            <>
              <ul className="checks grid2">
                {CHECKS[kind].map((c) => <li key={c}><span className="ck"><Check size={14} /></span> {c}</li>)}
              </ul>
              {p.modality === 'preventa' && (
                <div className="notice"><strong>Condiciones de entrega en preventa.</strong> La fecha es referencial y puede adelantarse o retrasarse hasta 1 semana por reprogramación de vuelos, temporada alta o tiempos de aduana. Te mantenemos informado en cada etapa.</div>
              )}
            </>
          )}
          {tab === 'cond' && (
            <div className="cond-grid">
              <dl className="kv2 with-ic">
                <div><dt><Zap size={16} /> Modalidad</dt><dd>{MODALITIES[p.modality].label}</dd></div>
                {p.condition && <div><dt><BadgeCheck size={16} /> Estado</dt><dd>{CONDITIONS[p.condition]}</dd></div>}
                <div><dt><MapPin size={16} /> Ubicación</dt><dd>{p.location}</dd></div>
                <div><dt><ShieldCheck size={16} /> Garantía</dt><dd>Garantía MacBoom, revisado y probado</dd></div>
                <div><dt><Tag size={16} /> Comprobante</dt><dd>{p.issues_receipt ? 'Boleta o factura' : 'No incluye boleta ni factura'}</dd></div>
              </dl>
              <div className="inc-card">
                <h3>Qué incluye tu compra</h3>
                <ul className="checks inc">
                  <li><span className="ck"><Check size={14} /></span> Equipo revisado y probado uno a uno</li>
                  {p.gift_available && p.gift_name && <li><span className="ck"><Check size={14} /></span> Regalo: {p.gift_name}</li>}
                  <li><span className="ck"><Check size={14} /></span> Garantía MacBoom desde la entrega</li>
                  <li><span className="ck"><Check size={14} /></span> Seguimiento etapa por etapa</li>
                </ul>
              </div>
            </div>
          )}
          {tab === 'pago' && (
            <div className="pago-wrap">
              <div className="pago-flow">
                {[['Separas', 'Con un adelanto, tu equipo queda reservado.'], ['Abonas', 'Pagas el saldo cuando puedas. Cada abono queda registrado.'], ['Recibes', 'Con el pago completo se libera tu entrega y tu clave.']].map(([t, d], i) => (
                  <div key={t}><span>{i + 1}</span><b>{t}</b><small>{d}</small></div>
                ))}
              </div>
              <div className="pago-methods">
                <small className="muted">Medios de pago</small>
                <span className="pay-chips">
                  {methods.map((m) => {
                    const Icon = payIcon(m.kind)
                    return m.logo_url
                      ? <span key={m.id} className="pay-chip"><img src={m.logo_url} alt="" /> {m.label}</span>
                      : <span key={m.id} className="pay-chip"><Icon size={15} /> {m.label}</span>
                  })}
                </span>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  )
}

export default function Product() {
  const { slug } = useParams()
  const { loading, products } = useCatalog()
  const cart = useCart()
  const pays = usePayments()
  const tagMap = useTagMap()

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
        <div className="pdp-left">
          <Gallery key={p.id} images={p.images} title={p.title} />
        </div>

        <div className="buybox">
          <div className={`badge-row ${(p.tag_ids || []).length ? '' : 'no-tags'}`}>
            <span className="m-desk"><ModalityBadge modality={p.modality} /></span>
            {(p.tag_ids || []).map((id) => tagMap[id]).filter(Boolean).map((t) => <TagChip key={t.id} tag={t} />)}
          </div>
          <h1>{name}</h1>
          {(spec || true) && <p className="pdp-spec">{spec}<span className="m-mob"><ModalityBadge modality={p.modality} /></span></p>}

          <div className="price-panel glass">
            <small>{priceLabel}</small>
            <div className="pp-line">
              <span className="pp-price">
                {promoOf(p) && !sold && <span className="old-line big"><Price value={promoOf(p).old} size="md" strike /><b className="promo-tag">-{promoOf(p).pct}%</b></span>}
                <Price value={p.price} size="xl" />
              </span>
              <span className="pp-note"><Check size={14} /> {p.issues_receipt ? 'Incluye boleta o factura' : 'Sin boleta ni factura · precio sin IGV'}</span>
            </div>
            {sold ? (
              <>
                <p className="notice">Este equipo está {p.status}. Podemos cotizarte uno igual y traerlo desde Estados Unidos.</p>
                <button className="btn wa big" onClick={() => openContact({ mode: 'consulta', title: 'Cotiza uno igual', subject: p.title })}><WhatsAppIcon size={18} /> Cotizar uno igual</button>
              </>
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
          </div>

          <div className="bb-extra">
            {promoOf(p) && !sold && (
              <p className="promo-note"><Tag size={16} /> <span><b>{promoOf(p).label}</b>{promoOf(p).ends ? <> · hasta el {dateLong(promoOf(p).ends)}</> : null}</span></p>
            )}
            {p.gift_available && p.gift_name && (
              <div className="gift"><span className="gi"><Gift size={18} /></span><span><b>Incluye de regalo</b> {p.gift_name}<em>Sujeto a disponibilidad</em></span></div>
            )}
            {p.modality === 'preventa' && p.eta_date && (
              <p className="eta">
                <Clock size={17} />
                <span>Llegada referencial: <b>{dateLong(p.eta_date)}</b> (puede variar ± 1 semana) · reserva {p.reserve_pct}%</span>
              </p>
            )}
            <Link className="cmp-link" to={`/comparar?a=${p.slug}`}>Comparar con otro equipo <ChevronRight size={14} /></Link>
            <ul className="trust small">
              <li><ShieldCheck size={17} /><span><b>Garantía</b> incluida</span></li>
              <li><Truck size={17} /><span><b>Envío</b> a todo el Perú</span></li>
              <li><Store size={17} /><span><b>Pruébalo</b> en Ica</span></li>
            </ul>
          </div>
        </div>
      </div>

      {p.description && (
        <section className="pdp-about-wide box">
          <h2>Sobre este equipo</h2>
          <p>{p.description}</p>
        </section>
      )}

      <Battery health={p.battery_health} cycles={p.battery_cycles} kind={kind} />

      {!sold && p.modality !== 'inmediata' && <PayPlan product={p} />}

      <InfoTabs p={p} kind={kind} specs={specs} pays={pays} />

      {related.length > 0 && (
        <section className="section">
          <h2>También en esta categoría</h2>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}

    </div>
  )
}

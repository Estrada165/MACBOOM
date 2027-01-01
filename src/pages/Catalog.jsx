import Tour from '../components/Tour'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import Select from '../components/ui/Select'
import { openContact } from '../lib/contact'
import { WhatsAppIcon } from '../components/ui/Brand'
import { MODALITIES, wa } from '../config'
import { useCatalog } from '../lib/hooks'
import { dbHint } from '../lib/data'

export default function Catalog() {
  const { loading, error, products, categories } = useCatalog()
  const [params, setParams] = useSearchParams()
  const cat = params.get('categoria')
  const mod = params.get('modalidad')
  const sort = params.get('orden') || 'relevancia'

  const set = (k, v) => {
    const next = new URLSearchParams(params)
    v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }

  const inCat = useMemo(() => products.filter((p) => !cat || p.category === cat), [products, cat])
  const list = useMemo(() => {
    const l = inCat.filter((p) => !mod || p.modality === mod)
    if (sort === 'precio-asc') return [...l].sort((a, b) => a.price - b.price)
    if (sort === 'precio-desc') return [...l].sort((a, b) => b.price - a.price)
    return l
  }, [inCat, mod, sort])

  const STEP = 12
  const [vis, setVis] = useState(STEP)
  useEffect(() => setVis(STEP), [cat, mod, sort])
  const shown = list.slice(0, vis)
  const current = categories.find((c) => c.slug === cat)
  const countBy = (m) => inCat.filter((p) => p.modality === m).length

  return (
    <div className="wrap page-head section">
      <nav className="crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link> <ChevronRight size={14} /> <span>{current?.name || 'Catálogo'}</span>
      </nav>
      <h1>{current?.name || 'Catálogo'}</h1>
      <Tour id="catalogo" steps={[
        { sel: '.filters .pills', title: 'Elige cómo comprar', text: 'Inmediata: lo tienes ya. Preventa: reservas y llega en una fecha. A pedido: lo traemos para ti.' },
        { sel: '.card.pc:not(.is-sold) .pc-price', title: 'Precio claro', text: 'Cada equipo muestra su precio y cuándo lo recibes. Toca la tarjeta para ver batería, specs y regalo.' },
        { sel: '.card.pc:not(.is-sold) .add-btn', title: 'Arma tu pedido', text: 'Agrega varios equipos y envíalos juntos por WhatsApp. No pagas en línea.' },
        { sel: '.ai-fab', title: 'Pregunta a MacAI', text: 'Dile tu presupuesto o uso y te sugiere equipos. También te muestra tus pedidos.' },
      ]} />

      {categories.length > 1 && (
        <div className="cat-tabs" role="group" aria-label="Filtrar por categoría">
          <button className={`ctab ${!cat ? 'on' : ''}`} onClick={() => { const n = new URLSearchParams(params); n.delete('categoria'); setParams(n, { replace: true }) }}>Todas <b>{products.length}</b></button>
          {categories.map((c) => {
            const n = products.filter((p) => p.category === c.slug).length
            if (!n && cat !== c.slug) return null
            return <button key={c.slug} className={`ctab ${cat === c.slug ? 'on' : ''}`} onClick={() => set('categoria', c.slug)}>{c.name} <b>{n}</b></button>
          })}
        </div>
      )}
      <div className="filters">
        <div className="pills" role="group" aria-label="Filtrar por modalidad">
          <button className={`pill ${!mod ? 'on' : ''}`} onClick={() => set('modalidad', '')}>
            Todos <b>{inCat.length}</b>
          </button>
          {Object.entries(MODALITIES).map(([k, m]) => {
            const n = countBy(k)
            if (!n) return null // no se muestran filtros vacíos
            return (
              <button key={k} className={`pill ${m.cls} ${mod === k ? 'on' : ''}`} onClick={() => set('modalidad', k)}>
                {m.short} <b>{n}</b>
              </button>
            )
          })}
        </div>
        <div className="sort">
          <Select aria-label="Ordenar por" value={sort} onChange={(e) => set('orden', e.target.value === 'relevancia' ? '' : e.target.value)}>
            <option value="relevancia">Relevancia</option>
            <option value="precio-asc">Precio: menor a mayor</option>
            <option value="precio-desc">Precio: mayor a menor</option>
          </Select>
        </div>
      </div>

      {error && (
        <div className="notice">
          <p style={{ margin: 0 }}>No pudimos cargar el catálogo. Intenta de nuevo en un momento.</p>
          <small className="muted" style={{ display: 'block', marginTop: '.4rem' }}>
            {dbHint(error) || 'Detalle técnico:'} {[error.code, error.message].filter(Boolean).join(' · ')}
          </small>
        </div>
      )}
      {loading ? (
        <div className="skeleton-grid">{[1, 2, 3].map((n) => <div key={n} className="skeleton" />)}</div>
      ) : list.length ? (
        <motion.div className="grid" key={`${cat}-${mod}-${sort}`} initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.05 } } }}>
          {shown.map((p) => (
            <motion.div key={p.id} variants={{ h: { opacity: 0, y: 18 }, s: { opacity: 1, y: 0 } }} transition={{ duration: 0.4 }} className="cell">
              <ProductCard p={p} />
            </motion.div>
          ))}
        </motion.div>
      ) : null}
      {!loading && list.length > STEP && (
        <div className="more-bar">
          <small>Mostrando {shown.length} de {list.length} equipos</small>
          <div>
            {vis < list.length && <button type="button" className="btn" onClick={() => setVis((v) => v + STEP)}>Ver más <ChevronDown size={16} /></button>}
            {vis > STEP && <button type="button" className="btn ghost" onClick={() => { setVis(STEP); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Ver menos <ChevronUp size={16} /></button>}
          </div>
        </div>
      )}
      {!loading && !list.length && (
        <div className="empty-block">
          <h3>No hay equipos con ese filtro</h3>
          <p>Si no lo tenemos en stock, lo cotizamos y lo traemos desde Estados Unidos.</p>
          <button className="btn wa" onClick={() => openContact({ mode: 'consulta', title: 'Cotiza un equipo', subject: 'un equipo que no veo en el catálogo' })}><WhatsAppIcon size={17} /> Cotizar este equipo</button>
        </div>
      )}
    </div>
  )
}

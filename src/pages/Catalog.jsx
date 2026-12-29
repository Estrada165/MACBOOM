import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { MODALITIES, wa } from '../config'
import { useCatalog } from '../lib/hooks'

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

  const current = categories.find((c) => c.slug === cat)
  const countBy = (m) => inCat.filter((p) => p.modality === m).length

  return (
    <div className="wrap section">
      <nav className="crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link> / <span>{current?.name || 'Catálogo'}</span>
      </nav>
      <h1>{current?.name || 'Catálogo'}</h1>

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
        <label className="sort">
          <span className="sr">Ordenar</span>
          <select value={sort} onChange={(e) => set('orden', e.target.value === 'relevancia' ? '' : e.target.value)}>
            <option value="relevancia">Relevancia</option>
            <option value="precio-asc">Precio: menor a mayor</option>
            <option value="precio-desc">Precio: mayor a menor</option>
          </select>
        </label>
      </div>

      {error && <p className="notice">No pudimos cargar el catálogo. Intenta de nuevo en un momento.</p>}
      {loading ? (
        <div className="skeleton-grid">{[1, 2, 3].map((n) => <div key={n} className="skeleton" />)}</div>
      ) : list.length ? (
        <div className="grid">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <p className="muted">
          No hay equipos con ese filtro.{' '}
          <a className="link" href={wa('Hola MacBoom, busco un equipo que no veo en el catálogo.')} target="_blank" rel="noreferrer">
            Escríbenos y lo buscamos.
          </a>
        </p>
      )}
    </div>
  )
}

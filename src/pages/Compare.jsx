import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, BatteryCharging, Gift, Home, Plus, Sparkles, X } from 'lucide-react'
import Select from '../components/ui/Select'
import Photo from '../components/Photo'
import Price from '../components/ui/Price'
import { ModalityBadge } from '../components/Badges'
import { splitTitle } from '../components/ProductCard'
import { useCatalog } from '../lib/hooks'
import { promoOf } from '../lib/promo'
import { dateLong, money } from '../lib/format'
import { CONDITIONS, MODALITIES } from '../config'

const KEYS = ['a', 'b', 'c']
const USES = [['Diseño y video', 'diseño gráfico y edición de video'], ['Programar', 'programar y correr varias apps a la vez'], ['Estudiar y oficina', 'estudiar, documentos y videollamadas'], ['Cuidar mi presupuesto', 'gastar lo menos posible sin arrepentirme']]

const arrival = (p) => (p.modality === 'preventa' ? (p.eta_date ? `Llega ${dateLong(p.eta_date)} (reserva ${p.reserve_pct}%)` : 'Preventa') : p.modality === 'a_pedido' ? 'Lo traemos por pedido' : 'Entrega inmediata')

export default function Compare() {
  const { products, loading } = useCatalog()
  const [q, setQ] = useSearchParams()
  const avail = useMemo(() => products.filter((p) => p.status === 'disponible'), [products])
  const picked = KEYS.map((k) => avail.find((p) => p.slug === q.get(k)) || null)
  const chosen = picked.filter(Boolean)
  const slots = Math.max(2, Math.min(3, picked.reduce((n, p, i) => (p ? i + 1 : n), 0) + (picked.filter(Boolean).length >= 2 ? 1 : 0)))

  const set = (i, slug) => {
    const n = new URLSearchParams(q)
    slug ? n.set(KEYS[i], slug) : n.delete(KEYS[i])
    // sin huecos: se reordenan
    const list = KEYS.map((k) => n.get(k)).filter(Boolean)
    KEYS.forEach((k, j) => (list[j] ? n.set(k, list[j]) : n.delete(k)))
    setQ(n, { replace: true })
  }

  const best = useMemo(() => {
    if (chosen.length < 2) return {}
    const minPrice = Math.min(...chosen.map((p) => p.price))
    const bh = chosen.map((p) => p.battery_health).filter((v) => v != null)
    const cy = chosen.map((p) => p.battery_cycles).filter((v) => v != null)
    return { price: minPrice, health: bh.length > 1 ? Math.max(...bh) : null, cycles: cy.length > 1 ? Math.min(...cy) : null }
  }, [chosen])

  const specKeys = useMemo(() => {
    const seen = []
    chosen.forEach((p) => Object.keys(p.specs || {}).forEach((k) => !seen.includes(k) && seen.push(k)))
    return seen
  }, [chosen])

  const brief = (p) => {
    const [name, spec] = splitTitle(p.title)
    const bits = [`${name}${spec ? ` ${spec}` : ''}`, money(p.price)]
    if (p.battery_health != null) bits.push(`batería ${p.battery_health}%${p.battery_cycles != null ? `, ${p.battery_cycles} ciclos` : ''}`)
    return bits.join(', ')
  }
  const ask = (use) => {
    const base = `Comparo ${chosen.map((p, i) => `(${i + 1}) ${brief(p)}`).join(' vs ')}.`
    const text = `${base} ¿Cuál me conviene para ${use}?`
    window.dispatchEvent(new CustomEvent('mb:assistant', { detail: { ask: text.slice(0, 390) } }))
  }

  const cols = { gridTemplateColumns: `repeat(${chosen.length || 2}, minmax(0, 1fr))` }
  const Row = ({ label, children, hint }) => (
    <div className="cmp-row">
      <h3>{label}{hint && <small>{hint}</small>}</h3>
      <div className="cmp-vals" style={cols}>{children}</div>
    </div>
  )
  const Val = ({ top, children }) => <div className={`cmp-val ${top ? 'top' : ''}`}>{children}{top && <em>Mejor</em>}</div>

  return (
    <div className="wrap page-head section cmp-page">
      <nav className="crumbs info-back" aria-label="Ruta"><Link to="/"><Home size={14} /> Inicio</Link> <span aria-hidden="true">/</span> <span>Comparador</span></nav>
      <p className="eyebrow">Comparador</p>
      <h1>Compara equipos</h1>
      <p className="lead">Elige 2 o 3 equipos y míralos lado a lado, con los datos reales de cada uno. Después pregúntale a MacAI cuál te conviene.</p>

      <div className="cmp-slots" style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
        {Array.from({ length: slots }).map((_, i) => {
          const p = picked[i]
          return (
            <div key={i} className={`cmp-slot ${p ? 'on' : ''}`}>
              <small>Equipo {i + 1}</small>
              <Select aria-label={`Elegir equipo ${i + 1}`} value={p?.slug || ''} onChange={(e) => set(i, e.target.value)} placeholder="Elegir equipo…">
                <option value="">Elegir equipo…</option>
                {avail.map((x) => <option key={x.id} value={x.slug} disabled={chosen.some((c) => c.slug === x.slug && c.slug !== p?.slug)}>{splitTitle(x.title).join(' · ')} — {money(x.price)}</option>)}
              </Select>
              {p && <button className="cmp-x" onClick={() => set(i, '')} aria-label={`Quitar ${splitTitle(p.title)[0]}`}><X size={15} /></button>}
            </div>
          )
        })}
      </div>

      {loading && <div className="skeleton tall" />}

      {chosen.length < 2 && !loading && (
        <div className="cmp-empty">
          <span><Plus size={22} /></span>
          <h3>Elige al menos dos equipos</h3>
          <p>Verás el precio, la batería, los ciclos y las especificaciones de cada uno, sin tablas difíciles de leer.</p>
          {avail.length >= 2 && <button className="btn" onClick={() => { const n = new URLSearchParams(); n.set('a', avail[0].slug); n.set('b', avail[1].slug); setQ(n) }}>Ver un ejemplo</button>}
        </div>
      )}

      {chosen.length >= 2 && (
        <>
          <div className="cmp-heads" style={cols}>
            {chosen.map((p) => {
              const [name, spec] = splitTitle(p.title)
              return (
                <Link key={p.id} to={`/producto/${p.slug}`} className="cmp-head">
                  <span className="cmp-ph"><Photo src={p.images?.[0]} alt={p.title} thumb /></span>
                  <ModalityBadge modality={p.modality} />
                  <b>{name}</b>
                  <small>{spec}</small>
                </Link>
              )
            })}
          </div>

          <Row label="Precio">
            {chosen.map((p) => (
              <Val key={p.id} top={p.price === best.price}>
                {promoOf(p) && <span className="old-line"><Price value={promoOf(p).old} size="sm" strike /> <b className="promo-tag">-{promoOf(p).pct}%</b></span>}
                <Price value={p.price} size="md" />
              </Val>
            ))}
          </Row>
          <Row label="Modalidad y llegada">
            {chosen.map((p) => <Val key={p.id}><b>{arrival(p)}</b></Val>)}
          </Row>
          {chosen.some((p) => p.condition) && (
            <Row label="Estado">{chosen.map((p) => <Val key={p.id}>{p.condition ? CONDITIONS[p.condition] : '—'}</Val>)}</Row>
          )}
          {chosen.some((p) => p.battery_health != null || p.battery_cycles != null) && (
            <Row label="Batería" hint="Salud actual y ciclos de carga usados">
              {chosen.map((p) => (
                <Val key={p.id} top={best.health != null && p.battery_health === best.health}>
                  {p.battery_health != null ? <><span className="cmp-big"><BatteryCharging size={18} /> {p.battery_health}%</span><small>{p.battery_cycles != null ? `${p.battery_cycles} ciclos${best.cycles != null && p.battery_cycles === best.cycles ? ' (los menos usados)' : ''}` : 'Ciclos no indicados'}</small></> : '—'}
                </Val>
              ))}
            </Row>
          )}
          <Row label="Regalo">
            {chosen.map((p) => <Val key={p.id}>{p.gift_available && p.gift_name ? <><Gift size={15} /> {p.gift_name}</> : 'Sin regalo'}</Val>)}
          </Row>
          {specKeys.map((k) => (
            <Row key={k} label={k}>
              {chosen.map((p) => <Val key={p.id}>{p.specs?.[k] || '—'}</Val>)}
            </Row>
          ))}

          <section className="cmp-ask">
            <div>
              <h2><Sparkles size={20} /> ¿Cuál me conviene?</h2>
              <p>Dime para qué lo vas a usar y MacAI te responde con estos mismos datos.</p>
            </div>
            <div className="cmp-chips">
              {USES.map(([l, u]) => <button key={l} className="btn" onClick={() => ask(u)}>{l}</button>)}
            </div>
          </section>
          <p className="muted cmp-note">Datos tomados de la ficha de cada equipo. Si algo no aparece, es porque aún no se registró. <Link className="link" to="/catalogo">Ver catálogo <ArrowRight size={14} /></Link></p>
        </>
      )}
    </div>
  )
}

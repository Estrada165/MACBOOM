import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, BatteryCharging, Code2, Gift, GraduationCap, Home, Palette, Plus, Sparkles, Wallet, X } from 'lucide-react'
import ProductPicker from '../components/ProductPicker'
import Photo from '../components/Photo'
import Price from '../components/ui/Price'
import { splitTitle } from '../components/ProductCard'
import { useCatalog } from '../lib/hooks'
import { promoOf } from '../lib/promo'
import { dateLong, money } from '../lib/format'
import { CONDITIONS, MODALITIES } from '../config'

const KEYS = ['a', 'b', 'c']
const USES = [[Palette, 'Diseño y video', 'Edición y creación', 'diseño gráfico y edición de video'], [Code2, 'Programar', 'Varias apps a la vez', 'programar y correr varias apps a la vez'], [GraduationCap, 'Estudiar y oficina', 'Documentos y clases', 'estudiar, documentos y videollamadas'], [Wallet, 'Cuidar mi presupuesto', 'Gastar lo justo', 'gastar lo menos posible sin arrepentirme']]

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

  const n = chosen.length || 2
  const cols = { '--n': n }
  const Row = ({ label, children, hint }) => (
    <div className="cmp-row">
      <h3>{label}{hint && <small>{hint}</small>}</h3>
      <div className="cmp-vals">{children}</div>
    </div>
  )
  const Val = ({ top, children }) => <div className={`cmp-val ${top ? 'top' : ''}`}>{children}{top && <em>Mejor</em>}</div>
  const Sec = ({ title, children }) => (
    <section className="cmp-sec">
      <h2>{title}</h2>
      <div className="cmp-mini" aria-hidden="true">{chosen.map((p, i) => <span key={p.id}><i>{i + 1}</i>{splitTitle(p.title)[0]}</span>)}</div>
      {children}
    </section>
  )

  return (
    <div className="wrap page-head section cmp-page">
      <nav className="crumbs info-back" aria-label="Ruta"><Link to="/"><Home size={14} /> Inicio</Link> <span aria-hidden="true">/</span> <span>Comparador</span></nav>
      <p className="eyebrow">Comparador</p>
      <h1>Compara equipos</h1>
      <p className="lead">Elige 2 o 3 equipos y míralos lado a lado, con los datos reales de cada uno. Después pregúntale a MacAI cuál te conviene.</p>

      <div className="cmp-slots" style={{ '--n': slots }}>
        {Array.from({ length: slots }).map((_, i) => {
          const p = picked[i]
          return (
            <div key={i} className={`cmp-slot ${p ? 'on' : ''}`}>
              <small>Equipo {i + 1}</small>
              <ProductPicker label={`Elegir equipo ${i + 1}`} products={avail} value={p?.slug || ''} taken={chosen.map((c) => c.slug)} onPick={(slug) => set(i, slug)} />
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
          <div className="cmp-table" style={cols}>
          <div className="cmp-heads">
            {chosen.map((p) => {
              const [name, spec] = splitTitle(p.title)
              return (
                <Link key={p.id} to={`/producto/${p.slug}`} className="cmp-head">
                  <span className="cmp-ph"><Photo src={p.images?.[0]} alt={p.title} thumb /></span>
                  <b>{name}</b>
                  <small>{spec}</small>
                </Link>
              )
            })}
          </div>

          <Sec title="Resumen">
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
          </Sec>
          {specKeys.length > 0 && <Sec title="Especificaciones">
          {specKeys.map((k) => (
            <Row key={k} label={k}>
              {chosen.map((p) => <Val key={p.id}>{p.specs?.[k] || '—'}</Val>)}
            </Row>
          ))}
          </Sec>}
          </div>

          <section className="cmp-ask">
            <div className="cmp-ask-h">
              <span><Sparkles size={20} /></span>
              <div>
                <h2>¿Cuál me conviene?</h2>
                <p>Elige para qué lo usarás y MacAI te responde con estos mismos datos.</p>
              </div>
            </div>
            <div className="cmp-chips">
              {USES.map(([Icon, l, sub, u]) => <button key={l} type="button" onClick={() => ask(u)}><Icon size={19} /><b>{l}</b><small>{sub}</small></button>)}
            </div>
          </section>
          <p className="muted cmp-note">Datos tomados de la ficha de cada equipo. Si algo no aparece, es porque aún no se registró. <Link className="link" to="/catalogo">Ver catálogo <ArrowRight size={14} /></Link></p>
        </>
      )}
    </div>
  )
}

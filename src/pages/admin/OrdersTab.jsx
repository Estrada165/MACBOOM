import { onlyLetters } from '../../lib/input'
import { trackingToCustomer } from '../../lib/waText'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Select from '../../components/ui/Select'
import { supabase } from '../../lib/supabase'
import { ORDER_STATUS, DELIVERY, MEET_STEPS, statusLabels, wa } from '../../config'
import { money, dateTime } from '../../lib/format'
import { uploadOrderFile, thumbOf } from '../../lib/images'
import { Search, Check } from 'lucide-react'
import { PRESETS, fromPreset, labelFor, schedule, coverage, sumPercent, dueText } from '../../lib/plan'
import { IMPORT_STEPS, SHIP_STEPS } from '../../config'
import { Field, Modal, StatusPill, friendly, num, ok, slugify, txt } from './ui'
import { safeUrl } from '../../lib/url'

const SELECT =
  'id,code,customer_name,customer_dni,customer_phone,customer_email,status,list_price,agreed_price,pickup_key,' +
  'shalom_order,shalom_serial,shalom_code,shalom_destination,shalom_label_url,shalom_ticket_url,receipt_url,product_serial,receipt_ref,purchase_date,warranty_until,notes,gift_delivered,tracking_token,created_at,delivery_type,meet_point,meet_at,meet_note,' +
  'products(id,title,category_id,images,kind,gifts(name)),' +
  'order_payments(id,amount,paid_at,reference,method_id,payment_methods(label)),' +
  'order_events(id,stage,label,note,attachment,created_at,done,eta),' +
  'price_history(id,old_price,new_price,reason,changed_at)'

const stripSel = (sel, msg) => {
  let x = sel
  if (/delivery_type|meet_/.test(msg)) x = x.replace('delivery_type,meet_point,meet_at,meet_note,', '')
  if (/kind/.test(msg)) x = x.replace('images,kind,', 'images,')
  return x
}
const stagesFor = (type) => [...IMPORT_STEPS, ...(type === 'contraentrega' ? MEET_STEPS : SHIP_STEPS), 'Otra etapa…']
const isMeetOrder = (o) => o?.delivery_type === 'contraentrega'
const meetWhen = (iso) => (iso ? new Date(iso).toLocaleString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '')
const toLocalInput = (iso) => { if (!iso) return ''; const d = new Date(iso); const z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}` }
const paidOf = (o) => (o.order_payments || []).reduce((s, p) => s + Number(p.amount), 0)
const phoneWa = (p) => {
  const d = String(p || '').replace(/\D/g, '')
  return d.length === 9 ? `51${d}` : d
}

export default function OrdersTab({ flash, methods, categories = [] }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [onlyOpen, setOnlyOpen] = useState(true)
  const [cat, setCat] = useState('all')
  const [kind, setKind] = useState('all')
  const [dlv, setDlv] = useState('all')
  const [sp, setSp] = useSearchParams()
  const [openId, setOpenId] = useState(null)
  useEffect(() => { const o = sp.get('o'); if (o) setOpenId(o) }, [sp])
  const closeOrder = () => { setOpenId(null); if (sp.get('o')) setSp({ tab: 'pedidos' }, { replace: true }) }
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    try {
      let sel = SELECT
      let r = await supabase.from('orders').select(sel).order('created_at', { ascending: false }).limit(400)
      for (let i = 0; i < 2 && r.error; i++) {
        const next = stripSel(sel, r.error.message || '')
        if (next === sel) break
        sel = next
        r = await supabase.from('orders').select(sel).order('created_at', { ascending: false }).limit(400)
      }
      const data = ok(r)
      setOrders(data || [])
    } catch (e) {
      flash(friendly(e))
    }
    setLoading(false)
  }, [flash])
  useEffect(() => { load() }, [load])

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (onlyOpen && ['entregado', 'cancelado'].includes(o.status)) return false
      if (cat !== 'all' && String(o.products?.category_id) !== cat) return false
      if (kind !== 'all' && o.products?.kind !== kind) return false
      if (dlv !== 'all' && (o.delivery_type || 'envio') !== dlv) return false
      if (!t) return true
      return [o.code, o.customer_name, o.customer_dni, o.customer_phone, o.products?.title].some((v) => String(v || '').toLowerCase().includes(t))
    })
  }, [orders, q, onlyOpen, cat, kind, dlv])
  const kinds = useMemo(() => [...new Set(orders.filter((o) => String(o.products?.category_id) === cat).map((o) => o.products?.kind).filter(Boolean))], [orders, cat])
  const base = useMemo(() => orders.filter((o) => !onlyOpen || !['entregado', 'cancelado'].includes(o.status)), [orders, onlyOpen])

  const open = orders.find((o) => o.id === openId)
  const hasMeet = orders.some(isMeetOrder)

  return (
    <>
      <div className="tools tools-ord">
        <input type="search" placeholder="Buscar código, cliente, DNI o equipo" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className={`chk ord-open ${onlyOpen ? 'on' : ''}`}><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Solo abiertos</label>
        <button className="btn primary" onClick={() => setCreating(true)}>+ Nuevo pedido</button>
      </div>
      {hasMeet && (
        <div className="flt" role="group" aria-label="Filtrar por tipo de entrega">
          {[['all', 'Todas las entregas'], ['envio', DELIVERY.envio.label], ['contraentrega', DELIVERY.contraentrega.label]].map(([k, l]) => (
            <button type="button" key={k} className={`chip ${dlv === k ? 'on' : ''}`} onClick={() => setDlv(k)}>{l} <em>{k === 'all' ? base.length : base.filter((o) => (o.delivery_type || 'envio') === k).length}</em></button>
          ))}
        </div>
      )}
      {categories.length > 0 && (
        <div className="flt" role="group" aria-label="Filtrar por categoría">
          <button type="button" className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => { setCat('all'); setKind('all') }}>Todas <em>{base.length}</em></button>
          {categories.map((c) => {
            const n = base.filter((o) => o.products?.category_id === c.id).length
            return <button type="button" key={c.id} className={`chip ${cat === String(c.id) ? 'on' : ''}`} onClick={() => { setCat(String(c.id)); setKind('all') }}>{c.name} <em>{n}</em></button>
          })}
        </div>
      )}

      {cat !== 'all' && kinds.length > 0 && /accesorio/i.test(categories.find((c) => String(c.id) === cat)?.name || '') && (
        <div className="flt flt-kind" role="group" aria-label="Filtrar por tipo de accesorio">
          <button type="button" className={`chip ${kind === 'all' ? 'on' : ''}`} onClick={() => setKind('all')}>Todos los tipos</button>
          {kinds.map((k) => <button type="button" key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{k} <em>{base.filter((o) => String(o.products?.category_id) === cat && o.products?.kind === k).length}</em></button>)}
        </div>
      )}

      <div className="glass panel table-wrap ord-table">
        <table className="table adm-tbl">
          <thead><tr><th>Código</th><th>Cliente</th><th>Equipo</th><th>Pagado</th><th>Estado</th></tr></thead>
          <tbody>
            {list.map((o) => {
              const paid = paidOf(o)
              const pct = Math.min(100, Math.round((paid / (o.agreed_price || 1)) * 100))
              return (
                <tr key={o.id} className="click" onClick={() => setOpenId(o.id)}>
                  <td data-label="Pedido" className="c-main"><b>{o.code}</b><small className="muted" style={{ display: 'block' }}>{dateTime(o.created_at)}</small></td>
                  <td data-label="Cliente">{o.customer_name}</td>
                  <td data-label="Equipo">{o.products?.title}</td>
                  <td data-label="Pagado">{money(paid)} / {money(o.agreed_price)}<div className="mini-progress"><i style={{ width: `${pct}%` }} /></div></td>
                  <td data-label="Estado"><StatusPill value={o.status} labels={statusLabels(o.delivery_type)} />{isMeetOrder(o) && <span className="dl-tag">Contraentrega{o.meet_at ? ` · ${meetWhen(o.meet_at)}` : ''}</span>}</td>
                </tr>
              )
            })}
            {!loading && list.length === 0 && <tr><td colSpan="5" className="muted">No hay pedidos con ese filtro.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="ord-cards">
        {list.map((o) => {
          const paid = paidOf(o)
          const pct = Math.min(100, Math.round((paid / (o.agreed_price || 1)) * 100))
          return (
            <button type="button" className="oc" key={o.id} onClick={() => setOpenId(o.id)}>
              <span className="oc-img">{o.products?.images?.[0] ? <img src={thumbOf(o.products.images[0])} alt="" loading="lazy" /> : null}</span>
              <span className="oc-main">
                <span className="oc-top"><b>{o.code}</b><StatusPill value={o.status} labels={statusLabels(o.delivery_type)} /></span>
                {isMeetOrder(o) && <span className="dl-tag">Contraentrega{o.meet_at ? ` · ${meetWhen(o.meet_at)}` : ''}</span>}
                <span className="oc-t">{o.products?.title}</span>
                <small className="muted">{o.customer_name} · {dateTime(o.created_at)}</small>
                <span className="oc-pay"><span className="mini-progress"><i style={{ width: `${pct}%` }} /></span><small><b>{money(paid)}</b> de {money(o.agreed_price)}</small></span>
              </span>
            </button>
          )
        })}
        {!loading && list.length === 0 && <p className="muted oc-empty">No hay pedidos con ese filtro.</p>}
      </div>

      {creating && (
        <NewOrder
          flash={flash}
          methods={methods}
          onClose={() => setCreating(false)}
          onCreated={async (id) => { setCreating(false); await load(); setOpenId(id) }}
        />
      )}
      {open && <OrderDetail key={open.id} order={open} methods={methods} reload={load} flash={flash} onClose={closeOrder} />}
    </>
  )
}

function NewOrder({ flash, methods, onClose, onCreated }) {
  const [products, setProducts] = useState([])
  const [q, setQ] = useState('')
  const [f, setF] = useState({ product_id: '', customer_name: '', customer_dni: '', customer_phone: '', customer_email: '', agreed_price: '', notes: '' })
  const [busy, setBusy] = useState(false)
  const [preset, setPreset] = useState('none')
  const [init, setInit] = useState({ amount: '', method_id: '', reference: '' })
  const [dt, setDt] = useState('envio')
  const [meet, setMeet] = useState({ point: '', at: '', note: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    supabase.from('products').select('id,title,price,status,modality,images,categories(name)').eq('status', 'disponible').order('title').then((r) => setProducts(r.data || []))
  }, [])
  const prod = products.find((p) => p.id === f.product_id)
  const [sale, setSale] = useState('auto')
  const isPre = prod?.modality === 'preventa'
  const isMeet = dt === 'contraentrega'
  const asSold = sale === 'vendido' || (sale === 'auto' && prod && !isPre && !isMeet)
  const term = q.trim().toLowerCase()
  const found = products.filter((p) => !term || `${p.title} ${p.categories?.name || ''}`.toLowerCase().includes(term))
  const price = f.agreed_price !== '' ? num(f.agreed_price) : prod?.price

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const row = {
        product_id: f.product_id,
        customer_name: f.customer_name.trim(),
        customer_dni: txt(f.customer_dni),
        customer_phone: txt(f.customer_phone),
        customer_email: txt(f.customer_email)?.toLowerCase() ?? null,
        notes: txt(f.notes),
        agreed_price: num(f.agreed_price),
        ...(isMeet ? { delivery_type: 'contraentrega', meet_point: txt(meet.point), meet_at: meet.at ? new Date(meet.at).toISOString() : null, meet_note: txt(meet.note) } : {}),
      }
      const data = ok(await supabase.from('orders').insert(row).select('id').single())
      let note = ''
      if (preset !== 'none') {
        const parts = PRESETS.find((x) => x.id === preset).parts
        const r = await supabase.from('order_installments').insert(fromPreset(parts).map((c, i) => ({ order_id: data.id, position: i + 1, label: c.label, percent: c.percent })))
        if (r.error) note = ' · el plan de cuotas no se guardó (ejecuta el SQL 014)'
      }
      if (Number(init.amount) > 0) {
        ok(await supabase.from('order_payments').insert({ order_id: data.id, amount: Number(init.amount), method_id: num(init.method_id), reference: txt(init.reference) }))
      }
      if (asSold) ok(await supabase.from('products').update({ status: 'vendido' }).eq('id', f.product_id))
      flash((asSold ? 'Pedido creado · el equipo quedó como vendido' : 'Pedido creado · el equipo quedó separado') + note)
      onCreated(data.id)
    } catch (err) {
      flash(/delivery_type|meet_/.test(err?.message || '') ? 'Para usar contraentrega ejecuta primero el SQL 016 en Supabase.' : friendly(err))
      setBusy(false)
    }
  }

  const MODS = { inmediata: 'Inmediata', preventa: 'Preventa', a_pedido: 'A pedido' }
  return (
    <Modal wide title="Nuevo pedido" subtitle="Registra una venta o reserva hecha por fuera de la web." onClose={onClose}>
      <form className="no-form" onSubmit={submit}>
        <section className="no-sec">
          <h4 className="no-h"><span>1</span> Equipo</h4>
          {prod ? (
            <div className="no-sel">
              <div className="no-img">{prod.images?.[0] ? <img src={thumbOf(prod.images[0])} alt="" /> : null}</div>
              <div className="no-t"><b>{prod.title}</b><small>{prod.categories?.name} · {MODS[prod.modality] || prod.modality}</small></div>
              <strong>{money(prod.price)}</strong>
              <button type="button" className="btn sm" onClick={() => setF({ ...f, product_id: '', agreed_price: '' })}>Cambiar</button>
            </div>
          ) : (
            <>
              <div className="no-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar equipo: MacBook Air M2, iPad, cargador…" aria-label="Buscar equipo" autoFocus /></div>
              <ul className="no-list" role="listbox" aria-label="Equipos disponibles">
                {found.map((p) => (
                  <li key={p.id}>
                    <button type="button" role="option" aria-selected="false" onClick={() => setF({ ...f, product_id: p.id, agreed_price: String(p.price) })}>
                      <span className="no-img">{p.images?.[0] ? <img src={thumbOf(p.images[0])} alt="" loading="lazy" /> : null}</span>
                      <span className="no-t"><b>{p.title}</b><small>{p.categories?.name} · {MODS[p.modality] || p.modality}</small></span>
                      <strong>{money(p.price)}</strong>
                    </button>
                  </li>
                ))}
                {!found.length && <li className="no-empty">{products.length ? 'Ningún equipo coincide con tu búsqueda.' : 'No hay equipos disponibles para crear un pedido.'}</li>}
              </ul>
              <small className="muted">{found.length} de {products.length} equipos disponibles</small>
            </>
          )}
        </section>

        {prod && (
          <section className="no-sec">
            <h4 className="no-h"><span>2</span> Estado del equipo en el catálogo</h4>
            <div className="no-seg" role="radiogroup" aria-label="Estado del equipo">
              {[['separado', 'Separado', 'El cliente reservó; el equipo sigue en camino o pendiente'], ['vendido', 'Vendido', 'Ya pagado o entregado; sale del catálogo']].map(([k, l, h]) => (
                <button key={k} type="button" role="radio" aria-checked={(asSold ? 'vendido' : 'separado') === k} className={(asSold ? 'vendido' : 'separado') === k ? 'on' : ''} onClick={() => setSale(k)}>
                  <b>{l}{((isPre || isMeet) ? 'separado' : 'vendido') === k && <em>Recomendado</em>}</b><small>{h}</small>
                </button>
              ))}
            </div>
            <small className="muted">{isMeet ? 'Es contraentrega: queda separado hasta que entregues el equipo y cobres el saldo.' : isPre ? 'Es preventa: por defecto queda separado hasta que llegue.' : 'Es entrega inmediata: por defecto queda vendido.'}</small>
          </section>
        )}

        {prod && (
          <section className="no-sec">
            <h4 className="no-h"><span>3</span> Tipo de entrega</h4>
            <div className="no-seg two" role="radiogroup" aria-label="Tipo de entrega">
              {[['envio', 'Envío con Shalom', 'Se despacha a otra ciudad. Lleva ticket, rótulo y clave de recojo.'], ['contraentrega', 'Contraentrega en Ica', 'Se separa con un adelanto y el saldo se paga en persona al recibir.']].map(([k, l, h]) => (
                <button key={k} type="button" role="radio" aria-checked={dt === k} className={dt === k ? 'on' : ''} onClick={() => setDt(k)}><b>{l}</b><small>{h}</small></button>
              ))}
            </div>
            {isMeet && (
              <>
                <div className="no-grid">
                  <Field label="Punto de encuentro" hint="Puedes dejarlo vacío y coordinarlo después"><input value={meet.point} onChange={(e) => setMeet({ ...meet, point: e.target.value })} placeholder="Ej. Plaza de Armas de Ica" /></Field>
                  <Field label="Fecha y hora" hint="Opcional"><input type="datetime-local" value={meet.at} onChange={(e) => setMeet({ ...meet, at: e.target.value })} /></Field>
                </div>
                <Field label="Nota para el cliente" hint="La ve en su seguimiento. Ej. lleva tu DNI"><input value={meet.note} onChange={(e) => setMeet({ ...meet, note: e.target.value })} /></Field>
              </>
            )}
          </section>
        )}

        <section className="no-sec">
          <h4 className="no-h"><span>{prod ? 4 : 2}</span> Cliente</h4>
          <div className="no-grid">
            <Field label="Nombre del cliente"><input required value={f.customer_name} onChange={(e) => setF({ ...f, customer_name: onlyLetters(e.target.value) })} /></Field>
            <Field label="DNI" hint="Lo pide el cliente para ver su seguimiento"><input inputMode="numeric" required pattern="[0-9]{8,12}" value={f.customer_dni} onChange={(e) => setF({ ...f, customer_dni: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label="Celular / WhatsApp"><input inputMode="tel" value={f.customer_phone} onChange={(e) => setF({ ...f, customer_phone: e.target.value.replace(/[^\d+\s]/g, '') })} /></Field>
            <Field label="Correo" hint="Vincula el pedido a su cuenta"><input type="email" value={f.customer_email} onChange={set('customer_email')} /></Field>
          </div>
        </section>

        <section className="no-sec">
          <h4 className="no-h"><span>{prod ? 5 : 3}</span> Precio y pagos</h4>
          <div className="no-grid">
            <Field label="Precio acordado (S/)" hint={prod ? `Catálogo: ${money(prod.price)}. Si lo cambias aquí, el catálogo no cambia.` : 'Elige un equipo para traer su precio.'}><input type="number" min="0" step="0.01" inputMode="decimal" value={f.agreed_price} onChange={set('agreed_price')} /></Field>
            <Field label="Nota interna" hint="El cliente no la ve"><input value={f.notes} onChange={set('notes')} /></Field>
          </div>
          <div className="no-plan">
            <span className="no-lbl">Plan de pagos <em>opcional</em></span>
            <div className="no-chips" role="radiogroup" aria-label="Plan de pagos">
              {[{ id: 'none', name: 'Sin plan' }, ...PRESETS].map((x) => <button key={x.id} type="button" role="radio" aria-checked={preset === x.id} className={preset === x.id ? 'on' : ''} onClick={() => setPreset(x.id)}>{x.name}</button>)}
            </div>
            {preset !== 'none' && price != null && prod && (
              <small className="muted">{schedule(fromPreset(PRESETS.find((x) => x.id === preset).parts), Number(price)).map((c) => `${c.label} ${money(c.amount)}`).join(' · ')}</small>
            )}
          </div>
          <div className="no-plan">
            <span className="no-lbl">Abono o separación ahora <em>opcional</em></span>
            <div className="no-grid">
              <Field label="Monto (S/)"><input type="number" min="0" step="0.01" inputMode="decimal" value={init.amount} onChange={(e) => setInit({ ...init, amount: e.target.value })} /></Field>
              <Field label="Medio">
                <Select value={init.method_id} onChange={(e) => setInit({ ...init, method_id: e.target.value })}>
                  <option value="">Sin especificar</option>
                  {(methods || []).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </Select>
              </Field>
            </div>
            {isMeet && (
              <div className="od-actions">{[50, 100, 200].map((a) => <button type="button" key={a} className={`chipbtn ${Number(init.amount) === a ? 'on' : ''}`} onClick={() => setInit({ ...init, amount: String(a) })}>Separar con S/ {a}</button>)}</div>
            )}
            {preset !== 'none' && price != null && prod && (
              <div className="od-actions"><button type="button" className="chipbtn" onClick={() => setInit({ ...init, amount: String(schedule(fromPreset(PRESETS.find((x) => x.id === preset).parts), Number(price))[0].amount) })}>Usar la primera cuota</button></div>
            )}
          </div>
        </section>

        <footer className="no-foot">
          <div className="no-sum"><small>{isMeet && price != null && prod ? 'Total · saldo al entregar' : 'Total del pedido'}</small><b>{price != null && prod ? money(price) : '—'}</b>{isMeet && price != null && prod && <small>Saldo a cobrar: {money(Math.max(0, Number(price) - Number(init.amount || 0)))}</small>}</div>
          <button className="btn primary big" disabled={busy || !f.product_id}>{busy ? 'Creando…' : asSold ? 'Crear pedido y marcar vendido' : 'Crear pedido y separar equipo'}</button>
        </footer>
      </form>
    </Modal>
  )
}

const TABS = [['pagos', 'Pagos'], ['seguimiento', 'Seguimiento'], ['datos', 'Datos y entrega']]

function FilePick({ file, onChange }) {
  return (
    <div className="od-file">
      <label className="btn sm">{file ? 'Cambiar archivo' : 'Elegir archivo'}
        <input type="file" hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => onChange(e.target.files[0] || null)} />
      </label>
      <span className={file ? '' : 'muted'}>{file ? file.name : 'Ninguno seleccionado'}</span>
      {file && <button type="button" className="btn sm ghost" onClick={() => onChange(null)}>Quitar</button>}
    </div>
  )
}

function PlanCard({ o, methods, paid, plan, busy, act, flash }) {
  const total = Number(o.agreed_price)
  const [draft, setDraft] = useState(null)
  const [mk, setMk] = useState({ id: null, method_id: '', reference: '' })
  const sched = useMemo(() => coverage(schedule(plan.rows, total), paid), [plan.rows, total, paid])
  const dsum = draft ? sumPercent(draft) : 0
  const dsched = draft ? schedule(draft.map((r) => ({ ...r, percent: r.percent === '' ? 0 : r.percent })), total) : []

  if (!plan.ok) {
    return (
      <div className="od-card">
        <h4>Plan de pagos</h4>
        <small className="muted">Para usar cuotas ejecuta el SQL 014 (plan de pagos) en Supabase. Mientras tanto puedes registrar abonos libres aquí abajo.</small>
      </div>
    )
  }

  const save = () => {
    if (!draft.length) return flash('Agrega al menos una cuota')
    if (Math.abs(dsum - 100) > 0.001) return flash(`Los porcentajes suman ${dsum}%: deben sumar 100%`)
    if (draft.some((r) => !String(r.label).trim())) return flash('Cada cuota necesita un nombre')
    return act(async () => {
      ok(await supabase.from('order_installments').delete().eq('order_id', o.id))
      ok(await supabase.from('order_installments').insert(draft.map((r, i) => ({
        order_id: o.id, position: i + 1, label: String(r.label).trim(), percent: Number(r.percent), due_on: r.due_on || null,
      }))))
      setDraft(null)
    }, 'Plan de pagos guardado')
  }

  const markPaid = (row) =>
    act(async () => {
      ok(await supabase.from('order_payments').insert({
        order_id: o.id, amount: row.remaining, method_id: num(mk.method_id), reference: txt(mk.reference),
      }))
      setMk({ id: null, method_id: mk.method_id, reference: '' })
    }, `${row.label} marcada como pagada`)

  const setRow = (i, k, v) => setDraft(draft.map((r, x) => (x === i ? { ...r, [k]: v } : r)))

  if (draft) {
    return (
      <div className="od-card">
        <div className="od-card-h"><h4>Plan de pagos</h4><span className={`od-sum ${Math.abs(dsum - 100) < 0.001 ? 'ok' : 'bad'}`}>{dsum}% de 100%</span></div>
        <div className="od-drafts">
          {draft.map((r, i) => (
            <div className="od-draft" key={i}>
              <Field label="Nombre"><input value={r.label} onChange={(e) => setRow(i, 'label', e.target.value)} /></Field>
              <Field label="%"><input type="number" min="1" max="100" step="0.5" inputMode="decimal" value={r.percent} onChange={(e) => setRow(i, 'percent', e.target.value)} /></Field>
              <Field label="Fecha límite"><input type="date" value={r.due_on || ''} onChange={(e) => setRow(i, 'due_on', e.target.value)} /></Field>
              <div className="od-draft-amt"><small>Monto</small><b>{money(dsched[i]?.amount || 0)}</b></div>
              <button type="button" className="btn sm ghost" aria-label={`Quitar ${r.label}`} onClick={() => setDraft(draft.filter((_, x) => x !== i))}>Quitar</button>
            </div>
          ))}
        </div>
        <div className="od-actions">
          <button type="button" className="btn sm" onClick={() => setDraft([...draft, { label: labelFor(draft.length, draft.length + 1), percent: Math.max(0, 100 - dsum) || '', due_on: '' }])}>+ Agregar cuota</button>
          <span className="od-spacer" />
          <button type="button" className="btn ghost" onClick={() => setDraft(null)}>Cancelar</button>
          <button type="button" className="btn primary" disabled={busy} onClick={save}>Guardar plan</button>
        </div>
      </div>
    )
  }

  if (!plan.rows.length) {
    return (
      <div className="od-card">
        <h4>Plan de pagos <em className="od-opt">opcional</em></h4>
        <small className="muted">Divide el precio en cuotas que se calculan solas sobre {money(total)}. Si prefieres, sáltalo y registra abonos libres (por ejemplo, una separación en un live).</small>
        <div className="od-presets">
          {PRESETS.map((p) => <button key={p.id} type="button" className="btn" onClick={() => setDraft(fromPreset(p.parts))}>{p.name}</button>)}
          <button type="button" className="btn ghost" onClick={() => setDraft(fromPreset([50, 50]))}>Personalizado</button>
        </div>
      </div>
    )
  }

  const done = sched.filter((r) => r.state === 'paid').length
  return (
    <div className="od-card">
      <div className="od-card-h">
        <h4>Plan de pagos</h4>
        <span className="od-opt">{done} de {sched.length} cuotas pagadas</span>
      </div>
      <ol className="od-plan">
        {sched.map((r, i) => (
          <li key={r.id || i} className={`od-cuota ${r.state}${r.next ? ' next' : ''}`}>
            <span className="od-dot" aria-hidden="true">{r.state === 'paid' ? <Check size={14} /> : i + 1}</span>
            <div className="od-cuota-t">
              <b>{r.label}{r.percent != null ? <em> · {Number(r.percent)}%</em> : null}</b>
              <small>
                {r.state === 'paid' && 'Pagada'}
                {r.state === 'partial' && `Abonaste ${money(r.partAmount)} · faltan ${money(r.remaining)}`}
                {r.state === 'pending' && (r.due_on ? `Pendiente · hasta ${dueText(r.due_on)}` : 'Pendiente')}
                {r.state === 'paid' && r.due_on ? ` · límite ${dueText(r.due_on)}` : ''}
              </small>
            </div>
            <strong className="od-cuota-a">{money(r.amount)}</strong>
            {r.next && mk.id !== r.id && <button type="button" className="btn sm primary" disabled={busy} onClick={() => setMk({ ...mk, id: r.id || i })}>Marcar pagada</button>}
            {r.next && mk.id === (r.id || i) && (
              <div className="od-mk">
                <Field label="Medio">
                  <Select value={mk.method_id} onChange={(e) => setMk({ ...mk, method_id: e.target.value })}>
                    <option value="">Sin especificar</option>
                    {methods.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </Select>
                </Field>
                <Field label="N.º de operación"><input value={mk.reference} onChange={(e) => setMk({ ...mk, reference: e.target.value })} placeholder="Opcional" /></Field>
                <div className="od-actions">
                  <button type="button" className="btn ghost sm" onClick={() => setMk({ ...mk, id: null })}>Cancelar</button>
                  <button type="button" className="btn primary sm" disabled={busy} onClick={() => markPaid(r)}>Registrar {money(r.remaining)}</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="od-actions">
        <button type="button" className="btn sm" onClick={() => setDraft(plan.rows.map((r) => ({ label: r.label, percent: r.percent ?? '', due_on: r.due_on || '' })))}>Editar plan</button>
        <button type="button" className="btn sm ghost" disabled={busy} onClick={() => confirm('¿Quitar el plan de pagos? Los pagos registrados no se borran.') && act(async () => ok(await supabase.from('order_installments').delete().eq('order_id', o.id)), 'Plan quitado')}>Quitar plan</button>
      </div>
    </div>
  )
}

function OrderDetail({ order: o, methods, reload, flash, onClose }) {
  const [d, setD] = useState({
    customer_name: o.customer_name || '', customer_dni: o.customer_dni || '', customer_phone: o.customer_phone || '',
    customer_email: o.customer_email || '', shalom_order: o.shalom_order || '', shalom_serial: o.shalom_serial || '',
    pickup_key: o.pickup_key || '', warranty_until: o.warranty_until || '', notes: o.notes || '',
    shalom_code: o.shalom_code || '', shalom_destination: o.shalom_destination || '', shalom_label_url: o.shalom_label_url || '', shalom_ticket_url: o.shalom_ticket_url || '', receipt_url: o.receipt_url || '',
    product_serial: o.product_serial || '', receipt_ref: o.receipt_ref || '', purchase_date: o.purchase_date || '',
    meet_point: o.meet_point || '', meet_at: toLocalInput(o.meet_at), meet_note: o.meet_note || '',
  })
  const isMeet = isMeetOrder(o)
  const STAGES = stagesFor(o.delivery_type)
  const [pay, setPay] = useState({ amount: '', method_id: '', reference: '' })
  const [price, setPrice] = useState({ value: String(o.agreed_price), reason: '' })
  const [ev, setEv] = useState({ stage: STAGES[0], label: '', note: '', file: null, planned: false, eta: '', at: '' })
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('pagos')
  const [plan, setPlan] = useState({ rows: [], ok: true })

  const loadPlan = useCallback(async () => {
    const r = await supabase.from('order_installments').select('id,position,label,percent,amount,due_on').eq('order_id', o.id).order('position')
    setPlan(r.error ? { rows: [], ok: false } : { rows: r.data || [], ok: true })
  }, [o.id])
  useEffect(() => { loadPlan() }, [loadPlan])

  const paid = paidOf(o)
  const total = Number(o.agreed_price)
  const left = Math.max(0, total - paid)
  const pct = Math.min(100, Math.round((paid / (total || 1)) * 100))
  const link = `${window.location.origin}/seguimiento?t=${o.tracking_token}${o.customer_dni ? `&d=${o.customer_dni}` : ''}`
  const events = [...(o.order_events || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const nextCuota = plan.ok ? coverage(schedule(plan.rows, total), paid).find((r) => r.next) : null

  const act = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      if (msg) flash(msg)
      await Promise.all([reload(), loadPlan()])
    } catch (e) {
      flash(friendly(e))
    }
    setBusy(false)
  }

  const saveData = () =>
    act(async () => {
      ok(await supabase.from('orders').update({
        customer_name: d.customer_name.trim(), customer_dni: txt(d.customer_dni), customer_phone: txt(d.customer_phone),
        customer_email: txt(d.customer_email)?.toLowerCase() ?? null, shalom_order: txt(d.shalom_order), shalom_serial: txt(d.shalom_serial),
        pickup_key: txt(d.pickup_key), warranty_until: d.warranty_until || null, notes: txt(d.notes),
        shalom_code: txt(d.shalom_code), shalom_destination: txt(d.shalom_destination), shalom_label_url: d.shalom_label_url || null, shalom_ticket_url: d.shalom_ticket_url || null, receipt_url: d.receipt_url || null,
        product_serial: txt(d.product_serial), receipt_ref: txt(d.receipt_ref), purchase_date: d.purchase_date || null,
        ...(isMeet ? { meet_point: txt(d.meet_point), meet_at: d.meet_at ? new Date(d.meet_at).toISOString() : null, meet_note: txt(d.meet_note) } : {}),
      }).eq('id', o.id))
    }, 'Datos guardados')

  const setDelivery = (k) => {
    if (k === (o.delivery_type || 'envio') || busy) return
    const msg = k === 'contraentrega'
      ? 'El cliente verá pasos de entrega en persona (sin Shalom ni clave de recojo). ¿Cambiar a contraentrega?'
      : 'El cliente volverá a ver el envío con Shalom. ¿Cambiar a envío?'
    if (!confirm(msg)) return
    act(async () => ok(await supabase.from('orders').update({ delivery_type: k }).eq('id', o.id)), 'Tipo de entrega actualizado')
      .then(() => { setEv((x) => ({ ...x, stage: stagesFor(k)[0] })) })
  }

  const deliverMeet = () => {
    const txtOk = left > 0
      ? `Vas a registrar el cobro del saldo (${money(left)}) y marcar el pedido como entregado. El equipo pasará a vendido. ¿Confirmas?`
      : 'El saldo ya está pagado. Se marcará el pedido como entregado y el equipo como vendido. ¿Confirmas?'
    if (!confirm(txtOk)) return
    act(async () => {
      if (left > 0) ok(await supabase.from('order_payments').insert({ order_id: o.id, amount: left, method_id: num(pay.method_id), reference: 'Contraentrega' }))
      ok(await supabase.from('orders').update({ status: 'entregado' }).eq('id', o.id))
    }, 'Entregado · saldo cobrado · el equipo quedó vendido')
  }

  const addPayment = (e) => {
    e.preventDefault()
    return act(async () => {
      ok(await supabase.from('order_payments').insert({
        order_id: o.id, amount: Number(pay.amount), method_id: num(pay.method_id), reference: txt(pay.reference),
      }))
      setPay({ amount: '', method_id: pay.method_id, reference: '' })
    }, 'Abono registrado')
  }

  const addEvent = (e) => {
    e.preventDefault()
    const custom = ev.stage === STAGES[STAGES.length - 1]
    const label = (custom ? ev.label : ev.stage).trim()
    if (!label) return flash('Escribe el nombre de la etapa')
    if (ev.planned && !ev.eta) return flash('Indica la fecha prevista')
    return act(async () => {
      const attachment = ev.file ? await uploadOrderFile(ev.file, o.id) : null
      ok(await supabase.from('order_events').insert({
        order_id: o.id, stage: slugify(label), label, note: txt(ev.note), attachment,
        done: !ev.planned, eta: ev.planned ? ev.eta : null,
        ...(!ev.planned && ev.at ? { created_at: new Date(ev.at).toISOString() } : {}),
      }))
      setEv({ stage: STAGES[0], label: '', note: '', file: null, planned: false, eta: '', at: '' })
    }, 'Etapa agregada · el cliente la verá en su seguimiento')
  }

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(link); flash('Enlace copiado') } catch { flash(link) }
  }
  const waMsg = trackingToCustomer(d.customer_name.split(' ')[0], link)
  const waHref = d.customer_phone ? `https://wa.me/${phoneWa(d.customer_phone)}?text=${encodeURIComponent(waMsg)}` : wa(waMsg)
  const sd = (k, f) => (e) => setD({ ...d, [k]: f ? f(e.target.value) : e.target.value })

  return (
    <Modal wide title={`Pedido ${o.code}`} subtitle={`${o.customer_name} · ${o.products?.title || ''}`} onClose={onClose}>
      <div className="od">
        <section className="od-top">
          <div className="od-kpis">
            <div><small>Acordado</small><b>{money(total)}</b></div>
            <div><small>Pagado</small><b className="ok">{money(paid)}</b></div>
            <div><small>Saldo</small><b className={left ? 'due' : 'ok'}>{left ? money(left) : 'Al día'}</b></div>
            <StatusPill value={o.status} labels={statusLabels(o.delivery_type)} />
          </div>
          {isMeet && (
            <p className="od-meetline"><b>Contraentrega</b>{o.meet_point ? ` · ${o.meet_point}` : ' · sin punto definido'}{o.meet_at ? ` · ${meetWhen(o.meet_at)}` : ''}{o.status !== 'entregado' && o.status !== 'cancelado' ? ` · cobrar ${left > 0 ? money(left) : 'nada (ya pagado)'} al entregar` : ''}</p>
          )}
          <div className="od-bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Avance de pago"><i style={{ width: `${pct}%` }} /></div>
          <div className="od-top-row">
            <Field label="Estado del pedido" hint={isMeet ? "Entregar y pagado cobra el saldo y marca vendido · Cancelar libera el equipo" : "Cancelar libera el equipo · Entregado lo marca vendido"}>
              <Select value={o.status} disabled={busy} onChange={(e) => {
                if (isMeet && e.target.value === 'entregado' && o.status !== 'entregado') return deliverMeet()
                act(async () => ok(await supabase.from('orders').update({ status: e.target.value }).eq('id', o.id)), 'Estado actualizado · queda en la línea de tiempo')
              }}>
                {Object.entries(statusLabels(o.delivery_type)).concat(statusLabels(o.delivery_type)[o.status] ? [] : [[o.status, ORDER_STATUS[o.status] || o.status]]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <div className="od-links">
              <button type="button" className="btn sm" onClick={copyLink}>Copiar enlace de seguimiento</button>
              <a className="btn sm wa" href={waHref} target="_blank" rel="noreferrer">Enviar por WhatsApp</a>
            </div>
          </div>
        </section>

        <div className="od-tabs" role="tablist" aria-label="Secciones del pedido">
          {TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
        </div>

        {tab === 'pagos' && (
          <div className="od-pane">
            <PlanCard o={o} methods={methods} paid={paid} plan={plan} busy={busy} act={act} flash={flash} />

            <div className="od-card">
              <h4>Abonos registrados</h4>
              <div className="od-pays">
                {(o.order_payments || []).map((p) => (
                  <div className="od-pay" key={p.id}>
                    <div><b>{money(p.amount)}</b><small>{p.payment_methods?.label || 'Sin medio'}{p.reference ? ` · Op. ${p.reference}` : ''} · {dateTime(p.paid_at)}</small></div>
                    <button type="button" className="btn sm ghost" disabled={busy} onClick={() => confirm('¿Eliminar este pago?') && act(async () => ok(await supabase.from('order_payments').delete().eq('id', p.id)), 'Pago eliminado')}>Eliminar</button>
                  </div>
                ))}
                {(o.order_payments || []).length === 0 && <small className="muted">Aún no hay pagos.</small>}
              </div>
              <form className="od-payform" onSubmit={addPayment}>
                <h5>Registrar abono o separación</h5>
                <div className="od-grid">
                  <Field label="Monto (S/)"><input type="number" min="0.01" step="0.01" inputMode="decimal" required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
                  <Field label="Medio">
                    <Select value={pay.method_id} onChange={(e) => setPay({ ...pay, method_id: e.target.value })}>
                      <option value="">Sin especificar</option>
                      {methods.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                    </Select>
                  </Field>
                  <Field label="N.º de operación"><input value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} placeholder="Opcional" /></Field>
                </div>
                <div className="od-actions">
                  {left > 0 && <button type="button" className="chipbtn" onClick={() => setPay({ ...pay, amount: String(left) })}>Saldo completo · {money(left)}</button>}
                  {nextCuota && nextCuota.remaining > 0 && nextCuota.remaining !== left && <button type="button" className="chipbtn" onClick={() => setPay({ ...pay, amount: String(nextCuota.remaining) })}>{nextCuota.label} · {money(nextCuota.remaining)}</button>}
                  <span className="od-spacer" />
                  <button className="btn primary" disabled={busy}>Registrar abono</button>
                </div>
              </form>
            </div>

            <div className="od-card">
              <h4>Precio acordado</h4>
              <form onSubmit={(e) => { e.preventDefault(); act(async () => ok(await supabase.rpc('set_agreed_price', { p_order: o.id, p_price: Number(price.value), p_reason: price.reason })), 'Precio actualizado (el catálogo no cambia)') }}>
                <div className="od-grid">
                  <Field label="Nuevo precio (S/)" hint={`Catálogo: ${money(o.list_price)}`}><input type="number" min="0" step="0.01" inputMode="decimal" required value={price.value} onChange={(e) => setPrice({ ...price, value: e.target.value })} /></Field>
                  <Field label="Motivo"><input value={price.reason} onChange={(e) => setPrice({ ...price, reason: e.target.value })} placeholder="Ej. precio del live, descuento" /></Field>
                </div>
                <div className="od-actions"><span className="od-spacer" /><button className="btn" disabled={busy || Number(price.value) === Number(o.agreed_price)}>Cambiar precio</button></div>
              </form>
              {(o.price_history || []).length > 0 && (
                <small className="muted">
                  Historial: {[...o.price_history].sort((a, b) => a.changed_at.localeCompare(b.changed_at)).map((h) => `de ${money(h.old_price)} a ${money(h.new_price)}${h.reason ? ` (${h.reason})` : ''}`).join(' · ')}
                </small>
              )}
            </div>

            {o.gift_delivered !== null && (
              <div className="od-card">
                <h4>Regalo</h4>
                <div className="od-pay">
                  <div><b>{o.products?.gifts?.name || 'Regalo'}</b><small>{o.gift_delivered ? 'Entregado' : 'Pendiente de entrega'}</small></div>
                  {!o.gift_delivered && (
                    <span className="od-actions">
                      <button type="button" className="btn sm primary" disabled={busy} onClick={() => act(async () => ok(await supabase.rpc('deliver_gift', { p_order: o.id })), 'Regalo entregado · stock descontado')}>Marcar entregado</button>
                      <button type="button" className="btn sm warn" disabled={busy} onClick={() => confirm('El cliente dejará de ver este regalo en su pedido. ¿Continuar?') && act(async () => ok(await supabase.from('orders').update({ gift_delivered: null }).eq('id', o.id)), 'Regalo retirado del pedido')}>Sin stock</button>
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'seguimiento' && (
          <div className="od-pane">
            <div className="od-card">
              <h4>Etapas que ve el cliente</h4>
              <ol className="od-tl">
                {events.map((x) => (
                  <li key={x.id} className={x.done === false ? 'plan' : ''}>
                    <span className="od-dot" aria-hidden="true" />
                    <div className="od-tl-t">
                      <b>{x.label}</b>
                      {x.note && <span>{x.note}</span>}
                      <small>{x.done === false ? `Prevista: ${x.eta || 'sin fecha'}` : dateTime(x.created_at)}{x.attachment && <> · <a href={safeUrl(x.attachment) || undefined} target="_blank" rel="noreferrer">documento</a></>}</small>
                    </div>
                    <div className="od-actions">
                      {x.done === false && <button type="button" className="btn sm" disabled={busy} onClick={() => act(async () => ok(await supabase.from('order_events').update({ done: true, created_at: new Date().toISOString() }).eq('id', x.id)), 'Etapa marcada como cumplida')}>Ya ocurrió</button>}
                      <button type="button" className="btn sm ghost" disabled={busy} onClick={() => confirm('¿Quitar esta etapa del seguimiento?') && act(async () => ok(await supabase.from('order_events').delete().eq('id', x.id)), 'Etapa eliminada')}>Quitar</button>
                    </div>
                  </li>
                ))}
                {events.length === 0 && <small className="muted">Aún no hay etapas.</small>}
              </ol>
            </div>

            <form className="od-card" onSubmit={addEvent}>
              <h4>Agregar etapa</h4>
              <div className="od-grid">
                <Field label="Etapa">
                  <Select value={ev.stage} onChange={(e) => setEv({ ...ev, stage: e.target.value })}>
                    {STAGES.map((s) => <option key={s}>{s}</option>)}
                  </Select>
                </Field>
                {ev.stage === STAGES[STAGES.length - 1] && <Field label="Nombre de la etapa"><input value={ev.label} onChange={(e) => setEv({ ...ev, label: e.target.value })} /></Field>}
                <Field label="¿Ya ocurrió?">
                  <Select value={ev.planned ? 'p' : 'd'} onChange={(e) => setEv({ ...ev, planned: e.target.value === 'p' })}>
                    <option value="d">Sí, ya ocurrió</option>
                    <option value="p">No, es una fecha prevista</option>
                  </Select>
                </Field>
                {ev.planned
                  ? <Field label="Fecha prevista"><input type="date" value={ev.eta} onChange={(e) => setEv({ ...ev, eta: e.target.value })} /></Field>
                  : <Field label="Fecha y hora real" hint="Vacío = ahora"><input type="datetime-local" value={ev.at} onChange={(e) => setEv({ ...ev, at: e.target.value })} /></Field>}
              </div>
              <Field label="Mensaje para el cliente (opcional)"><input value={ev.note} onChange={(e) => setEv({ ...ev, note: e.target.value })} /></Field>
              <Field label="Rótulo o ticket (imagen o PDF)" hint="Se guarda en alta resolución, con zoom nítido"><FilePick file={ev.file} onChange={(f) => setEv({ ...ev, file: f })} /></Field>
              <div className="od-actions"><span className="od-spacer" /><button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Agregar etapa'}</button></div>
            </form>
          </div>
        )}

        {tab === 'datos' && (
          <div className="od-pane">
            <div className="od-card">
              <h4>Cliente</h4>
              <div className="od-grid">
                <Field label="Nombre"><input value={d.customer_name} onChange={sd('customer_name', onlyLetters)} /></Field>
                <Field label="DNI"><input inputMode="numeric" value={d.customer_dni} onChange={sd('customer_dni', (v) => v.replace(/\D/g, ''))} /></Field>
                <Field label="Celular"><input inputMode="tel" value={d.customer_phone} onChange={sd('customer_phone', (v) => v.replace(/[^\d+\s]/g, ''))} /></Field>
                <Field label="Correo"><input type="email" value={d.customer_email} onChange={sd('customer_email')} /></Field>
              </div>
            </div>

            <div className="od-card">
              <h4>Tipo de entrega</h4>
              <div className="no-seg two" role="radiogroup" aria-label="Tipo de entrega">
                {Object.entries(DELIVERY).map(([k, v]) => (
                  <button key={k} type="button" role="radio" aria-checked={(o.delivery_type || 'envio') === k} className={(o.delivery_type || 'envio') === k ? 'on' : ''} disabled={busy} onClick={() => setDelivery(k)}>
                    <b>{v.label}</b>
                    <small>{k === 'envio' ? 'A otra ciudad. Ticket, rótulo y clave de recojo.' : 'En persona en Ica. El saldo se cobra al entregar.'}</small>
                  </button>
                ))}
              </div>
              <details className="od-help">
                <summary>¿Cómo funciona cada tipo?</summary>
                <ul>
                  <li><b>Envío con Shalom:</b> el cliente separa, paga el saldo, tú despachas y subes el ticket y el rótulo. La clave de recojo se muestra cuando el pago está completo.</li>
                  <li><b>Contraentrega:</b> el cliente separa con un adelanto (por ejemplo S/ 50 o S/ 100). Acuerdas el punto, el día y la hora, y en el encuentro recibe el equipo y paga el saldo. No hay Shalom ni clave de recojo.</li>
                  <li>En contraentrega el equipo queda <b>separado</b> hasta que pulses «Entregar y cobrar saldo»; ahí se registra el pago y pasa a <b>vendido</b>.</li>
                  <li>Si el cliente no llega, cambia el estado a <b>Cancelado</b>: el equipo vuelve al catálogo.</li>
                  <li>Puedes cambiar el tipo cuando quieras; los pagos y las etapas ya registradas no se pierden.</li>
                </ul>
              </details>
            </div>

            {isMeet && (
              <div className="od-card od-meet">
                <h4>Entrega en persona</h4>
                <div className="od-grid">
                  <Field label="Punto de encuentro"><input value={d.meet_point} onChange={sd('meet_point')} placeholder="Ej. Plaza de Armas de Ica" /></Field>
                  <Field label="Fecha y hora"><input type="datetime-local" value={d.meet_at} onChange={sd('meet_at')} /></Field>
                </div>
                <Field label="Nota para el cliente" hint="La ve en su seguimiento. Ej. lleva tu DNI"><input value={d.meet_note} onChange={sd('meet_note')} /></Field>
                <div className="meet-sum">
                  <div><small>Precio acordado</small><b>{money(total)}</b></div>
                  <div><small>Adelanto recibido</small><b>{money(paid)}</b></div>
                  <div className={left ? 'due' : 'ok'}><small>Cobrar al entregar</small><b>{left ? money(left) : 'Nada'}</b></div>
                </div>
                {o.status !== 'entregado' && o.status !== 'cancelado' && (
                  <div className="od-actions">
                    <small className="muted">Guarda los datos antes de entregar. Al entregar se registra el cobro y el equipo queda vendido.</small>
                    <span className="od-spacer" />
                    <button type="button" className="btn primary" disabled={busy} onClick={deliverMeet}>{left > 0 ? `Entregar y cobrar ${money(left)}` : 'Marcar entregado'}</button>
                  </div>
                )}
              </div>
            )}

            {!isMeet && <div className="od-card">
              <h4>Envío con Shalom</h4>
              <div className="od-grid">
                <Field label="N.º de orden"><input value={d.shalom_order} onChange={sd('shalom_order')} /></Field>
                <Field label="Serie"><input value={d.shalom_serial} onChange={sd('shalom_serial')} /></Field>
                <Field label="Código"><input value={d.shalom_code} onChange={sd('shalom_code')} /></Field>
                <Field label="Clave de recojo" hint="Se muestra al cliente solo con el pago completo"><input value={d.pickup_key} onChange={sd('pickup_key')} /></Field>
              </div>
              <Field label="Destino" hint="Ej. SHALOM PIURA / PIURA / 26 DE OCTUBRE"><input value={d.shalom_destination} onChange={sd('shalom_destination')} /></Field>
            </div>}

            <div className="od-card">
              <h4>Certificado de garantía</h4>
              <div className="od-grid">
                <Field label="N.º de serie del equipo"><input value={d.product_serial} onChange={sd('product_serial')} /></Field>
                <Field label="Comprobante" hint="Ej. Boleta EB01-10"><input value={d.receipt_ref} onChange={sd('receipt_ref')} /></Field>
                <Field label="Fecha de compra" hint="Vacío = fecha del pedido"><input type="date" value={d.purchase_date} onChange={sd('purchase_date')} /></Field>
                <Field label="Garantía hasta"><input type="date" value={d.warranty_until} onChange={sd('warranty_until')} /></Field>
              </div>
            </div>

            <div className="od-card">
              <h4>Documentos</h4>
              <div className="od-docs">
                <div><span>Boleta de compra</span><OrderDoc orderId={o.id} value={d.receipt_url} onChange={(u) => setD({ ...d, receipt_url: u })} /></div>
                {!isMeet && <div><span>Rótulo</span><OrderDoc orderId={o.id} value={d.shalom_label_url} onChange={(u) => setD({ ...d, shalom_label_url: u })} /></div>}
                {!isMeet && <div><span>Ticket</span><OrderDoc orderId={o.id} value={d.shalom_ticket_url} onChange={(u) => setD({ ...d, shalom_ticket_url: u })} /></div>}
              </div>
              <small className="muted">Después de subir un archivo pulsa «Guardar datos».</small>
            </div>

            <div className="od-card">
              <Field label="Nota interna" hint="El cliente no la ve"><textarea value={d.notes} onChange={sd('notes')} /></Field>
            </div>
            <div className="od-save"><button type="button" className="btn primary big" disabled={busy} onClick={saveData}>Guardar datos</button></div>
          </div>
        )}
      </div>
    </Modal>
  )
}

function OrderDoc({ orderId, value, onChange }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async (f) => {
    if (!f) return
    setErr('')
    setBusy(true)
    try { onChange(await uploadOrderFile(f, orderId)) } catch (e) { setErr(e.message || 'No se pudo subir') }
    setBusy(false)
  }
  return (
    <div className="od-doc">
      {value && (
        <a className="od-thumb" href={safeUrl(value) || undefined} target="_blank" rel="noreferrer" aria-label="Abrir archivo">
          {/\.pdf($|\?)/i.test(value) ? <span>PDF</span> : <img src={value} alt="" loading="lazy" />}
        </a>
      )}
      <label className="btn sm">{busy ? 'Subiendo…' : value ? 'Cambiar' : 'Subir imagen o PDF'}
        <input type="file" hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => pick(e.target.files[0])} />
      </label>
      {value && <button type="button" className="btn sm ghost" onClick={() => onChange('')}>Quitar</button>}
      {err && <small className="error">{err}</small>}
    </div>
  )
}

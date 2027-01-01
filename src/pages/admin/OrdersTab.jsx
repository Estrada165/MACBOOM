import { onlyLetters } from '../../lib/input'
import { trackingToCustomer } from '../../lib/waText'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Select from '../../components/ui/Select'
import { supabase } from '../../lib/supabase'
import { ORDER_STATUS, wa } from '../../config'
import { money, dateTime } from '../../lib/format'
import { uploadOrderFile, thumbOf } from '../../lib/images'
import { Search } from 'lucide-react'
import { IMPORT_STEPS, SHIP_STEPS } from '../../config'
import { Field, Modal, StatusPill, friendly, num, ok, slugify, txt } from './ui'

const SELECT =
  'id,code,customer_name,customer_dni,customer_phone,customer_email,status,list_price,agreed_price,pickup_key,' +
  'shalom_order,shalom_serial,shalom_code,shalom_destination,shalom_label_url,shalom_ticket_url,receipt_url,product_serial,receipt_ref,purchase_date,warranty_until,notes,gift_delivered,tracking_token,created_at,' +
  'products(id,title,gifts(name)),' +
  'order_payments(id,amount,paid_at,reference,method_id,payment_methods(label)),' +
  'order_events(id,stage,label,note,attachment,created_at,done,eta),' +
  'price_history(id,old_price,new_price,reason,changed_at)'

const STAGES = [...IMPORT_STEPS, ...SHIP_STEPS, 'Otra etapa…']
const paidOf = (o) => (o.order_payments || []).reduce((s, p) => s + Number(p.amount), 0)
const phoneWa = (p) => {
  const d = String(p || '').replace(/\D/g, '')
  return d.length === 9 ? `51${d}` : d
}

export default function OrdersTab({ flash, methods }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [onlyOpen, setOnlyOpen] = useState(true)
  const [openId, setOpenId] = useState(null)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = ok(await supabase.from('orders').select(SELECT).order('created_at', { ascending: false }))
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
      if (!t) return true
      return [o.code, o.customer_name, o.customer_dni, o.customer_phone, o.products?.title].some((v) => String(v || '').toLowerCase().includes(t))
    })
  }, [orders, q, onlyOpen])

  const open = orders.find((o) => o.id === openId)

  return (
    <>
      <div className="tools">
        <input type="search" placeholder="Buscar por código, cliente, DNI o equipo" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="chk"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Solo abiertos</label>
        <button className="btn primary" onClick={() => setCreating(true)}>+ Nuevo pedido</button>
      </div>

      <div className="glass panel table-wrap">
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
                  <td data-label="Estado"><StatusPill value={o.status} labels={ORDER_STATUS} /></td>
                </tr>
              )
            })}
            {!loading && list.length === 0 && <tr><td colSpan="5" className="muted">No hay pedidos con ese filtro.</td></tr>}
          </tbody>
        </table>
      </div>

      {creating && (
        <NewOrder
          flash={flash}
          onClose={() => setCreating(false)}
          onCreated={async (id) => { setCreating(false); await load(); setOpenId(id) }}
        />
      )}
      {open && <OrderDetail key={open.id} order={open} methods={methods} reload={load} flash={flash} onClose={() => setOpenId(null)} />}
    </>
  )
}

function NewOrder({ flash, onClose, onCreated }) {
  const [products, setProducts] = useState([])
  const [q, setQ] = useState('')
  const [f, setF] = useState({ product_id: '', customer_name: '', customer_dni: '', customer_phone: '', customer_email: '', agreed_price: '', notes: '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    supabase.from('products').select('id,title,price,status,modality,images,categories(name)').eq('status', 'disponible').order('title').then((r) => setProducts(r.data || []))
  }, [])
  const prod = products.find((p) => p.id === f.product_id)
  const [sale, setSale] = useState('auto')
  const isPre = prod?.modality === 'preventa'
  const asSold = sale === 'vendido' || (sale === 'auto' && prod && !isPre)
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
      }
      const data = ok(await supabase.from('orders').insert(row).select('id').single())
      if (asSold) ok(await supabase.from('products').update({ status: 'vendido' }).eq('id', f.product_id))
      flash(asSold ? 'Pedido creado · el equipo quedó como vendido' : 'Pedido creado · el equipo quedó separado')
      onCreated(data.id)
    } catch (err) {
      flash(friendly(err))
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
              <button type="button" className="btn sm" onClick={() => setF({ ...f, product_id: '' })}>Cambiar</button>
            </div>
          ) : (
            <>
              <div className="no-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar equipo: MacBook Air M2, iPad, cargador…" aria-label="Buscar equipo" autoFocus /></div>
              <ul className="no-list" role="listbox" aria-label="Equipos disponibles">
                {found.map((p) => (
                  <li key={p.id}>
                    <button type="button" role="option" aria-selected="false" onClick={() => setF({ ...f, product_id: p.id })}>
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
                  <b>{l}{(isPre ? 'separado' : 'vendido') === k && <em>Recomendado</em>}</b><small>{h}</small>
                </button>
              ))}
            </div>
            <small className="muted">{isPre ? 'Es preventa: por defecto queda separado hasta que llegue.' : 'Es entrega inmediata: por defecto queda vendido.'}</small>
          </section>
        )}

        <section className="no-sec">
          <h4 className="no-h"><span>{prod ? 3 : 2}</span> Cliente</h4>
          <div className="no-grid">
            <Field label="Nombre del cliente"><input required value={f.customer_name} onChange={(e) => setF({ ...f, customer_name: onlyLetters(e.target.value) })} /></Field>
            <Field label="DNI" hint="Lo pide el cliente para ver su seguimiento"><input inputMode="numeric" required pattern="[0-9]{8,12}" value={f.customer_dni} onChange={(e) => setF({ ...f, customer_dni: e.target.value.replace(/\D/g, '') })} /></Field>
            <Field label="Celular / WhatsApp"><input inputMode="tel" value={f.customer_phone} onChange={(e) => setF({ ...f, customer_phone: e.target.value.replace(/[^\d+\s]/g, '') })} /></Field>
            <Field label="Correo" hint="Vincula el pedido a su cuenta"><input type="email" value={f.customer_email} onChange={set('customer_email')} /></Field>
          </div>
        </section>

        <section className="no-sec">
          <h4 className="no-h"><span>{prod ? 4 : 3}</span> Precio y nota</h4>
          <div className="no-grid">
            <Field label="Precio acordado (opcional)" hint={prod ? `Vacío = ${money(prod.price)} del catálogo. No lo cambia.` : 'Vacío = precio del catálogo.'}><input type="number" min="0" step="0.01" value={f.agreed_price} onChange={set('agreed_price')} /></Field>
            <Field label="Nota interna" hint="El cliente no la ve"><input value={f.notes} onChange={set('notes')} /></Field>
          </div>
        </section>

        <footer className="no-foot">
          <div className="no-sum"><small>Total del pedido</small><b>{price != null && prod ? money(price) : '—'}</b></div>
          <button className="btn primary big" disabled={busy || !f.product_id}>{busy ? 'Creando…' : asSold ? 'Crear pedido y marcar vendido' : 'Crear pedido y separar equipo'}</button>
        </footer>
      </form>
    </Modal>
  )
}

function OrderDetail({ order: o, methods, reload, flash, onClose }) {
  const [d, setD] = useState({
    customer_name: o.customer_name || '', customer_dni: o.customer_dni || '', customer_phone: o.customer_phone || '',
    customer_email: o.customer_email || '', shalom_order: o.shalom_order || '', shalom_serial: o.shalom_serial || '',
    pickup_key: o.pickup_key || '', warranty_until: o.warranty_until || '', notes: o.notes || '',
    shalom_code: o.shalom_code || '', shalom_destination: o.shalom_destination || '', shalom_label_url: o.shalom_label_url || '', shalom_ticket_url: o.shalom_ticket_url || '', receipt_url: o.receipt_url || '',
    product_serial: o.product_serial || '', receipt_ref: o.receipt_ref || '', purchase_date: o.purchase_date || '',
  })
  const [pay, setPay] = useState({ amount: '', method_id: '', reference: '' })
  const [price, setPrice] = useState({ value: String(o.agreed_price), reason: '' })
  const [ev, setEv] = useState({ stage: STAGES[0], label: '', note: '', file: null, planned: false, eta: '', at: '' })
  const [busy, setBusy] = useState(false)

  const paid = paidOf(o)
  const left = Math.max(0, Number(o.agreed_price) - paid)
  const link = `${window.location.origin}/seguimiento?t=${o.tracking_token}`
  const events = [...(o.order_events || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))

  const act = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      if (msg) flash(msg)
      await reload()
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
      }).eq('id', o.id))
    }, 'Datos guardados')

  const addPayment = (e) => {
    e.preventDefault()
    return act(async () => {
      ok(await supabase.from('order_payments').insert({
        order_id: o.id, amount: Number(pay.amount), method_id: num(pay.method_id), reference: txt(pay.reference),
      }))
      setPay({ amount: '', method_id: '', reference: '' })
    }, 'Pago registrado')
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

  return (
    <Modal wide title={`Pedido ${o.code}`} onClose={onClose}>
      <div className="sect">
        <div className="row-between">
          <div>
            <h4>{o.products?.title}</h4>
            <small className="muted">Catálogo {money(o.list_price)} · Acordado <b>{money(o.agreed_price)}</b> · Pagado <b>{money(paid)}</b> · Saldo <b>{money(left)}</b></small>
          </div>
          <StatusPill value={o.status} labels={ORDER_STATUS} />
        </div>
        <div className="row">
          <button className="btn sm" onClick={copyLink}>Copiar enlace de seguimiento</button>
          <a className="btn sm wa" href={waHref} target="_blank" rel="noreferrer">Enviar por WhatsApp</a>
        </div>
      </div>

      <div className="sect">
        <h4>Estado del pedido</h4>
        <div className="row">
          <Select value={o.status} disabled={busy} onChange={(e) => act(async () => ok(await supabase.from('orders').update({ status: e.target.value }).eq('id', o.id)), 'Estado actualizado · queda en la línea de tiempo')}>
            {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <small className="muted">Cancelar libera el equipo en el catálogo · Entregado lo marca como vendido.</small>
        </div>
      </div>

      <div className="sect">
        <h4>Pagos</h4>
        <div className="rows">
          {(o.order_payments || []).map((p) => (
            <div className="item" key={p.id}>
              <span><b>{money(p.amount)}</b> · {p.payment_methods?.label || 'Sin medio'}{p.reference ? ` · Op. ${p.reference}` : ''}<small>{dateTime(p.paid_at)}</small></span>
              <button className="btn sm ghost" disabled={busy} onClick={() => confirm('¿Eliminar este pago?') && act(async () => ok(await supabase.from('order_payments').delete().eq('id', p.id)), 'Pago eliminado')}>Eliminar</button>
            </div>
          ))}
          {(o.order_payments || []).length === 0 && <small className="muted">Aún no hay pagos.</small>}
        </div>
        <form className="cols" onSubmit={addPayment}>
          <Field label="Monto (S/)"><input type="number" min="0.01" step="0.01" required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} placeholder={left ? String(left) : ''} /></Field>
          <Field label="Medio">
            <Select value={pay.method_id} onChange={(e) => setPay({ ...pay, method_id: e.target.value })}>
              <option value="">—</option>
              {methods.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </Select>
          </Field>
          <Field label="N.º de operación"><input value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></Field>
          <Field label=" "><button className="btn primary" disabled={busy}>Registrar pago</button></Field>
        </form>
      </div>

      <div className="sect">
        <h4>Precio acordado</h4>
        <form className="cols" onSubmit={(e) => { e.preventDefault(); act(async () => ok(await supabase.rpc('set_agreed_price', { p_order: o.id, p_price: Number(price.value), p_reason: price.reason })), 'Precio actualizado (el catálogo no cambia)') }}>
          <Field label="Nuevo precio (S/)"><input type="number" min="0" step="0.01" required value={price.value} onChange={(e) => setPrice({ ...price, value: e.target.value })} /></Field>
          <Field label="Motivo"><input value={price.reason} onChange={(e) => setPrice({ ...price, reason: e.target.value })} placeholder="Ej. precio del live, descuento" /></Field>
          <Field label=" "><button className="btn" disabled={busy || Number(price.value) === Number(o.agreed_price)}>Cambiar precio</button></Field>
        </form>
        {(o.price_history || []).length > 0 && (
          <small className="muted">
            Historial: {[...o.price_history].sort((a, b) => a.changed_at.localeCompare(b.changed_at)).map((h) => `de ${money(h.old_price)} a ${money(h.new_price)}${h.reason ? ` (${h.reason})` : ''}`).join(' · ')}
          </small>
        )}
      </div>

      {o.gift_delivered !== null && (
        <div className="sect">
          <h4>Regalo</h4>
          <div className="item">
            <span>{o.products?.gifts?.name || 'Regalo'} · {o.gift_delivered ? 'entregado' : 'pendiente de entrega'}</span>
            {!o.gift_delivered && (
              <span className="row">
                <button className="btn sm primary" disabled={busy} onClick={() => act(async () => ok(await supabase.rpc('deliver_gift', { p_order: o.id })), 'Regalo entregado · stock descontado')}>Marcar entregado</button>
                <button className="btn sm warn" disabled={busy} onClick={() => confirm('El cliente dejará de ver este regalo en su pedido. ¿Continuar?') && act(async () => ok(await supabase.from('orders').update({ gift_delivered: null }).eq('id', o.id)), 'Regalo retirado del pedido')}>Sin stock</button>
              </span>
            )}
          </div>
        </div>
      )}

      <div className="sect">
        <h4>Etapas que ve el cliente</h4>
        <div className="rows">
          {events.map((x) => (
            <div className="item" key={x.id}>
              <span><b>{x.label}</b>{x.note ? ` — ${x.note}` : ''}<small>{x.done === false ? `Prevista: ${x.eta || 'sin fecha'}` : dateTime(x.created_at)}{x.attachment && <> · <a href={x.attachment} target="_blank" rel="noreferrer">documento</a></>}</small></span>
              {x.done === false && <button className="btn sm" disabled={busy} onClick={() => act(async () => ok(await supabase.from('order_events').update({ done: true, created_at: new Date().toISOString() }).eq('id', x.id)), 'Etapa marcada como cumplida')}>Ya ocurrió</button>}
              <button className="btn sm ghost" disabled={busy} onClick={() => confirm('¿Quitar esta etapa del seguimiento?') && act(async () => ok(await supabase.from('order_events').delete().eq('id', x.id)), 'Etapa eliminada')}>Quitar</button>
            </div>
          ))}
        </div>
        <form className="sect" onSubmit={addEvent}>
          <div className="cols">
            <Field label="Nueva etapa">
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
            <Field label="Mensaje para el cliente (opcional)"><input value={ev.note} onChange={(e) => setEv({ ...ev, note: e.target.value })} /></Field>
            <Field label="Rótulo o ticket (imagen o PDF)" hint="Se guarda en alta resolución, con zoom nítido"><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setEv({ ...ev, file: e.target.files[0] || null })} /></Field>
          </div>
          <button className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Agregar etapa'}</button>
        </form>
      </div>

      <div className="sect">
        <h4>Datos del cliente, envío y notas</h4>
        <div className="cols">
          <Field label="Nombre"><input value={d.customer_name} onChange={(e) => setD({ ...d, customer_name: onlyLetters(e.target.value) })} /></Field>
          <Field label="DNI"><input inputMode="numeric" value={d.customer_dni} onChange={(e) => setD({ ...d, customer_dni: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="Celular"><input inputMode="tel" value={d.customer_phone} onChange={(e) => setD({ ...d, customer_phone: e.target.value.replace(/[^\d+\s]/g, '') })} /></Field>
          <Field label="Correo"><input type="email" value={d.customer_email} onChange={(e) => setD({ ...d, customer_email: e.target.value })} /></Field>
          <Field label="N.º de orden Shalom"><input value={d.shalom_order} onChange={(e) => setD({ ...d, shalom_order: e.target.value })} /></Field>
          <Field label="Serie Shalom"><input value={d.shalom_serial} onChange={(e) => setD({ ...d, shalom_serial: e.target.value })} /></Field>
          <Field label="Clave de recojo" hint="Se muestra al cliente solo con el pago completo"><input value={d.pickup_key} onChange={(e) => setD({ ...d, pickup_key: e.target.value })} /></Field>
          <Field label="Garantía hasta"><input type="date" value={d.warranty_until} onChange={(e) => setD({ ...d, warranty_until: e.target.value })} /></Field>
          <Field label="Código Shalom"><input value={d.shalom_code} onChange={(e) => setD({ ...d, shalom_code: e.target.value })} /></Field>
          <Field label="Destino Shalom" hint="Ej. SHALOM PIURA / PIURA / 26 DE OCTUBRE"><input value={d.shalom_destination} onChange={(e) => setD({ ...d, shalom_destination: e.target.value })} /></Field>
        </div>
        <h4 style={{ marginTop: '1rem' }}>Para el certificado de garantía</h4>
        <div className="cols">
          <Field label="N.º de serie del equipo"><input value={d.product_serial} onChange={(e) => setD({ ...d, product_serial: e.target.value })} /></Field>
          <Field label="Comprobante" hint="Ej. Boleta EB01-10"><input value={d.receipt_ref} onChange={(e) => setD({ ...d, receipt_ref: e.target.value })} /></Field>
          <Field label="Fecha de compra" hint="Si lo dejas vacío se usa la fecha del pedido"><input type="date" value={d.purchase_date} onChange={(e) => setD({ ...d, purchase_date: e.target.value })} /></Field>
        </div>
        <h4 style={{ marginTop: '1rem' }}>Boleta, rótulo y ticket de Shalom</h4>
        <div className="cols">
          <Field label="Boleta de compra"><OrderDoc orderId={o.id} value={d.receipt_url} onChange={(u) => setD({ ...d, receipt_url: u })} /></Field>
          <Field label="Rótulo"><OrderDoc orderId={o.id} value={d.shalom_label_url} onChange={(u) => setD({ ...d, shalom_label_url: u })} /></Field>
          <Field label="Ticket"><OrderDoc orderId={o.id} value={d.shalom_ticket_url} onChange={(u) => setD({ ...d, shalom_ticket_url: u })} /></Field>
        </div>
        <small className="muted">Después de subir un archivo pulsa «Guardar datos».</small>
        <Field label="Nota interna (el cliente no la ve)"><textarea value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} /></Field>
        <button className="btn primary" disabled={busy} onClick={saveData}>Guardar datos</button>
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
    <div className="row" style={{ margin: 0 }}>
      {value && <a className="link" href={value} target="_blank" rel="noreferrer">Ver archivo</a>}
      <label className="btn sm">{busy ? 'Subiendo…' : value ? 'Cambiar' : 'Subir imagen o PDF'}
        <input type="file" hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => pick(e.target.files[0])} />
      </label>
      {value && <button type="button" className="btn sm ghost" onClick={() => onChange('')}>Quitar</button>}
      {err && <small className="error">{err}</small>}
    </div>
  )
}

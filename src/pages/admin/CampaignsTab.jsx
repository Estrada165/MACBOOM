import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarClock, Pause, Play, Plus, Search, Trash2 } from 'lucide-react'
import Select from '../../components/ui/Select'
import { supabase } from '../../lib/supabase'
import { money } from '../../lib/format'
import { Field, Modal, friendly, ok, txt } from './ui'

const pad = (n) => String(n).padStart(2, '0')
const toLocal = (iso) => {
  const d = iso ? new Date(iso) : new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const when = (iso) => new Date(iso).toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function state(c, now = Date.now()) {
  if (!c.active) return ['paused', 'Pausada']
  if (new Date(c.starts_at) > now) return ['soon', 'Programada']
  if (new Date(c.ends_at) <= now) return ['done', 'Terminada']
  return ['live', 'En curso']
}

const blank = () => {
  const s = new Date(); const e = new Date(Date.now() + 7 * 864e5); e.setHours(23, 59, 0, 0)
  return { name: '', label: '', starts_at: toLocal(s), ends_at: toLocal(e), mode: 'todos', percent: 10, active: true, items: {} }
}

export default function CampaignsTab({ flash }) {
  const [list, setList] = useState([])
  const [products, setProducts] = useState([])
  const [edit, setEdit] = useState(null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)

  const load = useCallback(async () => {
    const [c, p] = await Promise.all([
      supabase.from('campaigns').select('*, items:campaign_items(product_id,promo_price)').order('starts_at', { ascending: false }),
      supabase.from('products').select('id,code,title,price,status').neq('status', 'oculto').order('title'),
    ])
    if (c.error) setMissing(true)
    setList(c.data || [])
    setProducts(p.data || [])
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const toggle = async (c) => {
    try { ok(await supabase.from('campaigns').update({ active: !c.active }).eq('id', c.id)); flash(c.active ? 'Campaña pausada' : 'Campaña activada'); load() } catch (e) { flash(friendly(e)) }
  }
  const remove = async (c) => {
    if (!window.confirm(`¿Borrar la campaña “${c.name}”? Los precios vuelven al normal.`)) return
    try { ok(await supabase.from('campaigns').delete().eq('id', c.id)); flash('Campaña borrada'); load() } catch (e) { flash(friendly(e)) }
  }
  const open = (c) => setEdit(c ? { ...c, label: c.label || '', percent: c.percent ?? '', starts_at: toLocal(c.starts_at), ends_at: toLocal(c.ends_at), items: Object.fromEntries((c.items || []).map((i) => [i.product_id, i.promo_price ?? ''])) } : blank())

  if (missing)
    return <section className="glass panel"><h2>Ofertas</h2><p className="notice">Falta ejecutar el SQL <code>008_ofertas.sql</code> en Supabase para activar las campañas.</p></section>

  return (
    <>
      <div className="row-between camp-head">
        <div>
          <h2>Ofertas y campañas</h2>
          <p className="muted">Black Friday, Navidad, Fiestas Patrias… Eliges fechas y la web enciende y apaga el descuento sola.</p>
        </div>
        <button className="btn primary" onClick={() => open(null)}><Plus size={16} /> Nueva<span className="hide-sm"> campaña</span></button>
      </div>

      <div className="camp-list">
        {loading && <div className="skeleton tall" />}
        {!loading && list.length === 0 && <p className="notice">Todavía no hay campañas. Crea la primera con “Nueva”.</p>}
        {list.map((c) => {
          const [k, label] = state(c)
          const n = c.mode === 'todos' ? 'Todos los equipos' : `${c.items?.length || 0} equipo${c.items?.length === 1 ? '' : 's'}`
          return (
            <article className={`camp camp-${k}`} key={c.id}>
              <div className="camp-main">
                <span className={`camp-state ${k}`}>{label}</span>
                <h3>{c.name}</h3>
                <p><CalendarClock size={14} /> {when(c.starts_at)} → {when(c.ends_at)}</p>
              </div>
              <div className="camp-meta"><b>{c.percent ? `${Number(c.percent)} %` : 'Precio manual'}</b><small>{n}</small></div>
              <div className="camp-act">
                <button className="btn sm camp-edit" onClick={() => open(c)}>Editar</button>
                <button className="icon-btn bordered" onClick={() => toggle(c)} aria-label={c.active ? 'Pausar' : 'Activar'} title={c.active ? 'Pausar' : 'Activar'}>{c.active ? <Pause size={16} /> : <Play size={16} />}</button>
                <button className="icon-btn bordered" onClick={() => remove(c)} aria-label="Borrar" title="Borrar"><Trash2 size={16} /></button>
              </div>
            </article>
          )
        })}
      </div>
      {edit && <CampaignForm initial={edit} products={products} flash={flash} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load() }} />}
    </>
  )
}

function CampaignForm({ initial, products, flash, onClose, onSaved }) {
  const [f, setF] = useState(initial)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const picked = (id) => Object.prototype.hasOwnProperty.call(f.items, id)
  const togglePick = (id) => { const it = { ...f.items }; picked(id) ? delete it[id] : (it[id] = ''); setF({ ...f, items: it }) }
  const setPrice = (id, v) => setF({ ...f, items: { ...f.items, [id]: v } })
  const avail = useMemo(() => products.filter((p) => p.status === 'disponible'), [products])
  const [q, setQ] = useState('')
  const shown = useMemo(() => avail.filter((p) => !q.trim() || p.title.toLowerCase().includes(q.trim().toLowerCase())), [avail, q])

  const preview = (p) => {
    const manual = f.items[p.id]
    if (manual !== '' && manual != null) return Number(manual)
    if (f.percent) return Math.round(p.price * (1 - Number(f.percent) / 100))
    return null
  }

  const save = async (e) => {
    e.preventDefault()
    const s = new Date(f.starts_at), en = new Date(f.ends_at)
    if (!(en > s)) return flash('La fecha de fin debe ser posterior al inicio')
    if (f.mode === 'elegidos' && Object.keys(f.items).length === 0) return flash('Elige al menos un equipo')
    if (!f.percent && !Object.values(f.items).some((v) => v !== '')) return flash('Indica un porcentaje o un precio de oferta')
    setBusy(true)
    try {
      const row = { name: f.name.trim(), label: txt(f.label), starts_at: s.toISOString(), ends_at: en.toISOString(), mode: f.mode, percent: f.percent ? Number(f.percent) : null, active: f.active }
      const saved = f.id
        ? ok(await supabase.from('campaigns').update(row).eq('id', f.id).select().single())
        : ok(await supabase.from('campaigns').insert(row).select().single())
      ok(await supabase.from('campaign_items').delete().eq('campaign_id', saved.id))
      const items = Object.entries(f.items).map(([product_id, v]) => ({ campaign_id: saved.id, product_id, promo_price: v === '' ? null : Number(v) }))
      if (items.length) ok(await supabase.from('campaign_items').insert(items))
      flash('Campaña guardada')
      onSaved()
    } catch (err) {
      flash(friendly(err))
    }
    setBusy(false)
  }

  return (
    <Modal wide className="dlg-camp" title={f.id ? 'Editar campaña' : 'Nueva campaña'} subtitle="El precio normal no se toca: al terminar la campaña todo vuelve solo." onClose={onClose}
      footer={<><button type="button" className="btn" onClick={onClose}>Cancelar</button><button form="camp-form" className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar campaña'}</button></>}>
      <form id="camp-form" className="camp-form" onSubmit={save}>
        <section className="cmf-sec">
          <h4>Nombre</h4>
          <div className="cmf-cols">
            <Field label="Nombre interno"><input required value={f.name} onChange={set('name')} placeholder="Black Friday 2027" /></Field>
            <Field label="Etiqueta en la web" hint="Lo que ve el cliente. Vacía = se usa el nombre."><input value={f.label} onChange={set('label')} placeholder="Black Friday" /></Field>
          </div>
        </section>
        <section className="cmf-sec">
          <h4>Fechas</h4>
          <div className="cmf-cols">
            <Field label="Empieza"><input required type="datetime-local" value={f.starts_at} onChange={set('starts_at')} /></Field>
            <Field label="Termina"><input required type="datetime-local" value={f.ends_at} onChange={set('ends_at')} /></Field>
          </div>
        </section>
        <section className="cmf-sec">
          <h4>Descuento</h4>
          <div className="cmf-cols">
            <Field label="Se aplica a">
              <Select value={f.mode} onChange={set('mode')}>
                <option value="todos">Todos los equipos disponibles</option>
                <option value="elegidos">Solo los que elija</option>
              </Select>
            </Field>
            <Field label="Descuento (%)" hint="Automático. Vacío si solo pondrás precios manuales."><input type="number" min="1" max="90" step="0.5" value={f.percent} onChange={set('percent')} placeholder="Ej. 10" /></Field>
          </div>
          <button type="button" className={`adm-switch ${f.active ? 'on' : ''}`} role="switch" aria-checked={f.active} onClick={() => setF({ ...f, active: !f.active })}><i /><span>{f.active ? 'Campaña activa' : 'Campaña pausada'}</span></button>
        </section>
        <section className="cmf-sec">
          <div className="cmf-h"><h4>{f.mode === 'todos' ? 'Precios manuales (opcional)' : 'Equipos en la campaña'}</h4>{f.mode === 'elegidos' && <em>{Object.keys(f.items).length} elegidos</em>}</div>
          <p className="muted">{f.mode === 'todos' ? 'Todos llevan el porcentaje. Para un precio distinto en uno, márcalo y escribe su oferta.' : 'Marca los equipos. Sin precio manual usan el porcentaje.'}</p>
          {avail.length > 6 && <label className="cmf-q"><Search size={16} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar equipo" aria-label="Buscar equipo" /></label>}
          <div className="camp-prods">
            {shown.map((p) => {
              const on = picked(p.id)
              const pv = on || f.mode === 'todos' ? preview(p) : null
              return (
                <div key={p.id} className={`cp ${on ? 'on' : ''}`}>
                  <label className="cp-l"><input type="checkbox" checked={on} onChange={() => togglePick(p.id)} /> <span><b>{p.title.split('|')[0].trim()}</b><small>{p.title.split('|').slice(1).join(' · ').trim()}</small></span></label>
                  <span className="cp-price"><s>{money(p.price)}</s>{pv != null && <b>{money(pv)}</b>}</span>
                  {on && <input type="number" min="0" step="1" value={f.items[p.id]} onChange={(e) => setPrice(p.id, e.target.value)} placeholder="Precio oferta" aria-label="Precio de oferta manual" />}
                </div>
              )
            })}
            {avail.length === 0 && <p className="muted">No hay equipos disponibles.</p>}
            {avail.length > 0 && shown.length === 0 && <p className="muted">Ningún equipo coincide.</p>}
          </div>
        </section>
      </form>
    </Modal>
  )
}

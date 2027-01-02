import { useCallback, useEffect, useMemo, useState } from 'react'
import Select from '../../components/ui/Select'
import { X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { CONDITIONS, MODALITIES } from '../../config'
import { money } from '../../lib/format'
import { Field, Modal, PhotoList, SizeGuide, StatusPill, friendly, num, ok, slugify, txt } from './ui'

const KIND_DEFAULTS = ['Cargador', 'Mouse', 'Funda']
const STATUS = { disponible: 'Disponible', separado: 'Separado', vendido: 'Vendido', oculto: 'Oculto' }
const SPEC_HINTS = ['Pantalla', 'Resolución', 'Procesador', 'Memoria', 'Almacenamiento', 'Puertos', 'Conectividad', 'Año']

const blank = () => ({
  title: '', code: 'EQ-' + Date.now().toString(36).toUpperCase(), slug: '', category_id: '', modality: 'inmediata', condition: 'excelente',
  price: '', price_includes_igv: true, issues_receipt: true, description: '', specs: [['', '']], images: [], tag_ids: [],
  battery_health: '', battery_cycles: '', eta_date: '', reserve_pct: 30, gift_id: '', status: 'disponible', location: 'Tienda física (Ica)',
})

const fromRow = (p) => ({
  ...blank(), ...p,
  category_id: p.category_id ?? '', gift_id: p.gift_id ?? '', condition: p.condition ?? '', price: p.price ?? '',
  battery_health: p.battery_health ?? '', battery_cycles: p.battery_cycles ?? '', eta_date: p.eta_date ?? '', description: p.description ?? '',
  specs: Object.entries(p.specs || {}).length ? Object.entries(p.specs) : [['', '']], images: p.images || [], tag_ids: p.tag_ids || [],
})

export default function ProductsTab({ flash, categories, gifts, tags = [] }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState(null)
  const [cat, setCat] = useState('all')
  const [st, setSt] = useState('all')
  const [mod, setMod] = useState('all')
  const [kind, setKind] = useState('all')

  const load = useCallback(async () => {
    try {
      setRows(ok(await supabase.from('products').select('*, categories(name)').order('created_at', { ascending: false })) || [])
    } catch (e) {
      flash(friendly(e))
    }
    setLoading(false)
  }, [flash])
  useEffect(() => { load() }, [load])

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return rows.filter((p) =>
      (!t || [p.title, p.code].some((v) => String(v || '').toLowerCase().includes(t))) &&
      (cat === 'all' || String(p.category_id) === cat) && (kind === 'all' || p.kind === kind) && (st === 'all' || p.status === st) && (mod === 'all' || p.modality === mod))
  }, [rows, q, cat, st, mod, kind])
  const countBy = (fn) => rows.filter(fn).length
  const kinds = useMemo(() => [...new Set([...KIND_DEFAULTS, ...rows.map((p) => p.kind).filter(Boolean)])], [rows])
  const isAcc = (id) => /accesorio/i.test(categories.find((c) => c.id === id)?.name || '')

  return (
    <>
      <div className="tools tools-eq">
        <input type="search" placeholder="Buscar equipo o código" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" onClick={() => setEdit(blank())}>+ Nuevo<span className="hide-sm"> equipo</span></button>
      </div>
      <div className="st-strip" role="group" aria-label="Resumen por estado">
        {[['all', 'Todos', rows.length], ...Object.entries(STATUS).map(([k, l]) => [k, l, countBy((p) => p.status === k)])].map(([k, l, n]) => (
          <button type="button" key={k} className={`st-box s-${k} ${st === k ? 'on' : ''}`} aria-pressed={st === k} onClick={() => setSt(st === k ? 'all' : k)}>
            <b>{n}</b><span>{l}</span>
          </button>
        ))}
      </div>
      <div className="flt" role="group" aria-label="Filtrar por categoría">
        <button type="button" className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => { setCat('all'); setKind('all') }}>Todas <em>{rows.length}</em></button>
        {categories.map((c) => <button type="button" key={c.id} className={`chip ${cat === String(c.id) ? 'on' : ''}`} onClick={() => { setCat(String(c.id)); setKind('all') }}>{c.name} <em>{countBy((p) => p.category_id === c.id)}</em></button>)}
      </div>
      {cat !== 'all' && isAcc(Number(cat)) && (
        <div className="flt flt-kind" role="group" aria-label="Filtrar por tipo de accesorio">
          <button type="button" className={`chip ${kind === 'all' ? 'on' : ''}`} onClick={() => setKind('all')}>Todos los tipos</button>
          {kinds.map((k) => <button type="button" key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{k} <em>{countBy((p) => p.category_id === Number(cat) && p.kind === k)}</em></button>)}
        </div>
      )}
      <div className="flt flt2">
        <label className="flt-st">Estado
          <Select value={st} onChange={(e) => setSt(e.target.value)}>
            <option value="all">Todos</option>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v} ({countBy((p) => p.status === k)})</option>)}
          </Select>
        </label>
        <label className="flt-mod">Modalidad
          <Select value={mod} onChange={(e) => setMod(e.target.value)}>
            <option value="all">Todas</option>
            {Object.entries(MODALITIES).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}
          </Select>
        </label>
        {(cat !== 'all' || st !== 'all' || mod !== 'all' || q) && <button type="button" className="btn sm ghost" onClick={() => { setCat('all'); setSt('all'); setMod('all'); setQ('') }}>Limpiar filtros</button>}
        <span className="muted flt-n">{list.length} de {rows.length} equipos</span>
      </div>
      <div className="glass panel table-wrap">
        <table className="table adm-tbl">
          <thead><tr><th>Equipo</th><th>Categoría</th><th>Modalidad</th><th>Precio</th><th>Fotos</th><th>Estado</th></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="click" onClick={() => setEdit(fromRow(p))}>
                <td data-label="Equipo" className="c-main"><b>{p.title}</b><small className="muted" style={{ display: 'block' }}>{p.code}</small></td>
                <td data-label="Categoría">{p.categories?.name}</td>
                <td data-label="Modalidad">{MODALITIES[p.modality]?.short}</td>
                <td data-label="Precio" className="num">{money(p.price)}</td>
                <td data-label="Fotos">{p.images?.length || <span className="muted">Sin fotos</span>}</td>
                <td data-label="Estado"><StatusPill value={p.status} labels={STATUS} /></td>
              </tr>
            ))}
            {!loading && list.length === 0 && <tr><td colSpan="6" className="muted">{rows.length ? "Ningún equipo coincide con estos filtros." : "Todavía no hay equipos. Crea el primero con “Nuevo equipo”."}</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && <ProductForm initial={edit} kinds={kinds} categories={categories} gifts={gifts} tags={tags} flash={flash} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load() }} />}
    </>
  )
}

function ProductForm({ initial, kinds = [], categories, gifts, tags = [], flash, onClose, onSaved }) {
  const [f, setF] = useState(initial)
  const [busy, setBusy] = useState(false)
  const isNew = !initial.id
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setSpec = (i, j, v) => setF({ ...f, specs: f.specs.map((r, k) => (k === i ? (j === 0 ? [v, r[1]] : [r[0], v]) : r)) })

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    const specs = Object.fromEntries(f.specs.filter(([k, v]) => k.trim() && String(v).trim()).map(([k, v]) => [k.trim(), String(v).trim()]))
    const row = {
      title: f.title.trim(), code: f.code.trim(), category_id: num(f.category_id), modality: f.modality,
      condition: f.condition || null, price: Number(f.price), price_includes_igv: f.price_includes_igv, issues_receipt: f.issues_receipt,
      description: txt(f.description), specs, images: f.images, battery_health: num(f.battery_health), battery_cycles: num(f.battery_cycles),
      eta_date: f.modality === 'preventa' && f.eta_date ? f.eta_date : null, reserve_pct: Number(f.reserve_pct) || 0,
      ...(tags.length || f.tag_ids?.length ? { tag_ids: f.tag_ids || [] } : {}),
      ...(f.kind || 'kind' in initial ? { kind: txt(f.kind) } : {}),
      gift_id: num(f.gift_id), status: f.status, location: f.location.trim() || 'Tienda física (Ica)',
    }
    try {
      if (isNew) {
        const slug = slugify(f.title) || 'equipo'
        let res = await supabase.from('products').insert({ ...row, slug })
        if (res.error?.code === '23505' && /slug/.test(res.error.message)) {
          res = await supabase.from('products').insert({ ...row, slug: `${slug}-${Math.random().toString(36).slice(2, 6)}` })
        }
        ok(res)
      } else {
        ok(await supabase.from('products').update(row).eq('id', initial.id))
      }
      flash(isNew ? 'Equipo creado' : 'Equipo actualizado')
      onSaved()
    } catch (err) {
      flash(friendly(err))
      setBusy(false)
    }
  }

  const isAccCat = /accesorio/i.test(categories.find((c) => String(c.id) === String(f.category_id))?.name || '')
  const footer = (
    <>
      <button type="button" className="btn" onClick={onClose}>Cancelar</button>
      <button type="submit" form="prod-form" className="btn primary" disabled={busy}>{busy ? 'Guardando…' : isNew ? 'Crear equipo' : 'Guardar cambios'}</button>
    </>
  )

  return (
    <Modal xl className="dlg-prod" title={isNew ? 'Nuevo equipo' : 'Editar equipo'} subtitle={isNew ? 'Sube las fotos y completa lo básico. Luego puedes ajustarlo.' : f.code} onClose={onClose} footer={footer}>
      <form id="prod-form" className="prod-form" onSubmit={save}>
        <div className="pf-side">
          <section className="sect sp-photos">
            <h4>Fotos <small>{f.images.length ? `${f.images.length} subida${f.images.length === 1 ? '' : 's'}` : 'La primera es la portada'}</small></h4>
            <PhotoList value={f.images} onChange={(images) => setF({ ...f, images })} />
            <p className="pf-tip">Arrastra una foto para cambiar su orden. En el celular, mantenla presionada.</p>
            <details className="pf-guide">
              <summary>Medidas y consejos para las fotos</summary>
              <SizeGuide spec={{ w: 1600, h: 1600, min: 1000, note: 'Cuadrada (1:1). Equipo al centro, ocupando ~60% del ancho, con fondo liso: así se ve completo en el catálogo de PC y de celular (donde se recorta a los lados).' }} />
              <p className="pf-tip">Súbelas en buena resolución: se guarda el original para el zoom y una miniatura liviana para el catálogo.</p>
            </details>
          </section>
        </div>

        <div className="pf-main">
          <section className="sect sp-main">
            <h4>Información</h4>
            <Field label="Nombre del equipo"><input required value={f.title} onChange={set('title')} placeholder="MacBook Air M1 | 512GB | 16GB RAM | 13 pulgadas" /></Field>
            <div className="cols">
              <Field label="Categoría">
                <Select required value={f.category_id} onChange={set('category_id')}>
                  <option value="">Elige…</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Modalidad">
                <Select value={f.modality} onChange={set('modality')}>
                  {Object.entries(MODALITIES).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}
                </Select>
              </Field>
              {isAccCat && (
                <Field label="Tipo de accesorio" hint="Cargador, mouse, funda… o uno nuevo" className="span-all">
                  <input list="kinds-list" value={f.kind || ''} onChange={set('kind')} placeholder="Ej. Cargador" />
                  <datalist id="kinds-list">{kinds.map((k) => <option key={k} value={k} />)}</datalist>
                </Field>
              )}
              <Field label="Estado del equipo">
                <Select value={f.condition} onChange={set('condition')}>
                  <option value="">Sin indicar</option>
                  {Object.entries(CONDITIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
              <Field label="Regalo incluido" hint="Solo se anuncia si hay stock">
                <Select value={f.gift_id} onChange={set('gift_id')}>
                  <option value="">Sin regalo</option>
                  {gifts.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.stock})</option>)}
                </Select>
              </Field>
            </div>
          </section>

          <section className="sect sp-price">
            <h4>Precio y publicación</h4>
            <div className="cols">
              <Field label="Precio (S/)"><input required type="number" inputMode="decimal" min="0" step="0.01" value={f.price} onChange={set('price')} /></Field>
              <Field label="Visibilidad">
                <Select value={f.status} onChange={set('status')}>
                  {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
              <Field label="Código"><input required value={f.code} onChange={set('code')} /></Field>
              <Field label="Ubicación"><input value={f.location} onChange={set('location')} /></Field>
            </div>
            <div className="pf-checks">
              <label className="chk"><input type="checkbox" checked={f.issues_receipt} onChange={set('issues_receipt')} /> Incluye boleta o factura</label>
              <label className="chk"><input type="checkbox" checked={f.price_includes_igv} onChange={set('price_includes_igv')} /> El precio incluye IGV</label>
            </div>
            {tags.length > 0 && (
              <Field label="Etiquetas" hint="Se muestran sobre la foto del equipo. Créalas en Ajustes.">
                <div className="tag-pick">
                  {tags.map((t) => {
                    const on = (f.tag_ids || []).includes(t.id)
                    return (
                      <button type="button" key={t.id} className={`tag c-${t.color} ${on ? 'on' : ''}`} aria-pressed={on}
                        onClick={() => setF({ ...f, tag_ids: on ? f.tag_ids.filter((x) => x !== t.id) : [...(f.tag_ids || []), t.id] })}>{t.name}</button>
                    )
                  })}
                </div>
              </Field>
            )}
          </section>

          {f.modality === 'preventa' && (
            <section className="sect sp-pre">
              <h4>Preventa</h4>
              <div className="cols">
                <Field label="Llegada referencial"><input type="date" value={f.eta_date} onChange={set('eta_date')} /></Field>
                <Field label="Reserva (%)"><input type="number" inputMode="numeric" min="0" max="100" value={f.reserve_pct} onChange={set('reserve_pct')} /></Field>
              </div>
            </section>
          )}

          <section className="sect sp-bat">
            <h4>Batería</h4>
            <div className="cols">
              <Field label="Salud (%)"><input type="number" inputMode="numeric" min="0" max="100" value={f.battery_health} onChange={set('battery_health')} /></Field>
              <Field label="Ciclos"><input type="number" inputMode="numeric" min="0" value={f.battery_cycles} onChange={set('battery_cycles')} /></Field>
            </div>
          </section>

          <section className="sect sp-desc">
            <h4>Descripción</h4>
            <Field label=""><textarea value={f.description} onChange={set('description')} placeholder="Estado real, accesorios incluidos, detalles a destacar…" /></Field>
          </section>

          <section className="sect sp-specs">
            <h4>Especificaciones</h4>
            <datalist id="spec-hints">{SPEC_HINTS.map((h) => <option key={h} value={h} />)}</datalist>
            {f.specs.map(([k, v], i) => (
              <div className="kv-edit" key={i}>
                <input list="spec-hints" placeholder="Pantalla" value={k} onChange={(e) => setSpec(i, 0, e.target.value)} />
                <input placeholder='13.3" Retina' value={v} onChange={(e) => setSpec(i, 1, e.target.value)} />
                <button type="button" className="btn sm ghost" onClick={() => setF({ ...f, specs: f.specs.filter((_, n) => n !== i) })} aria-label="Quitar dato"><X size={15} /></button>
              </div>
            ))}
            <button type="button" className="btn sm" onClick={() => setF({ ...f, specs: [...f.specs, ['', '']] })}>+ Agregar dato</button>
          </section>
        </div>
      </form>
    </Modal>
  )
}

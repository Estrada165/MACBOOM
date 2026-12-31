import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useSite } from '../../lib/site'
import { DEFAULT_CHECKS, DEFAULT_INCLUDES, DEFAULT_PAYSTEPS, DEFAULT_WARRANTY, ICONS, KIND_LABEL, checksFor, condFor, payStepsFor } from '../../lib/templates'
import { friendly, ok } from './ui'

const save = async (key, value) => ok(await supabase.from('site_settings').upsert({ key, value }))

export default function ContentTab({ flash }) {
  const { s, refresh } = useSite()
  const [kind, setKind] = useState('laptop')
  const [lists, setLists] = useState(() => Object.fromEntries(Object.keys(KIND_LABEL).map((k) => [k, checksFor(k, s)])))
  const [pick, setPick] = useState(null)
  const [busy, setBusy] = useState(false)
  const examples = s.show_examples !== '0'
  const [cond, setCond] = useState(() => condFor(s))
  const [pays, setPays] = useState(() => payStepsFor(s))
  const [pickC, setPickC] = useState(null)
  const [busyC, setBusyC] = useState(false)
  useEffect(() => { setCond(condFor(s)); setPays(payStepsFor(s)) }, [s.tpl_cond, s.tpl_pay])
  const mv = (arr, set, i, dd) => { const n = [...arr]; const j = i + dd; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set(n) }
  const persistCP = async () => {
    setBusyC(true)
    try {
      await save('tpl_cond', JSON.stringify({ warranty: cond.warranty.trim() || DEFAULT_WARRANTY, includes: cond.includes.filter((x) => x.t?.trim()).map((x) => ({ i: x.i, t: x.t.trim() })) }))
      await save('tpl_pay', JSON.stringify(pays.filter((x) => x.t?.trim()).map((x) => ({ t: x.t.trim(), d: (x.d || '').trim() }))))
      await refresh(); flash('Condiciones y pagos guardados. Ya se ven en la tienda')
    } catch (e) { flash(friendly(e)) }
    setBusyC(false)
  }

  useEffect(() => { setLists(Object.fromEntries(Object.keys(KIND_LABEL).map((k) => [k, checksFor(k, s)]))) }, [s.tpl_checks])

  const list = lists[kind]
  const edit = (next) => setLists({ ...lists, [kind]: next })
  const upd = (i, patch) => edit(list.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  const move = (i, d) => { const n = [...list]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; edit(n) }

  const persist = async () => {
    setBusy(true)
    try {
      const clean = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.filter((x) => x.t?.trim()).map((x) => ({ i: x.i, t: x.t.trim() }))]))
      await save('tpl_checks', JSON.stringify(clean))
      await refresh()
      flash('Plantilla guardada. Ya se ve en la tienda')
    } catch (e) { flash(friendly(e)) }
    setBusy(false)
  }
  const toggleExamples = async () => {
    try { await save('show_examples', examples ? '0' : '1'); await refresh(); flash(examples ? 'Ejemplos ocultos en la tienda' : 'Ejemplos visibles en la tienda') } catch (e) { flash(friendly(e)) }
  }

  return (
    <>
      <section className="adm-box">
        <div className="adm-box-h"><div><h2>Qué revisamos</h2><p>Lo que ve el cliente en la pestaña “Qué revisamos” de cada equipo. Elige el tipo de producto y edita su lista.</p></div></div>
        <div className="pills adm-seg" role="tablist" aria-label="Tipo de producto">
          {Object.entries(KIND_LABEL).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={kind === k} className={`pill ${kind === k ? 'on' : ''}`} onClick={() => (setKind(k), setPick(null))}>{l}</button>)}
        </div>
        <ul className="adm-tpl">
          {list.map((x, i) => {
            const Ic = ICONS[x.i] || ICONS.check
            return (
              <li key={i}>
                <div className="adm-tpl-row">
                  <button type="button" className={`adm-ic ${pick === i ? 'on' : ''}`} onClick={() => setPick(pick === i ? null : i)} aria-label="Cambiar ícono" aria-expanded={pick === i}><Ic size={18} /></button>
                  <input value={x.t} onChange={(e) => upd(i, { t: e.target.value })} aria-label={`Texto ${i + 1}`} placeholder="Qué se revisa…" maxLength={120} />
                  <button type="button" className="adm-mini" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir"><ArrowUp size={15} /></button>
                  <button type="button" className="adm-mini" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Bajar"><ArrowDown size={15} /></button>
                  <button type="button" className="adm-mini danger" onClick={() => edit(list.filter((_, k) => k !== i))} aria-label="Quitar"><Trash2 size={15} /></button>
                </div>
                {pick === i && (
                  <div className="adm-icons" role="listbox" aria-label="Elegir ícono">
                    {Object.entries(ICONS).map(([k, I]) => <button key={k} type="button" role="option" aria-selected={x.i === k} className={x.i === k ? 'on' : ''} onClick={() => (upd(i, { i: k }), setPick(null))} title={k}><I size={18} /></button>)}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <div className="row adm-actions">
          <button type="button" className="btn sm" onClick={() => edit([...list, { i: 'check', t: '' }])}><Plus size={15} /> Agregar línea</button>
          <button type="button" className="btn sm ghost" onClick={() => edit(DEFAULT_CHECKS[kind])}><RotateCcw size={15} /> Volver a la plantilla de fábrica</button>
          <button type="button" className="btn primary" disabled={busy} onClick={persist}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      </section>

      <section className="adm-box">
        <div className="adm-box-h"><div><h2>Condiciones de compra</h2><p>Lo que ve el cliente en la pestaña “Condiciones” de cada equipo.</p></div></div>
        <label className="fld"><span>Texto de garantía</span><input value={cond.warranty} onChange={(e) => setCond({ ...cond, warranty: e.target.value })} maxLength={120} /></label>
        <div className="fld"><span>Qué incluye la compra</span></div>
        <ul className="adm-tpl">
          {cond.includes.map((x, i) => {
            const Ic = ICONS[x.i] || ICONS.check
            const set = (inc) => setCond({ ...cond, includes: inc })
            return (
              <li key={i}>
                <div className="adm-tpl-row">
                  <button type="button" className={`adm-ic ${pickC === i ? 'on' : ''}`} onClick={() => setPickC(pickC === i ? null : i)} aria-label="Cambiar ícono" aria-expanded={pickC === i}><Ic size={18} /></button>
                  <input value={x.t} onChange={(e) => set(cond.includes.map((y, k) => (k === i ? { ...y, t: e.target.value } : y)))} aria-label={`Incluye ${i + 1}`} maxLength={120} />
                  <button type="button" className="adm-mini" onClick={() => mv(cond.includes, set, i, -1)} disabled={i === 0} aria-label="Subir"><ArrowUp size={15} /></button>
                  <button type="button" className="adm-mini" onClick={() => mv(cond.includes, set, i, 1)} disabled={i === cond.includes.length - 1} aria-label="Bajar"><ArrowDown size={15} /></button>
                  <button type="button" className="adm-mini danger" onClick={() => set(cond.includes.filter((_, k) => k !== i))} aria-label="Quitar"><Trash2 size={15} /></button>
                </div>
                {pickC === i && (
                  <div className="adm-icons" role="listbox" aria-label="Elegir ícono">
                    {Object.entries(ICONS).map(([k, I]) => <button key={k} type="button" role="option" aria-selected={x.i === k} className={x.i === k ? 'on' : ''} onClick={() => (set(cond.includes.map((y, n) => (n === i ? { ...y, i: k } : y))), setPickC(null))} title={k}><I size={18} /></button>)}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <div className="row adm-actions">
          <button type="button" className="btn sm" onClick={() => setCond({ ...cond, includes: [...cond.includes, { i: 'check', t: '' }] })}><Plus size={15} /> Agregar línea</button>
          <button type="button" className="btn sm ghost" onClick={() => setCond({ warranty: DEFAULT_WARRANTY, includes: DEFAULT_INCLUDES })}><RotateCcw size={15} /> Plantilla de fábrica</button>
        </div>
      </section>

      <section className="adm-box">
        <div className="adm-box-h"><div><h2>Cómo se paga</h2><p>Los pasos que ve el cliente en la pestaña “Pagos”. Los medios de pago (Yape, Plin, etc.) se editan en Ajustes.</p></div></div>
        <ul className="adm-tpl">
          {pays.map((x, i) => (
            <li key={i}>
              <div className="adm-tpl-row two">
                <span className="adm-num">{i + 1}</span>
                <input value={x.t} onChange={(e) => setPays(pays.map((y, k) => (k === i ? { ...y, t: e.target.value } : y)))} aria-label={`Paso ${i + 1}: título`} maxLength={30} placeholder="Título" />
                <input value={x.d} onChange={(e) => setPays(pays.map((y, k) => (k === i ? { ...y, d: e.target.value } : y)))} aria-label={`Paso ${i + 1}: descripción`} maxLength={140} placeholder="Descripción corta" />
                <button type="button" className="adm-mini" onClick={() => mv(pays, setPays, i, -1)} disabled={i === 0} aria-label="Subir"><ArrowUp size={15} /></button>
                <button type="button" className="adm-mini" onClick={() => mv(pays, setPays, i, 1)} disabled={i === pays.length - 1} aria-label="Bajar"><ArrowDown size={15} /></button>
                <button type="button" className="adm-mini danger" onClick={() => setPays(pays.filter((_, k) => k !== i))} aria-label="Quitar"><Trash2 size={15} /></button>
              </div>
            </li>
          ))}
        </ul>
        <div className="row adm-actions">
          <button type="button" className="btn sm" onClick={() => setPays([...pays, { t: '', d: '' }])} disabled={pays.length >= 5}><Plus size={15} /> Agregar paso</button>
          <button type="button" className="btn sm ghost" onClick={() => setPays(DEFAULT_PAYSTEPS)}><RotateCcw size={15} /> Plantilla de fábrica</button>
          <button type="button" className="btn primary" disabled={busyC} onClick={persistCP}>{busyC ? 'Guardando…' : 'Guardar condiciones y pagos'}</button>
        </div>
      </section>

      <section className="adm-box">
        <div className="adm-box-h"><div><h2>Ejemplos en la tienda</h2><p>El pedido de ejemplo y el DNI de prueba ayudan a explicar el seguimiento. Apágalos cuando ya tengas pedidos reales.</p></div></div>
        <button type="button" className={`adm-switch ${examples ? 'on' : ''}`} role="switch" aria-checked={examples} onClick={toggleExamples}>
          <i /><span>{examples ? 'Mostrando el pedido de ejemplo' : 'Ejemplos ocultos'}</span>
        </button>
      </section>
    </>
  )
}

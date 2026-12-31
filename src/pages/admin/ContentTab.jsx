import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useSite } from '../../lib/site'
import { DEFAULT_CHECKS, ICONS, KIND_LABEL, checksFor } from '../../lib/templates'
import { friendly, ok } from './ui'

const save = async (key, value) => ok(await supabase.from('site_settings').upsert({ key, value }))

export default function ContentTab({ flash }) {
  const { s, refresh } = useSite()
  const [kind, setKind] = useState('laptop')
  const [lists, setLists] = useState(() => Object.fromEntries(Object.keys(KIND_LABEL).map((k) => [k, checksFor(k, s)])))
  const [pick, setPick] = useState(null)
  const [busy, setBusy] = useState(false)
  const examples = s.show_examples !== '0'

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
        <div className="adm-box-h"><div><h2>Ejemplos en la tienda</h2><p>El pedido de ejemplo y el DNI de prueba ayudan a explicar el seguimiento. Apágalos cuando ya tengas pedidos reales.</p></div></div>
        <button type="button" className={`adm-switch ${examples ? 'on' : ''}`} role="switch" aria-checked={examples} onClick={toggleExamples}>
          <i /><span>{examples ? 'Mostrando el pedido de ejemplo' : 'Ejemplos ocultos'}</span>
        </button>
      </section>
    </>
  )
}

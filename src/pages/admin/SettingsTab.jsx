import { useState } from 'react'
import Select from '../../components/ui/Select'
import { supabase } from '../../lib/supabase'
import { Field, ImageField, friendly, num, ok, slugify, txt } from './ui'

const KINDS = { yape: 'Yape', plin: 'Plin', transferencia: 'Transferencia', tarjeta: 'Tarjeta' }

export default function SettingsTab({ flash, gifts, methods, categories, reload }) {
  const run = async (fn, msg) => {
    try {
      await fn()
      flash(msg)
      await reload()
    } catch (e) {
      flash(friendly(e))
    }
  }

  return (
    <>
      <section className="glass panel">
        <h2>Medios de pago</h2>
        <p className="muted">Los activos se muestran con su logo en el pie de página. El número de cuenta y el QR solo los ve el cliente dentro de su seguimiento, cuando le queda saldo por pagar.</p>
        <div className="rows">
          {methods.map((m) => <MethodRow key={m.id} m={m} run={run} />)}
        </div>
        <button className="btn sm" style={{ marginTop: '.8rem' }} onClick={() => run(async () => ok(await supabase.from('payment_methods').insert({ kind: 'yape', label: 'Nuevo medio', sort: methods.length + 1, active: false })), 'Medio agregado')}>+ Agregar medio</button>
      </section>

      <section className="glass panel">
        <h2>Regalos</h2>
        <p className="muted">Un regalo solo se anuncia en la web mientras tenga stock. Al marcarlo como entregado en un pedido se descuenta una unidad.</p>
        <div className="rows">
          {gifts.map((g) => <GiftRow key={g.id} g={g} run={run} />)}
        </div>
        <button className="btn sm" style={{ marginTop: '.8rem' }} onClick={() => run(async () => ok(await supabase.from('gifts').insert({ name: 'Nuevo regalo', stock: 0 })), 'Regalo agregado')}>+ Agregar regalo</button>
      </section>

      <section className="glass panel">
        <h2>Categorías</h2>
        <div className="rows">
          {categories.map((c) => <CategoryRow key={c.id} c={c} run={run} />)}
        </div>
        <button className="btn sm" style={{ marginTop: '.8rem' }} onClick={() => {
          const name = prompt('Nombre de la categoría')
          if (name?.trim()) run(async () => ok(await supabase.from('categories').insert({ name: name.trim(), slug: slugify(name), sort: categories.length + 1 })), 'Categoría creada')
        }}>+ Agregar categoría</button>
      </section>
    </>
  )
}

function MethodRow({ m, run }) {
  const [f, setF] = useState(m)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const dirty = JSON.stringify(f) !== JSON.stringify(m)
  return (
    <div className="item" style={{ display: 'block' }}>
      <div className="cols">
        <Field label="Tipo"><Select value={f.kind} onChange={set('kind')}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        <Field label="Nombre visible"><input value={f.label} onChange={set('label')} /></Field>
        <Field label="Titular"><input value={f.holder || ''} onChange={set('holder')} /></Field>
        <Field label="N.º de cuenta / celular"><input value={f.account_number || ''} onChange={set('account_number')} /></Field>
        <Field label="CCI"><input value={f.cci || ''} onChange={set('cci')} /></Field>
        <Field label="Orden"><input type="number" value={f.sort} onChange={set('sort')} /></Field>
      </div>
      <div className="cols" style={{ marginTop: '.6rem' }}>
        <Field label="Logo"><ImageField value={f.logo_url} onChange={(v) => setF({ ...f, logo_url: v })} folder="pagos" label="Subir logo" /></Field>
        <Field label="Código QR"><ImageField value={f.qr_url} onChange={(v) => setF({ ...f, qr_url: v })} folder="pagos" label="Subir QR" /></Field>
      </div>
      <div className="row" style={{ marginTop: '.7rem', justifyContent: 'space-between' }}>
        <label className="chk"><input type="checkbox" checked={f.active} onChange={set('active')} /> Activo (visible para clientes)</label>
        <span className="row">
          <button className="btn sm primary" disabled={!dirty} onClick={() => run(async () => ok(await supabase.from('payment_methods').update({
            kind: f.kind, label: f.label.trim(), holder: txt(f.holder), account_number: txt(f.account_number), cci: txt(f.cci),
            logo_url: f.logo_url || null, qr_url: f.qr_url || null, sort: Number(f.sort) || 0, active: f.active,
          }).eq('id', m.id)), 'Medio de pago guardado')}>Guardar</button>
          <button className="btn sm ghost" onClick={() => confirm('¿Eliminar este medio de pago?') && run(async () => ok(await supabase.from('payment_methods').delete().eq('id', m.id)), 'Medio eliminado')}>Eliminar</button>
        </span>
      </div>
    </div>
  )
}

function GiftRow({ g, run }) {
  const [f, setF] = useState(g)
  const dirty = f.name !== g.name || Number(f.stock) !== g.stock
  return (
    <div className="item">
      <div className="cols" style={{ flex: 1 }}>
        <Field label="Regalo"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Stock"><input type="number" min="0" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></Field>
      </div>
      <span className="row">
        <button className="btn sm primary" disabled={!dirty} onClick={() => run(async () => ok(await supabase.from('gifts').update({ name: f.name.trim(), stock: Math.max(0, num(f.stock) || 0) }).eq('id', g.id)), 'Regalo guardado')}>Guardar</button>
        <button className="btn sm ghost" onClick={() => confirm('¿Eliminar este regalo? Los equipos que lo usan quedarán sin regalo.') && run(async () => {
          ok(await supabase.from('products').update({ gift_id: null }).eq('gift_id', g.id))
          ok(await supabase.from('gifts').delete().eq('id', g.id))
        }, 'Regalo eliminado')}>Eliminar</button>
      </span>
    </div>
  )
}

function CategoryRow({ c, run }) {
  const [f, setF] = useState(c)
  const dirty = f.name !== c.name || Number(f.sort) !== c.sort || f.active !== c.active
  return (
    <div className="item">
      <div className="cols" style={{ flex: 1 }}>
        <Field label="Nombre"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Orden"><input type="number" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} /></Field>
        <label className="chk" style={{ alignSelf: 'end', minHeight: 44 }}><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Visible</label>
      </div>
      <button className="btn sm primary" disabled={!dirty} onClick={() => run(async () => ok(await supabase.from('categories').update({ name: f.name.trim(), sort: Number(f.sort) || 0, active: f.active }).eq('id', c.id)), 'Categoría guardada')}>Guardar</button>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import Select from '../../components/ui/Select'
import { supabase } from '../../lib/supabase'
import { useSite } from '../../lib/site'
import { Field, ImageField, friendly, num, ok, slugify, txt } from './ui'

const KINDS = { yape: 'Yape', plin: 'Plin', transferencia: 'Transferencia', tarjeta: 'Tarjeta' }

export default function SettingsTab({ flash, gifts, methods, categories, tags = [], reload }) {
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
    <div className="set-page">
      <SiteIdentity flash={flash} />

      <section className="glass panel span2">
        <h2>Etiquetas de producto</h2>
        <p className="muted">Crea las etiquetas que quieras (Excelente, Oferta, Nuevo ingreso…) y asígnalas a cada equipo desde la pestaña Equipos. Aparecen sobre la foto.</p>
        <div className="rows">
          {tags.map((t) => <TagRow key={t.id} t={t} run={run} />)}
          {tags.length === 0 && <small className="muted">Aún no hay etiquetas. Si no ves el botón de abajo funcionar, ejecuta 005_seguimiento_etiquetas.sql en Supabase.</small>}
        </div>
        <button className="btn sm" style={{ marginTop: '.8rem' }} onClick={() => run(async () => ok(await supabase.from('tags').insert({ name: 'Nueva etiqueta', color: 'gray', sort: tags.length + 1 })), 'Etiqueta agregada')}>+ Agregar etiqueta</button>
      </section>

      <section className="glass panel span2">
        <h2>Medios de pago</h2>
        <p className="muted">Los activos se muestran con su logo en el pie de página. Al tocar un medio en el pedido, el cliente ve su titular, número, CCI y QR (requiere el SQL 012). Dos cuentas del mismo banco (soles y dólares) se agrupan bajo un solo nombre.</p>
        <div className="rows">
          {methods.map((m) => <MethodRow key={m.id} m={m} run={run} />)}
        </div>
        <button className="btn sm" style={{ marginTop: '.8rem' }} onClick={() => run(async () => ok(await supabase.from('payment_methods').insert({ kind: 'yape', label: 'Nuevo medio', sort: methods.length + 1, active: false })), 'Medio agregado')}>+ Agregar medio</button>
      </section>

      <section className="glass panel span2">
        <h2>Regalos</h2>
        <p className="muted">Un regalo solo se anuncia en la web mientras tenga stock. Al marcarlo como entregado en un pedido se descuenta una unidad.</p>
        <div className="rows">
          {gifts.map((g) => <GiftRow key={g.id} g={g} run={run} />)}
        </div>
        <button className="btn sm" style={{ marginTop: '.8rem' }} onClick={() => run(async () => ok(await supabase.from('gifts').insert({ name: 'Nuevo regalo', stock: 0 })), 'Regalo agregado')}>+ Agregar regalo</button>
      </section>

      <section className="glass panel span2">
        <h2>Categorías</h2>
        <div className="rows">
          {categories.map((c) => <CategoryRow key={c.id} c={c} run={run} />)}
        </div>
        <button className="btn sm" style={{ marginTop: '.8rem' }} onClick={() => {
          const name = prompt('Nombre de la categoría')
          if (name?.trim()) run(async () => ok(await supabase.from('categories').insert({ name: name.trim(), slug: slugify(name), sort: categories.length + 1 })), 'Categoría creada')
        }}>+ Agregar categoría</button>
      </section>
    </div>
  )
}

function MethodRow({ m, run }) {
  const [f, setF] = useState(m)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const dirty = JSON.stringify(f) !== JSON.stringify(m)
  return (
    <div className={`item mrow2 ${f.active ? '' : 'off'}`}>
      <header className="mr-h">
        <span className="mr-logo">{f.logo_url ? <img src={f.logo_url} alt="" /> : <ImagePlus size={18} />}</span>
        <div className="mr-t"><b>{f.label || 'Medio de pago'}</b><small>{KINDS[f.kind] || f.kind}{f.active ? '' : ' · oculto para clientes'}</small></div>
        <label className="chk mr-act"><input type="checkbox" checked={f.active} onChange={set('active')} /> Activo</label>
      </header>
      <div className="mr-grid">
        <Field label="Tipo"><Select value={f.kind} onChange={set('kind')}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        <Field label="Nombre visible"><input value={f.label} onChange={set('label')} /></Field>
        <Field label="Titular"><input value={f.holder || ''} onChange={set('holder')} /></Field>
        <Field label="N.º de cuenta / celular"><input value={f.account_number || ''} onChange={set('account_number')} /></Field>
        <Field label="CCI"><input value={f.cci || ''} onChange={set('cci')} /></Field>
        <Field label="Orden"><input type="number" value={f.sort} onChange={set('sort')} /></Field>
      </div>
      <div className="mr-media">
        <Field label="Logo"><ImageField compact value={f.logo_url} onChange={(v) => setF({ ...f, logo_url: v })} folder="pagos" label="Subir logo" spec={{ w: 256, h: 256, min: 128, note: 'PNG transparente' }} /></Field>
        <Field label="Código QR"><ImageField compact value={f.qr_url} onChange={(v) => setF({ ...f, qr_url: v })} folder="pagos" label="Subir QR" spec={{ w: 600, h: 600, min: 400, note: 'cuadrado, fondo blanco' }} /></Field>
      </div>
      <footer className="mr-f">
        <button className="btn sm primary" disabled={!dirty} onClick={() => run(async () => ok(await supabase.from('payment_methods').update({
          kind: f.kind, label: f.label.trim(), holder: txt(f.holder), account_number: txt(f.account_number), cci: txt(f.cci),
          logo_url: f.logo_url || null, qr_url: f.qr_url || null, sort: Number(f.sort) || 0, active: f.active,
        }).eq('id', m.id)), 'Medio de pago guardado')}>Guardar</button>
        <button className="btn sm ghost" onClick={() => confirm('¿Eliminar este medio de pago?') && run(async () => ok(await supabase.from('payment_methods').delete().eq('id', m.id)), 'Medio eliminado')}>Eliminar</button>
      </footer>
    </div>
  )
}

function GiftRow({ g, run }) {
  const [f, setF] = useState(g)
  const dirty = f.name !== g.name || Number(f.stock) !== g.stock
  return (
    <div className="item rowcard gift-row">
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
  const dirty = f.name !== c.name || Number(f.sort) !== c.sort || f.active !== c.active || (f.image_url || null) !== (c.image_url || null)
  return (
    <div className="item catr">
      <div className="catr-img"><ImageField compact value={f.image_url} onChange={(v) => setF({ ...f, image_url: v })} folder="categorias" label="Subir foto" spec={{ w: 1400, h: 1000, min: 1000, note: 'sujeto al centro' }} /></div>
      <div className="catr-f">
        <Field label="Nombre"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Orden"><input type="number" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} /></Field>
        <div className="catr-a">
          <label className="chk"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Visible</label>
          <button className="btn sm primary" disabled={!dirty} onClick={() => run(async () => ok(await supabase.from('categories').update({ name: f.name.trim(), sort: Number(f.sort) || 0, active: f.active, image_url: f.image_url || null }).eq('id', c.id)), 'Categoría guardada')}>Guardar</button>
        </div>
      </div>
    </div>
  )
}

// Identidad del sitio: logo, imágenes de portada e ingreso, redes y datos de la tienda.
const SITE_KEYS = ['logo_url', 'logo_dark_url', 'hero_image_url', 'auth_image_url', 'instagram_url', 'tiktok_url', 'facebook_url', 'youtube_url', 'address', 'hours', 'seller_name', 'seller_ruc', 'warranty_terms']
const URL_KEYS = ['instagram_url', 'tiktok_url', 'facebook_url', 'youtube_url']

function SiteIdentity({ flash }) {
  const { s, refresh, missingTable } = useSite()
  const [f, setF] = useState(s)
  const [busy, setBusy] = useState(false)
  useEffect(() => setF(s), [s])
  const dirty = SITE_KEYS.some((k) => (f[k] || '') !== (s[k] || ''))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const img = (k) => (v) => setF({ ...f, [k]: v || '' })

  const save = async () => {
    const bad = URL_KEYS.find((k) => f[k]?.trim() && !/^https?:\/\/\S+$/i.test(f[k].trim()))
    if (bad) return flash('Pega el enlace completo de la red social, empezando con https://')
    setBusy(true)
    try {
      const changed = SITE_KEYS.filter((k) => (f[k] || '').trim() !== (s[k] || ''))
      const put = changed.filter((k) => (f[k] || '').trim()).map((k) => ({ key: k, value: f[k].trim() }))
      const del = changed.filter((k) => !(f[k] || '').trim())
      if (put.length) ok(await supabase.from('site_settings').upsert(put))
      if (del.length) ok(await supabase.from('site_settings').delete().in('key', del))
      await refresh()
      flash('Identidad del sitio guardada')
    } catch (e) {
      flash(friendly(e))
    }
    setBusy(false)
  }

  return (
    <section className="glass panel site-id span2">
      <h2>Identidad del sitio</h2>
      <p className="muted">Sube el logo de la tienda (PNG o WebP con fondo transparente se ve mejor), la foto de portada y la del ingreso. Si no subes nada, la web usa su marca y fotos de respaldo.</p>
      {missingTable && (
        <p className="notice">Falta crear la tabla de ajustes del sitio: ejecuta <code>supabase/003_sitio.sql</code> en el SQL Editor de Supabase y recarga esta página.</p>
      )}
      <h3 className="set-h">Imágenes</h3>
      <div className="set-grid g4 imgs">
        <Field label="Logo (fondo claro)" hint="Se ve en el menú y el pie de página."><ImageField value={f.logo_url} onChange={img('logo_url')} folder="sitio" label="Subir logo" spec={{ w: 600, h: 120, min: 300, note: 'Horizontal, PNG transparente. Se muestra a 34 px de alto.' }} /></Field>
        <Field label="Logo modo oscuro" hint="Opcional. Si no lo subes, se usa el mismo."><ImageField value={f.logo_dark_url} onChange={img('logo_dark_url')} folder="sitio" label="Subir logo" spec={{ w: 600, h: 120, min: 300, note: 'Igual que el otro, en colores claros.' }} /></Field>
        <Field label="Foto de portada" hint="Inicio · horizontal o cuadrada, mínimo 1400 px."><ImageField value={f.hero_image_url} onChange={img('hero_image_url')} folder="sitio" label="Subir foto" spec={{ w: 1400, h: 1560, min: 1000, note: 'Marco casi cuadrado (PC 470×524). Producto al centro con margen.' }} /></Field>
        <Field label="Foto de ingreso" hint="Pantalla de ingreso de clientes · mejor si es oscura."><ImageField value={f.auth_image_url} onChange={img('auth_image_url')} folder="sitio" label="Subir foto" spec={{ w: 1920, h: 1080, min: 1400, note: 'Pantalla completa; en celular se recortan los lados. Oscura y sin texto.' }} /></Field>
      </div>
      <h3 className="set-h">Redes sociales</h3>
      <div className="set-grid g4">
        <Field label="Instagram"><input value={f.instagram_url || ''} onChange={set('instagram_url')} placeholder="https://instagram.com/…" inputMode="url" /></Field>
        <Field label="TikTok"><input value={f.tiktok_url || ''} onChange={set('tiktok_url')} placeholder="https://tiktok.com/@…" inputMode="url" /></Field>
        <Field label="Facebook"><input value={f.facebook_url || ''} onChange={set('facebook_url')} placeholder="https://facebook.com/…" inputMode="url" /></Field>
        <Field label="YouTube"><input value={f.youtube_url || ''} onChange={set('youtube_url')} placeholder="https://youtube.com/@…" inputMode="url" /></Field>
      </div>
      <h3 className="set-h">Tienda</h3>
      <div className="set-grid g2">
        <Field label="Dirección"><input value={f.address || ''} onChange={set('address')} placeholder="Calle, número, Ica" maxLength={120} /></Field>
        <Field label="Horario"><input value={f.hours || ''} onChange={set('hours')} placeholder="Lun a Sáb · 10 a. m. – 7 p. m." maxLength={80} /></Field>
      </div>
      <h3 className="set-h">Certificado y garantía</h3>
      <div className="set-grid g2">
        <Field label="Razón social"><input value={f.seller_name || ''} onChange={set('seller_name')} maxLength={120} /></Field>
        <Field label="RUC"><input value={f.seller_ruc || ''} onChange={set('seller_ruc')} inputMode="numeric" maxLength={11} /></Field>
      </div>
      <Field label="Condiciones de garantía" hint="Una condición por línea. Vacío = texto por defecto."><textarea rows={4} value={f.warranty_terms || ''} onChange={set('warranty_terms')} maxLength={1200} /></Field>
      <div className="row" style={{ marginTop: '1rem' }}>
        <button className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar identidad'}</button>
        {dirty && <button className="btn ghost" onClick={() => setF(s)}>Descartar cambios</button>}
      </div>
    </section>
  )
}

const TAG_COLORS = { gray: 'Gris', green: 'Verde', blue: 'Azul', amber: 'Ámbar', red: 'Rojo', violet: 'Violeta', pink: 'Rosa', teal: 'Turquesa' }

function TagRow({ t, run }) {
  const [f, setF] = useState(t)
  const dirty = f.name !== t.name || f.color !== t.color
  return (
    <div className="item tagr">
      <div className="tagr-p"><span className={`tag c-${f.color} on`}>{f.name || 'Etiqueta'}</span></div>
      <div className="tagr-f">
        <input value={f.name} maxLength={30} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Nombre" />
        <Select value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })}>
          {Object.entries(TAG_COLORS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </div>
      <div className="tagr-a">
      <button className="btn sm" disabled={!dirty || !f.name.trim()} onClick={() => run(async () => ok(await supabase.from('tags').update({ name: f.name.trim(), color: f.color }).eq('id', t.id)), 'Etiqueta guardada')}>Guardar</button>
      <button className="btn sm ghost" onClick={() => confirm('¿Eliminar esta etiqueta? Se quitará de los equipos que la usen.') && run(async () => {
        ok(await supabase.from('tags').delete().eq('id', t.id))
        const { data } = await supabase.from('products').select('id,tag_ids').contains('tag_ids', [t.id])
        for (const p of data || []) await supabase.from('products').update({ tag_ids: p.tag_ids.filter((x) => x !== t.id) }).eq('id', p.id)
      }, 'Etiqueta eliminada')}>Quitar</button>
      </div>
    </div>
  )
}

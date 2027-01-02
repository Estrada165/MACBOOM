import { useEffect, useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { uploadPhoto } from '../../lib/images'
import BaseModal from '../../components/ui/Modal'

export const slugify = (s = '') =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)

// Lanza el error de Supabase como excepción para poder usar try/catch
export const ok = (res) => {
  if (res?.error) throw res.error
  return res?.data
}

export const friendly = (e) => {
  const m = e?.message || 'No se pudo completar la acción'
  if (e?.code === '23505') return 'Ya existe un registro con ese código o enlace'
  if (e?.code === '23514') return 'Hay un dato inválido (revisa el DNI: 8 a 12 dígitos)'
  if (e?.code === '42501' || /row-level security|permission denied/i.test(m)) return 'Sin permiso: revisa que tu cuenta sea administradora'
  return m
}

export const num = (v) => (v === '' || v == null ? null : Number(v))
export const txt = (v) => (v == null || String(v).trim() === '' ? null : String(v).trim())

// Con etiqueta vacía (columna de un botón) no se usa <label>: un <label> sobre un botón le cambiaría el nombre accesible.
export function Field({ label, hint, children, className = '' }) {
  const Tag = label.trim() ? 'label' : 'div'
  return (
    <Tag className={`fld ${className}`}>
      <span aria-hidden={!label.trim() || undefined}>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </Tag>
  )
}

export function Modal({ title, onClose, children, wide, xl, subtitle, footer, className }) {
  return (
    <BaseModal title={title} subtitle={subtitle} onClose={onClose} size={xl ? 'xl' : wide ? 'lg' : 'md'} footer={footer} className={className}>
      {children}
    </BaseModal>
  )
}

export function StatusPill({ value, labels }) {
  return <span className={`status-pill s-${value}`}>{labels?.[value] || value}</span>
}

// Varias fotos de un equipo: la primera es la portada. Se suben en alta resolución.
export function PhotoList({ value, onChange, folder = 'equipos', max = 12 }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(0)
  const [err, setErr] = useState('')

  const add = async (files) => {
    setErr('')
    const room = Math.max(0, max - value.length)
    const list = [...files].slice(0, room)
    setBusy(list.length)
    const urls = []
    for (const f of list) {
      try {
        urls.push(await uploadPhoto(f, folder))
      } catch (e) {
        setErr(e.message || 'No se pudo subir una foto')
      }
      setBusy((b) => b - 1)
    }
    if (urls.length) onChange([...value, ...urls])
    if (input.current) input.current.value = ''
  }
  const move = (i, to) => {
    if (to < 0 || to >= value.length || to === i) return
    const next = [...value]
    const [it] = next.splice(i, 1)
    next.splice(to, 0, it)
    onChange(next)
  }

  // Arrastrar para ordenar: con el mouse basta mover; en el celular, mantén presionada la foto un instante.
  const drag = useRef(null)
  const [dragI, setDragI] = useState(-1)
  useEffect(() => {
    const stop = (e) => { if (drag.current?.on) e.preventDefault() }
    document.addEventListener('touchmove', stop, { passive: false })
    return () => document.removeEventListener('touchmove', stop)
  }, [])
  const down = (e, i) => {
    if (e.target.closest('button')) return
    const touch = e.pointerType === 'touch'
    const st = { i, x: e.clientX, y: e.clientY, on: false, id: e.pointerId, el: e.currentTarget }
    drag.current = st
    const begin = () => { st.on = true; setDragI(st.i); try { st.el.setPointerCapture(st.id) } catch {} }
    if (touch) st.t = setTimeout(begin, 320)
    st.begin = begin
  }
  const mv = (e) => {
    const st = drag.current
    if (!st) return
    if (!st.on) {
      if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 6) {
        if (e.pointerType === 'touch') { clearTimeout(st.t); drag.current = null } else st.begin()
      }
      return
    }
    e.preventDefault()
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.photo-tile')
    const to = el ? Number(el.dataset.i) : -1
    if (to >= 0 && to !== st.i) { move(st.i, to); st.i = to; setDragI(to) }
  }
  const up = () => {
    const st = drag.current
    if (st) clearTimeout(st.t)
    drag.current = null
    setDragI(-1)
  }
  const key = (e, i) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(i, i - 1) }
    if (e.key === 'ArrowRight') { e.preventDefault(); move(i, i + 1) }
  }

  return (
    <div>
      <div className="photos">
        {value.map((src, i) => (
          <div className={`photo-tile ${dragI === i ? 'drag' : ''}`} key={src} data-i={i} tabIndex={0}
            onPointerDown={(e) => down(e, i)} onPointerMove={mv} onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => key(e, i)}
            aria-label={`Foto ${i + 1}${i === 0 ? ', portada' : ''}. Flechas izquierda y derecha para moverla`}>
            <img draggable="false" src={src.replace(/\.webp$/, '_t.webp')} alt="" onError={(e) => (e.currentTarget.src = src)} />
            <span className="num">{i + 1}</span>
            {i === 0 && <span className="cover">Portada</span>}
            <button type="button" className="rm" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Quitar foto"><X size={14} /></button>
          </div>
        ))}
        {value.length < max && (
          <button type="button" className="drop" onClick={() => input.current?.click()} disabled={busy > 0}>
            <b><ImagePlus size={17} /> {busy > 0 ? `Subiendo ${busy}…` : 'Subir fotos'}</b>
            <small>JPG, PNG o WebP</small>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => add(e.target.files)} />
      {err && <p className="error">{err}</p>}
    </div>
  )
}

// Una sola imagen (logo, QR)
// spec: { w, h, min, note } → medida recomendada; al cargar la imagen se compara con su tamaño real.
export function SizeGuide({ spec, dims }) {
  if (!spec) return null
  const small = dims && spec.min && dims[0] < spec.min
  return (
    <p className={`sz ${small ? 'warn' : ''}`}>
      <b>Ideal {spec.w}×{spec.h} px</b>{spec.note ? ` · ${spec.note}` : ''}
      {dims && <em>{small ? ` · Tu imagen: ${dims[0]}×${dims[1]} px (pequeña, puede verse borrosa)` : ` · Tu imagen: ${dims[0]}×${dims[1]} px ✓`}</em>}
    </p>
  )
}

export function ImageField({ value, onChange, folder, label = 'Subir imagen', spec, compact }) {
  const [dims, setDims] = useState(null)
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async (f) => {
    if (!f) return
    setErr('')
    setBusy(true)
    try {
      onChange(await uploadPhoto(f, folder))
    } catch (e) {
      setErr(e.message || 'No se pudo subir')
    }
    setBusy(false)
    if (input.current) input.current.value = ''
  }
  return (
    <div className={`imgf${compact ? ' compact' : ''}`}>
      <button type="button" className={`imgf-prev ${value ? 'has' : ''}`} onClick={() => input.current?.click()} disabled={busy} aria-label={value ? 'Cambiar imagen' : label}>
        {value ? <img src={value} alt="" onLoad={(e) => setDims([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} /> : <ImagePlus size={22} />}
      </button>
      <div className="imgf-act">
        <button type="button" className="btn sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Subiendo…' : value ? 'Cambiar' : label}
        </button>
        {value && <button type="button" className="btn sm ghost" onClick={() => onChange(null)}>Quitar</button>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files[0])} />
      {value && <SizeGuide spec={spec} dims={dims} />}
      {!value && spec && <SizeGuide spec={spec} />}
      {err && <small className="error">{err}</small>}
    </div>
  )
}

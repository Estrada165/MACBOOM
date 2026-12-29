import { useEffect, useRef, useState } from 'react'
import { uploadPhoto } from '../../lib/images'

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

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="modal-wrap top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal admin-modal glass ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h3>{title}</h3>
          <button className="btn ghost" onClick={onClose} aria-label="Cerrar">✕</button>
        </header>
        <div className="admin-modal-body">{children}</div>
      </div>
    </div>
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
  const move = (i, d) => {
    const next = [...value]
    const j = i + d
    if (j < 0 || j >= next.length) return
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  return (
    <div>
      <div className="photos">
        {value.map((src, i) => (
          <div className="photo-tile" key={src}>
            <img src={src.replace(/\.webp$/, '_t.webp')} alt="" onError={(e) => (e.currentTarget.src = src)} />
            {i === 0 && <span className="cover">Portada</span>}
            <div className="bar">
              <button type="button" onClick={() => move(i, -1)} aria-label="Mover antes" disabled={i === 0}>←</button>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Quitar foto">✕</button>
              <button type="button" onClick={() => move(i, 1)} aria-label="Mover después" disabled={i === value.length - 1}>→</button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button type="button" className="drop" onClick={() => input.current?.click()} disabled={busy > 0}>
            <b>{busy > 0 ? `Subiendo ${busy}…` : '+ Subir fotos'}</b>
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
export function ImageField({ value, onChange, folder, label = 'Subir imagen' }) {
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
    <div className="row" style={{ alignItems: 'center' }}>
      {value && <img className="logo-thumb" src={value} alt="" />}
      <button type="button" className="btn sm" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? 'Subiendo…' : value ? 'Cambiar' : label}
      </button>
      {value && (
        <button type="button" className="btn sm ghost" onClick={() => onChange(null)}>Quitar</button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files[0])} />
      {err && <small className="error">{err}</small>}
    </div>
  )
}

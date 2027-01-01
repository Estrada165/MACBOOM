import { Anchor, Archive, Box, CheckCircle2, FileText, Handshake, MapPin, Package, PackageCheck, Plane, ShoppingBag, Store, Truck, Warehouse } from 'lucide-react'
import { useState } from 'react'
import { dateShort } from '../lib/format'
import { STEP_INFO } from '../config'

const day = (d) => dateShort(d).replace(/\.$/, '')
const hour = (d) => new Date(d).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true })

const ICONS = {
  'comprado en usa': ShoppingBag, 'rumbo al almacén usa': Truck, 'en almacén usa': Warehouse, 'embarcado a perú': Plane,
  'llegó a lima': MapPin, 'en courier / aduana': Archive, 'rumbo a tienda': Truck, 'en tienda': Store,
  'preparando envío': Package, 'guía creada': FileText, 'entregado a shalom': Box, 'en camino': Truck,
  'listo para recoger': MapPin, entregado: CheckCircle2,
  'equipo separado': Package, 'punto de encuentro coordinado': MapPin, 'listo para la entrega': PackageCheck, 'entregado y pagado': Handshake,
}

// Línea de pasos: los cumplidos se pintan, el último logrado es el "actual" y los demás esperan.
export default function Stepper({ steps, events, onFile }) {
  const [open, setOpen] = useState(-1)
  const find = (label) => [...events].reverse().find((e) => e.label.toLowerCase() === label.toLowerCase())
  const found = steps.map(find)
  // Un evento con done=false es una etapa prevista (solo tiene fecha estimada).
  const reached = found.map((e) => (e && e.done !== false ? e : null))
  const planned = found.map((e) => (e && e.done === false ? e : null))
  const last = reached.reduce((acc, e, i) => (e ? i : acc), -1)
  const sel = open >= 0 ? steps[open] : null
  return (
    <>
    <ol className="stepper" style={{ '--n': steps.length }}>
      {steps.map((label, i) => {
        const ev = reached[i]
        const Icon = ICONS[label.toLowerCase()] || PackageCheck
        const state = i === last ? 'now' : ev || i < last ? 'done' : 'todo'
        return (
          <li key={label} className={`${state} ${open === i ? 'sel' : ''}`} onClick={() => setOpen(open === i ? -1 : i)} role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen(open === i ? -1 : i))} aria-expanded={open === i}>
            <span className="dot">{ev && ev.attachment && onFile ? (
              <button onClick={(e) => { e.stopPropagation(); onFile({ src: ev.attachment, title: label }) }} aria-label={`Ver documento de ${label}`}><Icon size={17} /></button>
            ) : <Icon size={17} />}</span>
            <b>{label}</b>
            {ev ? (
              <span className="when"><em>{day(ev.at)}</em><small>{hour(ev.at)}</small></span>
            ) : planned[i]?.eta ? (
              <span className="when plan"><em>Prevista</em><small>{day(planned[i].eta)}</small></span>
            ) : (
              <span className="when none"><small>Pendiente</small></span>
            )}
          </li>
        )
      })}
    </ol>
    <p className={`step-info ${sel ? 'on' : ''}`} aria-live="polite">{sel ? <><b>{sel}.</b> {STEP_INFO[sel.toLowerCase()] || ''}</> : 'Toca una etapa para ver qué significa.'}</p>
    </>
  )
}

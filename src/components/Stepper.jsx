import { Anchor, Archive, Box, CheckCircle2, FileText, MapPin, Package, PackageCheck, Plane, ShoppingBag, Store, Truck, Warehouse } from 'lucide-react'
import { dateShort } from '../lib/format'

const ICONS = {
  'comprado en usa': ShoppingBag, 'rumbo al almacén usa': Truck, 'en almacén usa': Warehouse, 'embarcado a perú': Plane,
  'llegó a lima': MapPin, 'en courier / aduana': Archive, 'rumbo a tienda': Truck, 'en tienda': Store,
  'preparando envío': Package, 'guía creada': FileText, 'entregado a shalom': Box, 'en camino': Truck,
  'listo para recoger': MapPin, entregado: CheckCircle2,
}

// Línea de pasos: los cumplidos se pintan, el último logrado es el "actual" y los demás esperan.
export default function Stepper({ steps, events, onFile }) {
  const find = (label) => [...events].reverse().find((e) => e.label.toLowerCase() === label.toLowerCase())
  const reached = steps.map(find)
  const last = reached.reduce((acc, e, i) => (e ? i : acc), -1)
  return (
    <ol className="stepper" style={{ '--n': steps.length }}>
      {steps.map((label, i) => {
        const ev = reached[i]
        const Icon = ICONS[label.toLowerCase()] || PackageCheck
        const state = i === last ? 'now' : ev || i < last ? 'done' : 'todo'
        return (
          <li key={label} className={state}>
            <span className="dot">{ev && ev.attachment && onFile ? (
              <button onClick={() => onFile({ src: ev.attachment, title: label })} aria-label={`Ver documento de ${label}`}><Icon size={17} /></button>
            ) : <Icon size={17} />}</span>
            <b>{label}</b>
            <small>{ev ? dateShort(ev.at) : '·'}</small>
          </li>
        )
      })}
    </ol>
  )
}

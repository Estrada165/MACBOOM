import { useState } from 'react'
import { Check, Copy, CreditCard, Smartphone } from 'lucide-react'
import { usePayments } from '../../lib/hooks'
import { groupPayments } from '../../lib/pay'
import { payIcon } from './PayIcon'

// Medios de pago aceptados. Si pones el logo oficial en /public/pay/<id>.png (o .svg) se muestra;
// si no, se usa un ícono neutro.
const METHODS = [
  { id: 'yape', name: 'Yape', Icon: Smartphone },
  { id: 'plin', name: 'Plin', Icon: Smartphone },
  { id: 'transferencia', name: 'Transferencia', Icon: CreditCard },
]

function Logo({ m }) {
  const [bad, setBad] = useState(false)
  const Icon = m.Icon || payIcon(m.kind)
  const src = m.logo_url || (m.id ? `/pay/${m.id}.png` : '')
  return (
    <span className="pm-logo" aria-hidden="true">
      {bad || !src ? <Icon size={18} /> : <img src={src} alt="" onError={() => setBad(true)} />}
    </span>
  )
}

function Copy1({ value }) {
  const [ok, setOk] = useState(false)
  const go = async () => {
    try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1600) } catch {}
  }
  return <button type="button" className="pm-cp" onClick={go} aria-label="Copiar">{ok ? <Check size={12} /> : <Copy size={12} />}<span>{ok ? 'Copiado' : 'Copiar'}</span></button>
}

const hasData = (m) => !!(m.account_number || m.cci || m.qr_url || m.holder)

function Fld({ label, value }) {
  return (
    <div className="pm-f">
      <small>{label}</small>
      <div><b>{value}</b><Copy1 value={value} /></div>
    </div>
  )
}

function Details({ g }) {
  const items = g.items.filter(hasData)
  if (!items.length) return <p className="pm-none">Te enviaremos los datos de pago por WhatsApp cuando confirmemos tu pedido.</p>
  return (
    <div className="pm-det">
      {items.map((m) => (
        <div className="pm-acc" key={m.id}>
          <div className="pm-info">
            <h4>{m.label}</h4>
            {m.holder && <div className="pm-f plain"><small>Titular</small><div><b>{m.holder}</b></div></div>}
            {m.account_number && <Fld label={m.kind === 'transferencia' ? 'Número de cuenta' : 'Número'} value={m.account_number} />}
            {m.cci && <Fld label="CCI" value={m.cci} />}
          </div>
          {m.qr_url && <img className="pm-qr" src={m.qr_url} alt={`QR de ${m.label}`} loading="lazy" />}
        </div>
      ))}
    </div>
  )
}

export default function PayMethods() {
  const real = usePayments()
  const [open, setOpen] = useState(null)
  // Los medios activos vienen del panel (Ajustes); si aún no hay ninguno se muestran los básicos
  const list = real.length ? groupPayments(real) : METHODS
  const sel = list.find((m) => (m.key || m.id) === open)
  return (
    <div className="paym" aria-label="Medios de pago aceptados">
      <small>Medios de pago{real.length ? ' · toca uno para ver los datos' : ''}</small>
      <ul>
        {list.map((m) => {
          const k = m.key || m.id
          return real.length
            ? <li key={k} className={`pm-btn${open === k ? ' on' : ''}`}><button type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}><Logo m={m} /><span>{m.name}</span></button></li>
            : <li key={k}><Logo m={m} /><span>{m.name}</span></li>
        })}
      </ul>
      {sel && sel.items && <Details g={sel} />}
    </div>
  )
}

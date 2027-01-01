import { useState } from 'react'
import { CreditCard, Smartphone } from 'lucide-react'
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

export default function PayMethods() {
  const real = usePayments()
  // Los medios activos vienen del panel (Ajustes); si aún no hay ninguno se muestran los básicos
  const list = real.length ? groupPayments(real) : METHODS
  return (
    <div className="paym" aria-label="Medios de pago aceptados">
      <small>Medios de pago</small>
      <ul>
        {list.map((m) => <li key={m.key || m.id}><Logo m={m} /><span>{m.name}</span></li>)}
      </ul>
    </div>
  )
}

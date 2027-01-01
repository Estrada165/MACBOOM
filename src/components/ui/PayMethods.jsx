import { useState } from 'react'
import { CreditCard, Smartphone } from 'lucide-react'

// Medios de pago aceptados. Si pones el logo oficial en /public/pay/<id>.png (o .svg) se muestra;
// si no, se usa un ícono neutro.
const METHODS = [
  { id: 'yape', name: 'Yape', Icon: Smartphone },
  { id: 'plin', name: 'Plin', Icon: Smartphone },
  { id: 'transferencia', name: 'Transferencia', Icon: CreditCard },
]

function Logo({ m }) {
  const [bad, setBad] = useState(false)
  const { Icon } = m
  return (
    <span className="pm-logo" aria-hidden="true">
      {bad ? <Icon size={18} /> : <img src={`/pay/${m.id}.png`} alt="" onError={() => setBad(true)} />}
    </span>
  )
}

export default function PayMethods() {
  return (
    <div className="paym" aria-label="Medios de pago aceptados">
      <small>Medios de pago</small>
      <ul>
        {METHODS.map((m) => <li key={m.id}><Logo m={m} /><span>{m.name}</span></li>)}
      </ul>
    </div>
  )
}

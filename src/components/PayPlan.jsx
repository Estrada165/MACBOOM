import { Anchor, PackageCheck, Plane, Wallet } from 'lucide-react'
import { money } from '../lib/format'

// Explica cómo se paga una preventa o un pedido: separas, pagas al llegar y completas al enviar.
export default function PayPlan({ product: p }) {
  const a = Math.min(90, Math.max(5, Number(p.reserve_pct) || 30))
  const b = 20
  const c = Math.max(0, 100 - a - b)
  const amt = (pct) => money((Number(p.price) * pct) / 100)
  const steps = [
    [Wallet, `${a}%`, 'Separas tu equipo', `Pagas ${amt(a)} y queda reservado a tu nombre.`],
    [Plane, `${b}%`, 'Cuando llega a Perú', `Pagas ${amt(b)} al confirmarse la llegada. Te avisamos al instante.`],
    [PackageCheck, `${c}%`, 'Cuando te lo enviamos', `Completas ${amt(c)} y lo despachamos con Shalom, o lo recoges en tienda.`],
  ]
  return (
    <section className="payplan" aria-label="Cómo se paga">
      <header>
        <h2><Anchor size={19} /> Así se paga tu {p.modality === 'preventa' ? 'preventa' : 'pedido'}</h2>
        <p>Sin pagar todo de golpe. Cada pago queda registrado en tu seguimiento.</p>
      </header>
      <ol>
        {steps.map(([Icon, pct, t, d], i) => (
          <li key={t}>
            <span className="num">{i + 1}</span>
            <span className="ic"><Icon size={20} /></span>
            <b className="pct">{pct}</b>
            <strong>{t}</strong>
            <small>{d}</small>
          </li>
        ))}
      </ol>
    </section>
  )
}

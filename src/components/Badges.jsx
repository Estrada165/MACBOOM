import { PackageCheck, Sparkles, Store } from 'lucide-react'
import { CONDITIONS, MODALITIES } from '../config'

const ICON = { inmediata: Store, preventa: PackageCheck, a_pedido: Sparkles }

export function ModalityBadge({ modality }) {
  const m = MODALITIES[modality]
  if (!m) return null
  return (
    <span className={`badge mode ${m.cls}`}>
      {(() => { const Ic = ICON[modality] || Store; return <Ic size={15} aria-hidden="true" /> })()} {m.label}
    </span>
  )
}

export function ConditionBadge({ condition }) {
  if (!condition) return null
  return <span className="badge cond">{CONDITIONS[condition]}</span>
}

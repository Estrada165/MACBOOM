import { CONDITIONS, MODALITIES } from '../config'

export function ModalityBadge({ modality }) {
  const m = MODALITIES[modality]
  if (!m) return null
  return (
    <span className={`badge ${m.cls}`}>
      <i aria-hidden="true" /> {m.label}
    </span>
  )
}

export function ConditionBadge({ condition }) {
  if (!condition) return null
  return <span className="badge cond">{CONDITIONS[condition]}</span>
}

import { Banknote, CreditCard, Landmark, QrCode, Smartphone } from 'lucide-react'

// Icono según el tipo de medio de pago (los logos subidos desde el panel tienen prioridad donde se muestran).
export const payIcon = (kind) =>
  ({ yape: QrCode, plin: Smartphone, transferencia: Landmark, tarjeta: CreditCard, efectivo: Banknote }[kind] || Landmark)

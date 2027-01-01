import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useCart } from '../../lib/cart'

// Barra de la lista del pedido: cantidad de equipos + "Vaciar pedido" con doble confirmación (evita borrar por error)
export default function ClearCartBar() {
  const cart = useCart()
  const [ask, setAsk] = useState(false)
  useEffect(() => {
    if (!ask) return
    const t = setTimeout(() => setAsk(false), 3500)
    return () => clearTimeout(t)
  }, [ask])
  const n = cart.items.length
  if (!n) return null
  return (
    <div className="cart-bar">
      <span>{n} {n === 1 ? 'equipo' : 'equipos'}</span>
      {ask ? (
        <span className="cart-bar-ask">
          <button type="button" className="cart-clear danger" onClick={() => { cart.clear(); setAsk(false) }}><Trash2 size={15} /> Sí, vaciar</button>
          <button type="button" className="cart-clear" onClick={() => setAsk(false)}>Cancelar</button>
        </span>
      ) : (
        <button type="button" className="cart-clear" onClick={() => setAsk(true)}><Trash2 size={15} /> Vaciar pedido</button>
      )}
    </div>
  )
}

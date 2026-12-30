import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { money } from './format'
import { wa } from '../config'
import { flyToCart } from './fly'

const CartCtx = createContext(null)
const KEY = 'mb-pedido'

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || []
    } catch {
      return []
    }
  })
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items))
    } catch {}
  }, [items])

  const value = useMemo(() => {
    const has = (id) => items.some((i) => i.id === id)
    // Con un botón de origen: el avioncito viaja hasta el carrito. Sin él, se abre el pedido.
    const add = (item, origin) => {
      setItems((cur) => (cur.some((i) => i.id === item.id) ? cur : [...cur, item]))
      if (origin) flyToCart(origin)
      else setOpen(true)
    }
    const remove = (id) => setItems((cur) => cur.filter((i) => i.id !== id))
    const clear = () => setItems([])
    const total = items.reduce((s, i) => s + Number(i.price), 0)
    const whatsappUrl = () => {
      const lines = items.map((i) => `- ${i.title} - ${money(i.price)}${i.modality ? ` (${i.modality})` : ''}`)
      return wa(`Hola MacBoom, quiero reservar:\n${lines.join('\n')}\nTotal referencial: ${money(total)}`)
    }
    return { items, open, setOpen, add, remove, clear, has, total, whatsappUrl }
  }, [items, open])

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}

export const useCart = () => useContext(CartCtx)

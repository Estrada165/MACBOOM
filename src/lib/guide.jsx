import { createContext, useContext, useState } from 'react'

// Estado de la guía interactiva: se abre sola la primera vez y se puede reabrir desde el menú.
const Ctx = createContext({ open: false, setOpen: () => {} })
export const GUIDE_KEY = 'mb-guia'

export function GuideProvider({ children }) {
  const [open, setOpen] = useState(false)
  return <Ctx.Provider value={{ open, setOpen }}>{children}</Ctx.Provider>
}
export const useGuide = () => useContext(Ctx)

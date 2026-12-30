import { useEffect } from 'react'

// Varios diálogos pueden estar abiertos a la vez: el scroll se libera cuando se cierra el último.
let locks = 0
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return
    locks += 1
    document.documentElement.classList.add('is-locked')
    return () => {
      locks -= 1
      if (locks <= 0) {
        locks = 0
        document.documentElement.classList.remove('is-locked')
      }
    }
  }, [active])
}

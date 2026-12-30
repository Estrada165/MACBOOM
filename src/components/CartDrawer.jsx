import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCart } from '../lib/cart'
import { useScrollLock } from '../lib/scrollLock'
import { CategoryArt } from './art/Devices'
import { WhatsAppIcon } from './ui/Brand'
import Price from './ui/Price'

// Empieza siempre vacío: solo muestra lo que la persona agrega.
export default function CartDrawer() {
  const cart = useCart()
  useScrollLock(cart.open)

  useEffect(() => {
    if (!cart.open) return
    const onKey = (e) => e.key === 'Escape' && cart.setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [cart.open])

  return (
    <AnimatePresence>
      {cart.open && (
        <motion.div className="drawer-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onMouseDown={(e) => e.target === e.currentTarget && cart.setOpen(false)}>
          <motion.aside className="drawer" role="dialog" aria-modal="true" aria-label="Mi pedido" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 34 }}>
            <header>
              <div>
                <h3>Mi pedido</h3>
                <small>Lo envías por WhatsApp y te confirmamos stock y envío.</small>
              </div>
              <button className="icon-btn" onClick={() => cart.setOpen(false)} aria-label="Cerrar">
                <X size={19} />
              </button>
            </header>

            <div className="drawer-body">
              {cart.items.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-ico"><ShoppingBag size={32} strokeWidth={1.5} /></div>
                  <h4>Tu pedido está vacío</h4>
                  <p>Agrega los equipos que te interesen y envíalos juntos por WhatsApp.</p>
                  <Link className="btn primary" to="/catalogo" onClick={() => cart.setOpen(false)}>
                    Ver catálogo <ArrowRight size={17} />
                  </Link>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {cart.items.map((i) => (
                    <motion.div className="line" key={i.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.2 }}>
                      <div className="thumb"><CategoryArt slug={i.category} /></div>
                      <div>
                        <strong>{i.title}</strong>
                        <Price value={i.price} size="sm" />
                        {i.modality && <small> · {i.modality}</small>}
                      </div>
                      <button className="icon-btn" onClick={() => cart.remove(i.id)} aria-label={`Quitar ${i.title}`}>
                        <Trash2 size={17} />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            <footer>
              <div className="total">
                <span>Total referencial</span>
                <Price value={cart.total} size="md" />
              </div>
              <a className={`btn wa big ${cart.items.length ? '' : 'disabled'}`} href={cart.items.length ? cart.whatsappUrl() : undefined} target="_blank" rel="noreferrer" aria-disabled={!cart.items.length}>
                <WhatsAppIcon size={19} /> Enviar pedido por WhatsApp
              </a>
              <small>No pagas en línea: coordinas con un asesor.</small>
            </footer>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

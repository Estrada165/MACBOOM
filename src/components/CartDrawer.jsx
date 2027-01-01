import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCart } from '../lib/cart'
import ClearCartBar from './ui/ClearCartBtn'
import { useScrollLock } from '../lib/scrollLock'
import { CategoryArt } from './art/Devices'
import Photo from './Photo'
import { modalityLabel } from '../lib/waText'
import { WhatsAppIcon } from './ui/Brand'
import { openContact } from '../lib/contact'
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
                <>
                <ClearCartBar />
                <AnimatePresence initial={false}>
                  {cart.items.map((i) => (
                    <motion.div className="line" key={i.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.2 }}>
                      <div className="thumb">{i.image ? <Photo src={i.image} thumb alt="" /> : <CategoryArt slug={i.category} />}</div>
                      <div className="li-info">
                        <strong>{i.title.split('|')[0].trim()}</strong>
                        {i.title.includes('|') && <small className="ci-spec">{i.title.split('|').slice(1).map((x) => x.trim()).join(' · ')}</small>}
                        {i.modality && <span className="li-mod">{modalityLabel(i.modality)}</span>}
                      </div>
                      <div className="li-side">
                        <Price value={i.price} size="sm" />
                        <button className="icon-btn" onClick={() => cart.remove(i.id)} aria-label={`Quitar ${i.title}`}>
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                </>
              )}
            </div>

            <footer>
              <div className="total">
                <span>Total referencial</span>
                <Price value={cart.total} size="md" />
              </div>
              <button type="button" className="btn wa big" disabled={!cart.items.length} onClick={() => openContact({ mode: 'order' })}>
                <WhatsAppIcon size={19} /> Enviar pedido por WhatsApp
              </button>
              <small>No pagas en línea: coordinas con un asesor.</small>
            </footer>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

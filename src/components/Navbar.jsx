import { useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, CircleHelp, Menu, ShoppingBag, User, X } from 'lucide-react'
import { toggleTheme } from '../lib/theme'
import { useCart } from '../lib/cart'
import { useGuide } from '../lib/guide'
import { Wordmark } from './ui/Brand'

const links = [
  ['/catalogo?categoria=macbook-pro', 'MacBook Pro', 'macbook-pro'],
  ['/catalogo?categoria=macbook-air', 'MacBook Air', 'macbook-air'],
  ['/catalogo?categoria=macbook-neo', 'Neo', 'macbook-neo'],
  ['/catalogo?categoria=ipad', 'iPad', 'ipad'],
  ['/catalogo?categoria=accesorios', 'Accesorios', 'accesorios'],
]

export default function Navbar() {
  const cart = useCart()
  const guide = useGuide()
  const themeBtn = useRef(null)
  const [menu, setMenu] = useState(false)
  const { search, pathname } = useLocation()
  const current = pathname === '/catalogo' ? new URLSearchParams(search).get('categoria') : null

  return (
    <>
      <header className="nav">
        <div className="nav-in">
          <Link to="/" className="brand" onClick={() => setMenu(false)} aria-label="MacBoom, inicio">
            <Wordmark />
          </Link>

          <nav className="nav-links" aria-label="Principal">
            {links.map(([to, label, slug]) => (
              <NavLink key={to} to={to} className={current === slug ? 'active' : ''} end>
                {label}
              </NavLink>
            ))}
            <NavLink to="/asesoria">Asesoría</NavLink>
          </nav>

          <div className="nav-actions">
            <button className="icon-btn hide-sm" onClick={() => guide.setOpen(true)} aria-label="Ver la guía de compra" title="Guía de compra">
              <CircleHelp size={19} />
            </button>
            <button ref={themeBtn} className="icon-btn" onClick={() => toggleTheme(themeBtn.current)} aria-label="Cambiar entre modo claro y oscuro" title="Modo claro / oscuro">
              <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
              </svg>
            </button>
            <Link to="/cuenta" className="icon-btn hide-sm" aria-label="Mi cuenta" title="Mi cuenta">
              <User size={19} />
            </Link>
            <button className="cart-btn" onClick={() => cart.setOpen(true)} aria-label={`Mi pedido, ${cart.items.length} equipos`}>
              <ShoppingBag size={17} />
              <span className="lbl">Mi pedido</span>
              {cart.items.length > 0 && <span className="count">{cart.items.length}</span>}
            </button>
            <button className="icon-btn menu-btn" onClick={() => setMenu((m) => !m)} aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu}>
              {menu ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div className="mnav" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {[...links.map(([to, label]) => [to, label]), ['/asesoria', 'Asesoría'], ['/como-comprar', 'Cómo comprar'], ['/seguimiento', 'Seguir mi pedido'], ['/cuenta', 'Mi cuenta']].map(([to, label], i) => (
              <motion.div key={to} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }}>
                <Link to={to} onClick={() => setMenu(false)}>
                  {label} <ArrowUpRight size={22} />
                </Link>
              </motion.div>
            ))}
            <button className="btn big" style={{ marginTop: '1.2rem' }} onClick={() => (setMenu(false), guide.setOpen(true))}>
              <CircleHelp size={18} /> Ver la guía de compra
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

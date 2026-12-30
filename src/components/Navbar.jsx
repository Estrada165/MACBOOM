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
              <NavLink key={to} to={to} className={() => (current === slug ? 'active' : '')} end>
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
          <motion.div className="mnav-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onMouseDown={(e) => e.target === e.currentTarget && setMenu(false)}>
          <motion.nav className="mnav" initial={{ opacity: 0, y: -12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
            <p className="mn-h">Equipos</p>
            <div className="mn-grid">
              {links.map(([to, label], i) => (
                <motion.div key={to} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}>
                  <Link to={to} onClick={() => setMenu(false)}>{label}</Link>
                </motion.div>
              ))}
            </div>
            <p className="mn-h">Tu compra</p>
            <div className="mn-list">
              {[['/seguimiento', 'Seguir mi pedido'], ['/cuenta', 'Mi cuenta'], ['/como-comprar', 'Cómo comprar'], ['/asesoria', 'Asesoría gratuita']].map(([to, label]) => (
                <Link key={to} to={to} onClick={() => setMenu(false)}>{label} <ArrowUpRight size={17} /></Link>
              ))}
            </div>
            <div className="mn-act">
              <button className="btn" onClick={() => (setMenu(false), guide.setOpen(true))}><CircleHelp size={17} /> Guía</button>
              <button className="btn primary" onClick={() => (setMenu(false), window.dispatchEvent(new Event('mb:assistant')))}>Preguntar a MacAI</button>
            </div>
          </motion.nav>
        </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

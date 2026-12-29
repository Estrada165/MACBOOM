import { useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { toggleTheme } from '../lib/theme'
import { useCart } from '../lib/cart'

const links = [
  ['/catalogo?categoria=macbook-pro', 'MacBook Pro'],
  ['/catalogo?categoria=macbook-air', 'MacBook Air'],
  ['/catalogo?categoria=ipad', 'iPad'],
  ['/catalogo?categoria=accesorios', 'Accesorios'],
  ['/asesoria', 'Asesoría'],
]

export default function Navbar() {
  const cart = useCart()
  const themeBtn = useRef(null)
  const [menu, setMenu] = useState(false)

  return (
    <header className="nav">
      <div className="nav-in">
        <Link to="/" className="brand" onClick={() => setMenu(false)}>
          <span className="logo" aria-hidden="true">M</span> MacBoom
        </Link>

        <nav className={`nav-links ${menu ? 'open' : ''}`} aria-label="Principal">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} onClick={() => setMenu(false)}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            ref={themeBtn}
            className="btn icon ghost"
            onClick={() => toggleTheme(themeBtn.current)}
            aria-label="Cambiar entre modo claro y oscuro"
            title="Modo claro / oscuro"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
            </svg>
          </button>
          <Link to="/cuenta" className="btn ghost hide-sm">
            Mi cuenta
          </Link>
          <button className="btn pill" onClick={() => cart.setOpen(true)}>
            Mi pedido
            {cart.items.length > 0 && <span className="count">{cart.items.length}</span>}
          </button>
          <button
            className="btn icon ghost menu-btn"
            onClick={() => setMenu((m) => !m)}
            aria-label="Abrir menú"
            aria-expanded={menu}
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  )
}

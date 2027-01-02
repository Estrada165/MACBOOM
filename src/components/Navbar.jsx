import { useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useSessionUser, displayName, initialOf } from '../lib/auth'
import { ArrowUpRight, CircleHelp, Menu, ShoppingBag, User, X, Moon, Sun } from 'lucide-react'
import { toggleTheme } from '../lib/theme'
import { useCart } from '../lib/cart'
import { useGuide } from '../lib/guide'
import { Wordmark, InstagramIcon, TikTokIcon, FacebookIcon, YouTubeIcon } from './ui/Brand'
import { useSite } from '../lib/site'
import { safeUrl } from '../lib/url'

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
  const me = useSessionUser()
  const { s: site } = useSite()
  const socials = [
    [site.instagram_url, 'Instagram', InstagramIcon],
    [site.tiktok_url, 'TikTok', TikTokIcon],
    [site.facebook_url, 'Facebook', FacebookIcon],
    [site.youtube_url, 'YouTube', YouTubeIcon],
  ].map(([u, ...r]) => [safeUrl(u), ...r]).filter(([u]) => u).slice(0, 3)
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
            <NavLink to="/comparar">Comparar</NavLink>
          </nav>

          <div className="nav-actions">
            {socials.length > 0 && (
              <div className="nav-soc hide-sm" aria-label="Redes sociales">
                {socials.map(([url, label, Icon]) => <a key={label} className="icon-btn" href={url} target="_blank" rel="noreferrer" aria-label={label} title={label}><Icon size={18} /></a>)}
              </div>
            )}
            <button className="icon-btn hide-sm" onClick={() => guide.setOpen(true)} aria-label="Ver la guía de compra" title="Guía de compra">
              <CircleHelp size={19} />
            </button>
            <button ref={themeBtn} className="icon-btn" onClick={() => toggleTheme(themeBtn.current)} aria-label="Cambiar entre modo claro y oscuro" title="Cambiar a modo oscuro / claro">
              <Sun size={19} className="ti-sun" /><Moon size={19} className="ti-moon" />
            </button>
            {me ? (
              <Link to="/cuenta" className="nav-av hide-sm" aria-label={`Mi cuenta: ${displayName(me)}`} title={`Mi cuenta · ${displayName(me)}`}>{initialOf(me)}<i aria-hidden="true" /></Link>
            ) : (
              <Link to="/cuenta" className="icon-btn hide-sm" aria-label="Ingresar o crear cuenta" title="Ingresar">
                <User size={19} />
              </Link>
            )}
            <button className="cart-btn" onClick={() => cart.setOpen(true)} aria-label={`Mi pedido, ${cart.items.length} equipos`}>
              <ShoppingBag size={17} />
              <span className="lbl">Mi pedido</span>
              {cart.items.length > 0 && <span className="count">{cart.items.length}</span>}
            </button>
            <button className="icon-btn menu-btn" onClick={() => setMenu((m) => !m)} aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu}>
              {me && !menu && <i className="menu-dot" aria-hidden="true" />}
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
              {[['/seguimiento', 'Seguir mi pedido'], ['/cuenta', me ? `Mi cuenta · ${displayName(me)}` : 'Ingresar o crear cuenta'], ['/como-comprar', 'Cómo comprar'], ['/comparar', 'Comparar equipos'], ['/asesoria', 'Asesoría gratuita']].map(([to, label]) => (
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

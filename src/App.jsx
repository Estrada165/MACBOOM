import { Suspense, lazy, useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import LiveBanner from './components/LiveBanner'
import CartDrawer from './components/CartDrawer'
import ContactModal from './components/ContactModal'
import Assistant from './components/Assistant'
import Intro from './components/Intro'
import ReviewPrompt from './components/ReviewPrompt'
import Onboarding from './components/Onboarding'
import { GUIDE_KEY, useGuide } from './lib/guide'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import Product from './pages/Product'

// El panel se descarga solo cuando alguien entra a /admin (no pesa en la tienda pública)
const Admin = lazy(() => import('./pages/Admin'))
// Páginas menos frecuentes: se descargan al entrar, la tienda inicial pesa menos
const Tracking = lazy(() => import('./pages/Tracking'))
const Account = lazy(() => import('./pages/Account'))
const Compare = lazy(() => import('./pages/Compare'))
const HowToBuy = lazy(() => import('./pages/Info').then((m) => ({ default: m.HowToBuy })))
const Shipping = lazy(() => import('./pages/Info').then((m) => ({ default: m.Shipping })))
const Advice = lazy(() => import('./pages/Info').then((m) => ({ default: m.Advice })))

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// Primera visita: la marca se dibuja y enseguida se abre la guía de compra (una sola vez).
function FirstVisit() {
  const { pathname } = useLocation()
  const guide = useGuide()
  const skip = pathname.startsWith('/admin') || pathname.startsWith('/seguimiento')
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [intro, setIntro] = useState(() => {
    try {
      return !skip && !reduce && !sessionStorage.getItem('mb-intro')
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (!intro) return
    try { sessionStorage.setItem('mb-intro', '1') } catch {}
    const t = setTimeout(() => setIntro(false), 2200)
    return () => clearTimeout(t)
  }, [intro])

  useEffect(() => {
    if (intro || skip) return
    let seen = true
    try { seen = !!localStorage.getItem(GUIDE_KEY) } catch {}
    if (seen) return
    const t = setTimeout(() => guide.setOpen(true), 450)
    return () => clearTimeout(t)
  }, [intro])

  return <AnimatePresence>{intro && <Intro key="intro" />}</AnimatePresence>
}

export default function App() {
  const admin = useLocation().pathname.startsWith('/admin')
  return (
    <>
      <ScrollTop />
      <FirstVisit />
      <Onboarding />
      {!admin && <LiveBanner />}
      {!admin && <Navbar />}
      <main>
        <Suspense fallback={<div className="wrap section"><div className="skeleton tall" /></div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/producto/:slug" element={<Product />} />
          <Route path="/seguimiento" element={<Tracking />} />
          <Route path="/cuenta" element={<Account />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/como-comprar" element={<HowToBuy />} />
          <Route path="/envios" element={<Shipping />} />
          <Route path="/asesoria" element={<Advice />} />
          <Route path="/comparar" element={<Compare />} />
          <Route path="*" element={<div className="wrap page-head section"><h1>Página no encontrada</h1></div>} />
        </Routes>
        </Suspense>
      </main>
      {!admin && <Footer />}
      {!admin && <CartDrawer />}
      {!admin && <ContactModal />}
      {!admin && <Assistant />}
      {!admin && <ReviewPrompt />}
    </>
  )
}

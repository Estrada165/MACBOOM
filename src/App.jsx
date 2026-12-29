import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import LiveBanner from './components/LiveBanner'
import CartDrawer from './components/CartDrawer'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import Product from './pages/Product'
import Tracking from './pages/Tracking'
import Account from './pages/Account'
import { HowToBuy, Shipping, Advice } from './pages/Info'

// El panel se descarga solo cuando alguien entra a /admin (no pesa en la tienda pública)
const Admin = lazy(() => import('./pages/Admin'))

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <LiveBanner />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/producto/:slug" element={<Product />} />
          <Route path="/seguimiento" element={<Tracking />} />
          <Route path="/cuenta" element={<Account />} />
          <Route path="/admin" element={<Suspense fallback={<div className="wrap section"><div className="skeleton tall" /></div>}><Admin /></Suspense>} />
          <Route path="/como-comprar" element={<HowToBuy />} />
          <Route path="/envios" element={<Shipping />} />
          <Route path="/asesoria" element={<Advice />} />
          <Route path="*" element={<div className="wrap section"><h1>Página no encontrada</h1></div>} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
    </>
  )
}

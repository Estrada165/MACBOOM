import './lib/install'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import App from './App'
import { CartProvider } from './lib/cart'
import { GuideProvider } from './lib/guide'
import { SiteProvider } from './lib/site'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <SiteProvider>
          <GuideProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </GuideProvider>
        </SiteProvider>
      </BrowserRouter>
    </MotionConfig>
  </React.StrictMode>
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

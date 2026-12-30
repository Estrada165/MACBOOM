import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { wa } from '../config'
import { usePayments } from '../lib/hooks'
import { Wordmark } from './ui/Brand'

export default function Footer() {
  const pays = usePayments()
  return (
    <footer className="footer">
      <div className="wrap foot-grid">
        <div>
          <Wordmark />
          <p>Equipos Apple revisados, con garantía. Boleta o factura. Tienda en Ica, envíos a todo el Perú.</p>
        </div>
        <div>
          <h4>Comprar</h4>
          <Link to="/catalogo">Catálogo</Link>
          <Link to="/como-comprar">Cómo comprar</Link>
          <Link to="/envios">Envíos</Link>
          <Link to="/asesoria">Asesoría gratuita</Link>
        </div>
        <div>
          <h4>Tu pedido</h4>
          <Link to="/seguimiento">Seguir mi pedido</Link>
          <Link to="/cuenta">Mi cuenta</Link>
        </div>
        <div>
          <h4>Contacto</h4>
          <a href={wa('Hola MacBoom, quiero asesoría para elegir un equipo.')} target="_blank" rel="noreferrer">
            WhatsApp <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
      {pays.length > 0 && (
        <div className="wrap pay-row" aria-label="Medios de pago">
          <span>Medios de pago</span>
          {pays.map((m) => (m.logo_url ? <img key={m.id} src={m.logo_url} alt={m.label} title={m.label} loading="lazy" /> : <b key={m.id}>{m.label}</b>))}
        </div>
      )}
      <div className="wrap legal">© 2026 MacBoom · Precios en soles</div>
    </footer>
  )
}

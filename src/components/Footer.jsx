import { Link } from 'react-router-dom'
import { wa } from '../config'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap foot-grid">
        <div>
          <strong>MacBoom</strong>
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
            WhatsApp
          </a>
        </div>
      </div>
      <div className="wrap legal">© 2026 MacBoom · Precios en soles</div>
    </footer>
  )
}

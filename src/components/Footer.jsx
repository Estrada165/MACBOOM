import { Link } from 'react-router-dom'
import { ArrowRight, CircleHelp, Clock, MapPin, PackageSearch, Store, Truck, User, Scale } from 'lucide-react'
import { openContact } from '../lib/contact'
import { wa } from '../config'
import { usePayments } from '../lib/hooks'
import { payIcon } from './ui/PayIcon'
import { groupPayments } from '../lib/pay'
import { useGuide } from '../lib/guide'
import { useSite } from '../lib/site'
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon, Wordmark, YouTubeIcon } from './ui/Brand'


export default function Footer() {
  const pays = usePayments()
  const guide = useGuide()
  const { s } = useSite()
  const social = [
    [s.instagram_url, 'Instagram', InstagramIcon],
    [s.tiktok_url, 'TikTok', TikTokIcon],
    [s.facebook_url, 'Facebook', FacebookIcon],
    [s.youtube_url, 'YouTube', YouTubeIcon],
  ].filter(([u]) => u)

  return (
    <footer className="footer">
      <div className="foot-rule" aria-hidden="true" />
      <div className="wrap">
        <div className="foot-cta">
          <div>
            <h3>¿Dudas para elegir tu equipo?</h3>
            <p>Te asesoramos gratis y sin compromiso, con una persona real, por WhatsApp.</p>
          </div>
          <div className="row">
            <button type="button" className="btn primary big" onClick={() => openContact({ mode: 'consulta', title: 'Te asesoramos gratis', subject: 'asesoría para elegir un equipo' })}>
              <WhatsAppIcon size={18} /> Escribir ahora
            </button>
            <Link className="btn big" to="/catalogo">Ver catálogo <ArrowRight size={18} /></Link>
          </div>
        </div>

        <div className="foot-grid">
          <div>
            <Wordmark />
            <p>Equipos Apple revisados, con garantía. Boleta o factura. Tienda en Ica, envíos a todo el Perú.</p>
            <div className="foot-contact" aria-label="Redes y contacto">
              {social.length > 0 && (
                <div className="fc-soc">
                  {social.map(([url, label, Icon]) => (
                    <a key={label} href={url} target="_blank" rel="noreferrer"><Icon size={18} /><span>{label}</span></a>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div>
            <h4>Comprar</h4>
            <Link className="lk" to="/catalogo"><Store size={16} /> Catálogo</Link>
            <Link className="lk" to="/comparar"><Scale size={16} /> Comparar equipos</Link>
            <Link className="lk" to="/como-comprar"><CircleHelp size={16} /> Cómo comprar</Link>
            <Link className="lk" to="/envios"><Truck size={16} /> Envíos</Link>
          </div>
          <div>
            <h4>Tu pedido</h4>
            <Link className="lk" to="/seguimiento"><PackageSearch size={16} /> Seguir mi pedido</Link>
            <Link className="lk" to="/cuenta"><User size={16} /> Mi cuenta</Link>
            <button className="lk" onClick={() => guide.setOpen(true)}><CircleHelp size={16} /> Guía de compra</button>
          </div>
          <div>
            <h4>La tienda</h4>
            <div className="foot-info">
              <div><MapPin size={17} /><span>{s.address || 'Ica, Perú'}<small>Atención en tienda</small></span></div>
              <div><Clock size={17} /><span>{s.hours || 'Escríbenos para coordinar tu visita'}<small>Horario</small></span></div>
              <div><Truck size={17} /><span>Envíos con Shalom<small>A todo el Perú, con seguimiento</small></span></div>
            </div>
          </div>
        </div>


        {pays.length > 0 && (
          <div className="pay-row" aria-label="Medios de pago">
            <span>Medios de pago</span>
            {groupPayments(pays).map((m) => {
              const Icon = payIcon(m.kind)
              return m.logo_url ? <img key={m.key} src={m.logo_url} alt={m.name} title={m.name} loading="lazy" /> : <b key={m.key}><Icon size={15} />{m.name}</b>
            })}
          </div>
        )}

        <div className="legal">
          <span>© 2026 MacBoom · Precios en soles</span>
        </div>
      </div>
    </footer>
  )
}

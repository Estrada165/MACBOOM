import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUp, BadgeCheck, CircleHelp, Clock, CreditCard, Landmark, MapPin, PackageSearch, Receipt, ShieldCheck, Store, Truck, User } from 'lucide-react'
import { wa } from '../config'
import { usePayments } from '../lib/hooks'
import { useGuide } from '../lib/guide'
import { useSite } from '../lib/site'
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon, Wordmark, YouTubeIcon } from './ui/Brand'

const TRUST = [
  [BadgeCheck, 'Revisado y probado', 'Equipo por equipo'],
  [ShieldCheck, 'Garantía incluida', 'Con fecha a la vista'],
  [Receipt, 'Boleta o factura', 'Según cada ficha'],
  [Truck, 'Envíos con Shalom', 'A todo el Perú'],
]

const kindIcon = (k) => (k === 'tarjeta' ? CreditCard : Landmark)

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
      <div className="wrap">
        <div className="foot-cta">
          <div>
            <h3>¿Dudas para elegir tu equipo?</h3>
            <p>Te asesoramos gratis y sin compromiso, con una persona real, por WhatsApp.</p>
          </div>
          <div className="row">
            <a className="btn primary big" href={wa('Hola MacBoom, quiero asesoría para elegir un equipo.')} target="_blank" rel="noreferrer">
              <WhatsAppIcon size={18} /> Escribir ahora
            </a>
            <Link className="btn big" to="/catalogo">Ver catálogo <ArrowRight size={18} /></Link>
          </div>
        </div>

        <div className="foot-grid">
          <div>
            <Wordmark />
            <p>Equipos Apple revisados, con garantía. Boleta o factura. Tienda en Ica, envíos a todo el Perú.</p>
            <div className="social" aria-label="Redes y contacto">
              <a className="wa" href={wa('Hola MacBoom')} target="_blank" rel="noreferrer" aria-label="WhatsApp" title="WhatsApp"><WhatsAppIcon size={19} /></a>
              {social.map(([url, label, Icon]) => (
                <a key={label} href={url} target="_blank" rel="noreferrer" aria-label={label} title={label}><Icon size={19} /></a>
              ))}
            </div>
          </div>
          <div>
            <h4>Comprar</h4>
            <Link className="lk" to="/catalogo"><Store size={16} /> Catálogo</Link>
            <Link className="lk" to="/como-comprar"><CircleHelp size={16} /> Cómo comprar</Link>
            <Link className="lk" to="/envios"><Truck size={16} /> Envíos</Link>
            <Link className="lk" to="/asesoria"><WhatsAppIcon size={16} /> Asesoría gratuita</Link>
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
              <div><WhatsAppIcon size={17} /><span>Respuesta por WhatsApp<small>Asesoría sin costo</small></span></div>
            </div>
          </div>
        </div>

        <ul className="foot-trust">
          {TRUST.map(([Icon, t, d]) => (
            <li key={t}><span className="ic"><Icon size={17} /></span><span>{t}<small>{d}</small></span></li>
          ))}
        </ul>

        {pays.length > 0 && (
          <div className="pay-row" aria-label="Medios de pago">
            <span>Medios de pago</span>
            {pays.map((m) => {
              const Icon = kindIcon(m.kind)
              return m.logo_url ? <img key={m.id} src={m.logo_url} alt={m.label} title={m.label} loading="lazy" /> : <b key={m.id}><Icon size={15} />{m.label}</b>
            })}
          </div>
        )}

        <div className="legal">
          <span>© 2026 MacBoom · Precios en soles</span>
          <button className="up" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={14} /> Volver arriba</button>
        </div>
      </div>
    </footer>
  )
}

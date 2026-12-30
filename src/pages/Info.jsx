import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { MODALITIES, wa } from '../config'
import { ModalityBadge } from '../components/Badges'
import Reveal from '../components/ui/Reveal'
import Faq from '../components/Faq'
import { WhatsAppIcon } from '../components/ui/Brand'

const Steps = ({ items }) => (
  <ol className="steps">
    {items.map(([t, d], i) => (
      <Reveal as="li" key={t} delay={Math.min(i * 0.05, 0.25)} y={14}>
        <span>{String(i + 1).padStart(2, '0')}</span>
        <div>
          <h3>{t}</h3>
          <p>{d}</p>
        </div>
      </Reveal>
    ))}
  </ol>
)

export function HowToBuy() {
  return (
    <div className="wrap page-head section narrow">
      <p className="eyebrow">Guía</p>
      <h1>Cómo comprar</h1>
      <p className="lead">Un proceso simple, con garantía y comprobante en cada compra.</p>
      <Steps
        items={[
          ['Explora el catálogo', 'Filtra por categoría y elige la modalidad que se ajuste a lo que buscas.'],
          ['Escríbenos por WhatsApp', 'Cada equipo tiene un botón directo para reservar o cotizar.'],
          ['Coordina el pago', 'Yape, Plin, transferencia o tarjeta. Te indicamos el adelanto según la modalidad.'],
          ['Sigue tu pedido', 'Desde tu enlace o tu cuenta ves pagos, importación y envío en tiempo real.'],
        ]}
      />
      <h2>Tres formas de comprar</h2>
      <div className="modes" style={{ marginBottom: '1.6rem' }}>
        {Object.entries(MODALITIES).map(([k, m]) => (
          <div key={k} className="mode"><ModalityBadge modality={k} /><p>{m.desc}</p></div>
        ))}
      </div>
      <h2>Preguntas frecuentes</h2>
      <Faq />
      <p style={{ marginTop: '1.6rem' }}><Link className="link" to="/envios">¿Vives fuera de Ica? Mira cómo coordinamos el envío <ArrowRight size={15} /></Link></p>
    </div>
  )
}

export function Shipping() {
  return (
    <div className="wrap page-head section narrow">
      <p className="eyebrow">Shalom</p>
      <h1>Envíos a todo el Perú</h1>
      <p className="lead">Tu equipo, hasta la puerta de tu agencia Shalom, con seguimiento.</p>
      <Steps
        items={[
          ['Videollamada de verificación', 'Te mostramos el equipo y verificamos su funcionamiento antes de que decidas.'],
          ['Abono para reservar', 'Una vez elegido el producto, abonas el adelanto acordado para reservarlo.'],
          ['Embalaje y envío', 'Confirmado el pago, embalamos el equipo de forma segura y lo enviamos por Shalom.'],
          ['Comprobante y seguimiento', 'Te enviamos el comprobante y el número de seguimiento para que lo rastrees.'],
          ['Pago del saldo', 'Al llegar el equipo a tu ciudad, pagas el saldo pendiente.'],
          ['Clave de recojo', 'Confirmado el pago final, se libera tu clave en el seguimiento para retirarlo en la agencia.'],
        ]}
      />
      <a className="btn wa big" href={wa('Hola MacBoom, quiero coordinar el envío de un equipo a provincia.')} target="_blank" rel="noreferrer">
        <WhatsAppIcon size={19} /> Coordinar mi envío por WhatsApp
      </a>
    </div>
  )
}

export function Advice() {
  return (
    <div className="wrap page-head section narrow">
      <p className="eyebrow">Sin compromiso</p>
      <h1>Te ayudamos a elegir</h1>
      <p className="lead">
        Escríbenos por WhatsApp y conversas con alguien del equipo, no con un bot. Te decimos qué equipo te conviene según tu uso y presupuesto, incluso si al final no compras con nosotros.
      </p>
      <Steps
        items={[
          ['Nos cuentas tu uso', 'Para qué lo necesitas, qué programas usas y cuánto quieres invertir.'],
          ['Te damos 2 o 3 opciones', 'Con las diferencias reales entre ellas y su modalidad: stock, preventa o a pedido.'],
          ['Decides con calma', 'Si eliges uno, coordinamos entrega o prueba en tienda. Si no, no pasa nada.'],
        ]}
      />
      <a className="btn wa big" href={wa('Hola MacBoom, quiero asesoría para elegir un equipo.')} target="_blank" rel="noreferrer">
        <WhatsAppIcon size={19} /> Escribir por WhatsApp
      </a>
    </div>
  )
}

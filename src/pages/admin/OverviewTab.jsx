import { useEffect, useState } from 'react'
import { ArrowRight, Check, ClipboardList, Laptop, Percent, QrCode, Star, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useSite } from '../../lib/site'
import Tour from '../../components/Tour'

const count = async (q) => (await q).count ?? 0

export default function OverviewTab({ go }) {
  const { s } = useSite()
  const [d, setD] = useState(null)

  useEffect(() => {
    ;(async () => {
      const head = { count: 'exact', head: true }
      const [open, avail, users, revs, camps, methods, withPhotos] = await Promise.all([
        count(supabase.from('orders').select('id', head).not('status', 'in', '(entregado,cancelado)')),
        count(supabase.from('products').select('id', head).eq('status', 'disponible')),
        count(supabase.from('profiles').select('id', head)),
        count(supabase.from('reviews').select('id', head).eq('status', 'visible')),
        count(supabase.from('campaigns').select('id', head).eq('active', true)),
        count(supabase.from('payment_methods').select('id', head).eq('active', true)),
        supabase.from('products').select('images').neq('images', '{}').limit(1),
      ])
      setD({ open, avail, users, revs, camps, methods, photos: (withPhotos.data || []).length > 0 })
    })()
  }, [])

  const steps = [
    ['Sube el logo de la tienda', !!s.logo_url, 'ajustes'],
    ['Activa al menos un medio de pago', (d?.methods || 0) > 0, 'ajustes'],
    ['Sube fotos reales a tus equipos', !!d?.photos, 'equipos'],
    ['Crea tu primera campaña de ofertas', (d?.camps || 0) > 0, 'ofertas'],
    ['Descarga el QR del catálogo', false, 'compartir'],
  ]
  const done = steps.filter((x) => x[1]).length

  const Stat = ({ Icon, n, label, to }) => (
    <button type="button" className="adm-stat" onClick={() => go(to)}>
      <span><Icon size={19} /></span>
      <b>{d ? n : '—'}</b>
      <small>{label}</small>
    </button>
  )

  return (
    <>
      <Tour id="admin" steps={[
        { sel: '.adm-nav, .adm-bottom', title: 'Tu panel, por secciones', text: 'Aquí están Pedidos, Equipos, Ofertas, Reseñas, Usuarios y más. Todo lo que cambies se refleja al instante en la tienda.' },
        { sel: '.adm-stats', title: 'Un vistazo rápido', text: 'Pedidos abiertos, equipos disponibles, reseñas y usuarios. Toca cualquiera para ir directo.' },
        { sel: '.adm-guide', title: 'Pasos para dejarla lista', text: 'Marca solo lo que ya está hecho. Cada paso te lleva a la sección donde se resuelve.' },
      ]} />
      <div className="adm-stats">
        <Stat Icon={ClipboardList} n={d?.open} label="Pedidos abiertos" to="pedidos" />
        <Stat Icon={Laptop} n={d?.avail} label="Equipos disponibles" to="equipos" />
        <Stat Icon={Star} n={d?.revs} label="Reseñas visibles" to="resenas" />
        <Stat Icon={Users} n={d?.users} label="Usuarios registrados" to="usuarios" />
      </div>

      <section className="adm-box adm-guide">
        <div className="adm-box-h">
          <div><h2>Deja tu tienda lista</h2><p>{done} de {steps.length} pasos completos</p></div>
          <div className="adm-bar" aria-hidden="true"><i style={{ width: `${(done / steps.length) * 100}%` }} /></div>
        </div>
        <ul className="adm-steps">
          {steps.map(([t, ok, to]) => (
            <li key={t}>
              <button type="button" onClick={() => go(to)}>
                <span className={`adm-dot ${ok ? 'ok' : ''}`}>{ok && <Check size={13} />}</span>
                <b>{t}</b>
                <ArrowRight size={16} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="adm-box">
        <div className="adm-box-h"><div><h2>Acciones rápidas</h2><p>Lo que más se hace en el día a día</p></div></div>
        <div className="adm-quick">
          <button type="button" onClick={() => go('pedidos')}><ClipboardList size={20} /><b>Registrar un pedido</b><small>Reserva, pagos y envío</small></button>
          <button type="button" onClick={() => go('equipos')}><Laptop size={20} /><b>Agregar un equipo</b><small>Fotos, precio y batería</small></button>
          <button type="button" onClick={() => go('ofertas')}><Percent size={20} /><b>Crear una oferta</b><small>Con fecha y hora</small></button>
          <button type="button" onClick={() => go('compartir')}><QrCode size={20} /><b>Compartir el catálogo</b><small>QR para tus redes</small></button>
        </div>
      </section>
    </>
  )
}

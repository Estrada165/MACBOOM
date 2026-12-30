import { motion } from 'motion/react'
import { BadgeCheck, Truck } from 'lucide-react'
import { LaptopArt } from './Devices'
import SiteImg from '../ui/SiteImg'
import { DEFAULT_IMAGES, useSite } from '../../lib/site'

const chips = [
  { Icon: BadgeCheck, a: 'Revisado', b: 'y probado', cls: 'k1', d: 0, sig: true },
  { Icon: Truck, a: 'Envío Shalom', b: 'con seguimiento', cls: 'k3', d: 1.4, sig: true },
]

// Insignia fija de garantía.
function Seal() {
  return (
    <motion.div className="seal" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
      <span className="seal-core"><BadgeCheck size={22} /></span>
      <div className="seal-txt">
        <strong>Garantía MacBoom</strong>
        <ul>
          <li>Revisado equipo por equipo</li>
          <li>Batería verificada</li>
          <li>Envío con Shalom</li>
          <li>Ica, Perú</li>
        </ul>
      </div>
    </motion.div>
  )
}

function Fallback() {
  return (
    <div className="hero-scene" aria-hidden="true">
      <div className="disc" />
      <div className="ring" />
      <div className="ring r2" />
      <div className="stage"><LaptopArt variant="pro" /></div>
    </div>
  )
}

export default function HeroScene() {
  const { s } = useSite()
  const src = s.hero_image_url || DEFAULT_IMAGES.hero
  return (
    <div className="hero-photo" aria-hidden="true">
      <motion.div className="frame" initial={{ opacity: 0, y: 40, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
        <SiteImg className="ph" src={src} fallback={<Fallback />} />
        <div className="shade" />
      </motion.div>
      <Seal />
      {chips.map(({ Icon, a, b, cls, d, sig }) => (
        <motion.div key={a} className={`chip-float ${cls}`} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }} transition={{ opacity: { delay: 0.9 + d / 2 }, scale: { delay: 0.9 + d / 2, type: 'spring' }, y: { duration: 5 + d, repeat: Infinity, ease: 'easeInOut', delay: d } }}>
          <span className={`ic ${sig ? 'sig' : ''}`}><Icon size={16} /></span>
          <span>{a}<small>{b}</small></span>
        </motion.div>
      ))}
    </div>
  )
}

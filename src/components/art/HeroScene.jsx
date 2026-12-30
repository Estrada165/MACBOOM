import { motion } from 'motion/react'
import { BadgeCheck, BatteryFull, Truck } from 'lucide-react'
import { LaptopArt } from './Devices'
import SiteImg from '../ui/SiteImg'
import { DEFAULT_IMAGES, useSite } from '../../lib/site'

const chips = [
  { Icon: BadgeCheck, a: 'Revisado', b: 'y probado', cls: 'k1', d: 0, sig: true },
  { Icon: BatteryFull, a: 'Batería', b: 'verificada', cls: 'k2', d: 0.8, sig: false },
  { Icon: Truck, a: 'Envío Shalom', b: 'con seguimiento', cls: 'k3', d: 1.4, sig: true },
]

// Sello circular que gira: texto sobre una circunferencia.
function Seal() {
  return (
    <motion.div className="seal" initial={{ opacity: 0, scale: 0.6, rotate: -40 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 1.1, type: 'spring', stiffness: 120, damping: 14 }}>
      <svg viewBox="0 0 120 120" className="seal-ring" aria-hidden="true">
        <defs>
          <path id="seal-path" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
        </defs>
        <text>
          <textPath href="#seal-path" startOffset="0" textLength="268" lengthAdjust="spacing">REVISADO · PROBADO · GARANTÍA · ICA · PERÚ ·</textPath>
        </text>
      </svg>
      <span className="seal-core"><BadgeCheck size={26} /></span>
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
        <span className="frame-tag">Ica · Perú</span>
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

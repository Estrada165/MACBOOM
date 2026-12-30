import { motion } from 'motion/react'
import { BadgeCheck, BatteryFull, ShieldCheck, Truck } from 'lucide-react'
import { LaptopArt } from './Devices'

const chips = [
  { Icon: BatteryFull, a: 'Batería', b: 'verificada', style: { left: '-3%', top: '16%' }, d: 0, sig: false },
  { Icon: BadgeCheck, a: 'Revisado', b: 'y probado', style: { right: '-2%', top: '8%' }, d: 0.6, sig: true },
  { Icon: Truck, a: 'Envío Shalom', b: 'con seguimiento', style: { left: '2%', bottom: '8%' }, d: 1.1, sig: false },
  { Icon: ShieldCheck, a: 'Garantía', b: 'incluida', style: { right: '0%', bottom: '14%' }, d: 1.6, sig: true },
]

export default function HeroScene() {
  return (
    <div className="hero-scene" aria-hidden="true">
      <div className="disc" />
      <div className="ring" />
      <div className="ring r2" />
      <motion.div className="stage" initial={{ opacity: 0, y: 40, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 1, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
        <LaptopArt variant="pro" />
      </motion.div>
      {chips.map(({ Icon, a, b, style, d, sig }) => (
        <motion.div key={a} className="chip-float" style={style} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }} transition={{ opacity: { delay: 0.9 + d / 2 }, scale: { delay: 0.9 + d / 2, type: 'spring' }, y: { duration: 5 + d, repeat: Infinity, ease: 'easeInOut', delay: d } }}>
          <span className={`ic ${sig ? 'sig' : ''}`}><Icon size={16} /></span>
          <span>{a}<small>{b}</small></span>
        </motion.div>
      ))}
    </div>
  )
}

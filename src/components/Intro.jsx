import { motion } from 'motion/react'
import { LogoMark } from './ui/Brand'

// Primera impresión: la marca se dibuja y se abre como una cortina. Solo una vez por visita.
export default function Intro() {
  return (
    <motion.div className="intro" initial={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }} aria-hidden="true">
      <div className="intro-in">
        <LogoMark size={72} draw />
        <div className="intro-word">
          {'MacBoom'.split('').map((ch, i) => (
            <span key={i} style={{ animationDelay: `${0.5 + i * 0.045}s` }}>{ch}</span>
          ))}
        </div>
        <div className="intro-sub">Equipos Apple revisados</div>
      </div>
    </motion.div>
  )
}

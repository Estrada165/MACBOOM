import { motion } from 'motion/react'
import { LaptopArt } from './Devices'
import SiteImg from '../ui/SiteImg'
import { DEFAULT_IMAGES, useSite } from '../../lib/site'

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
  const { s, ready } = useSite()
  // Hasta saber si la tienda subió su foto no se muestra la de respaldo (evita el parpadeo)
  const src = s.hero_image_url || (ready ? DEFAULT_IMAGES.hero : '')
  return (
    <div className="hero-photo" aria-hidden="true">
      <motion.div className="frame" initial={{ opacity: 0, y: 40, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
        {src ? <SiteImg className="ph" src={src} fallback={<Fallback />} /> : <Fallback />}
        <div className="shade" />
      </motion.div>
    </div>
  )
}

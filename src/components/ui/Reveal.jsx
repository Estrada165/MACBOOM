import { motion } from 'motion/react'

// Aparece suavemente al entrar en pantalla (respeta "reducir movimiento" vía CSS/MotionConfig).
export default function Reveal({ children, delay = 0, y = 22, as = 'div', className = '', ...rest }) {
  const Tag = motion[as] || motion.div
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.2, 0.7, 0.2, 1] }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

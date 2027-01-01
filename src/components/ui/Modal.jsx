import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useScrollLock } from '../../lib/scrollLock'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

// Ventana centrada y enmarcada. El contenido hace scroll por dentro; la cabecera y el pie quedan fijos.
export default function Modal({ open = true, onClose, title, subtitle, size = 'md', footer, children, hideClose, className = '', label }) {
  const panel = useRef(null)
  const last = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useScrollLock(open)

  useEffect(() => {
    if (!open) return
    last.current = document.activeElement
    const t = setTimeout(() => {
      if (panel.current && !panel.current.contains(document.activeElement)) panel.current.focus()
    }, 30)
    const onKey = (e) => {
      if (e.key === 'Escape' && closeRef.current) {
        e.stopPropagation()
        closeRef.current()
      }
      if (e.key === 'Tab' && panel.current) {
        const els = [...panel.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)
        if (!els.length) return
        const first = els[0]
        const lastEl = els[els.length - 1]
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      last.current?.focus?.()
    }
  }, [open])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="dlg-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
        >
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={label || title}
            className={`dlg dlg-${size} ${className}`}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            {(title || !hideClose) && (
              <header className="dlg-head">
                <div>
                  {title && <h3>{title}</h3>}
                  {subtitle && <p>{subtitle}</p>}
                </div>
                {!hideClose && (
                  <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
                    <X size={18} />
                  </button>
                )}
              </header>
            )}
            <div className="dlg-body">{children}</div>
            {footer && <footer className="dlg-foot">{footer}</footer>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}

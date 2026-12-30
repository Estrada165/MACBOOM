import { Children, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown } from 'lucide-react'

// Lista desplegable propia. Se usa igual que un <select> nativo:
//   <Select value={v} onChange={(e) => set(e.target.value)}><option value="a">A</option>…</Select>
const text = (node) => (typeof node === 'string' || typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : '')

export default function Select({ value, onChange, children, disabled, required, className = '', placeholder = 'Elegir…', name, 'aria-label': ariaLabel, id }) {
  const uid = useId()
  const btn = useRef(null)
  const list = useRef(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [pos, setPos] = useState(null)

  const options = useMemo(
    () =>
      Children.toArray(children)
        .filter((c) => isValidElement(c) && c.type === 'option')
        .map((c) => ({ value: String(c.props.value ?? text(c.props.children)), label: text(c.props.children), disabled: !!c.props.disabled })),
    [children]
  )
  const current = options.find((o) => o.value === String(value ?? ''))
  const isPlaceholder = !current || current.value === ''

  const place = () => {
    const r = btn.current?.getBoundingClientRect()
    if (!r) return
    const room = window.innerHeight - r.bottom
    const want = Math.min(280, options.length * 42 + 12)
    const up = room < want + 12 && r.top > room
    setPos({ left: r.left, width: r.width, top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined, max: Math.max(140, (up ? r.top : room) - 18) })
  }

  useLayoutEffect(() => {
    if (open) place()
  }, [open])

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (btn.current?.contains(e.target) || list.current?.contains(e.target)) return
      setOpen(false)
    }
    const t0 = Date.now()
    const onScroll = (e) => {
      if (list.current?.contains(e.target) || Date.now() - t0 < 250) return
      setOpen(false)
    }
    document.addEventListener('mousedown', close)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', close)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', place)
    }
  }, [open])

  useEffect(() => {
    if (open) setActive(Math.max(0, options.findIndex((o) => o.value === String(value ?? ''))))
  }, [open])

  useEffect(() => {
    const ul = list.current
    const el = open && active >= 0 && ul?.querySelector(`[data-i="${active}"]`)
    if (!el) return
    // Desplaza solo la lista (scrollIntoView movería también la página y la cerraría)
    if (el.offsetTop < ul.scrollTop) ul.scrollTop = el.offsetTop - 6
    else if (el.offsetTop + el.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = el.offsetTop + el.offsetHeight - ul.clientHeight + 6
  }, [active, open])

  const pick = (o) => {
    if (o.disabled) return
    onChange?.({ target: { value: o.value, name } })
    setOpen(false)
    btn.current?.focus()
  }

  const step = (d) => {
    let i = active
    for (let n = 0; n < options.length; n++) {
      i = (i + d + options.length) % options.length
      if (!options[i].disabled) return setActive(i)
    }
  }

  const onKey = (e) => {
    if (disabled) return
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        setOpen(true)
      }
      return
    }
    if (e.key === 'ArrowDown') (e.preventDefault(), step(1))
    else if (e.key === 'ArrowUp') (e.preventDefault(), step(-1))
    else if (e.key === 'Home') (e.preventDefault(), setActive(0))
    else if (e.key === 'End') (e.preventDefault(), setActive(options.length - 1))
    else if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), options[active] && pick(options[active]))
    else if (e.key === 'Escape') (e.stopPropagation(), setOpen(false))
    else if (e.key === 'Tab') setOpen(false)
    else if (e.key.length === 1) {
      const i = options.findIndex((o, k) => k > active && o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      if (i >= 0) setActive(i)
    }
  }

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        className={`sel ${open ? 'open' : ''} ${isPlaceholder ? 'is-empty' : ''} ${className}`}
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKey}
      >
        <span>{current && current.value !== '' ? current.label : current?.label || placeholder}</span>
        <ChevronDown size={16} aria-hidden="true" />
        {required && <input className="sel-req" tabIndex={-1} aria-hidden="true" required value={String(value ?? '')} onChange={() => {}} />}
      </button>
      {createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.ul
              ref={list}
              id={`${uid}-list`}
              role="listbox"
              className="sel-list"
              style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.max }}
              initial={{ opacity: 0, y: pos.top === undefined ? 6 : -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.15 }}
            >
              {options.map((o, i) => (
                <li
                  key={o.value + i}
                  data-i={i}
                  role="option"
                  aria-selected={o.value === String(value ?? '')}
                  aria-disabled={o.disabled || undefined}
                  className={`${i === active ? 'on' : ''} ${o.value === '' ? 'ph' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(o)}
                >
                  <span>{o.label}</span>
                  {o.value === String(value ?? '') && <Check size={15} aria-hidden="true" />}
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  )
}

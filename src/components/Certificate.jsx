import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, X } from 'lucide-react'
import { useScrollLock } from '../lib/scrollLock'
import { splitTitle } from './ProductCard'
import { CONDITIONS } from '../config'
import { dateShort } from '../lib/format'
import { Wordmark } from './ui/Brand'
import { useSite } from '../lib/site'
import { fill, rich, tplOf } from '../lib/certTemplate'

const ds = (d) => dateShort(d).replace(/\.$/, '')
const months = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / (30.44 * 864e5)))

const Rich = ({ text }) => rich(text).map((n) => (n.b != null ? <b key={n.i}>{n.b}</b> : <span key={n.i}>{n.t}</span>))

// Hoja del certificado (la misma para la compra real y para la vista previa de Ajustes).
export function CertDoc({ order, s = {}, innerRef, style }) {
  const [name, spec] = splitTitle(order.product.title)
  const from = order.purchase_date || order.created_at
  const norm = (x) => String(x).toLowerCase().replace(/ssd|[^a-z0-9áéíóúñ]/g, '')
  const seen = new Set()
  const lines = [name, ...Object.values(order.product.specs || {}), ...spec.split(' · ')].filter((x) => x && !seen.has(norm(x)) && seen.add(norm(x))).slice(0, 8)
  const seller = { ...(order.seller || {}), ...s }
  const terms = tplOf(seller, 'warranty_terms').split('\n').map((t) => t.trim()).filter(Boolean)
  const m = months(from, order.warranty_until)
  const vars = {
    cliente: order.customer_name.toUpperCase(), dni: order.customer_dni || '', equipo: lines[0], serie: order.product_serial || '',
    meses: `${m} ${m === 1 ? 'mes' : 'meses'}`, fecha_compra: ds(from), fecha_fin: ds(order.warranty_until),
  }
  const T = (k) => fill(tplOf(seller, k), vars)
  return (
    <article className="cert-doc" ref={innerRef} style={style}>
      <header><Wordmark /></header>
      <h2>{T('cert_title')}</h2>
      {(seller.seller_name || seller.seller_ruc) && (
        <p>
          {seller.seller_name && <><b>Razón social (vendedor):</b> {seller.seller_name}<br /></>}
          {seller.seller_ruc && <><b>RUC:</b> {seller.seller_ruc}</>}
        </p>
      )}
      <p>{T('cert_intro')}</p>
      <hr />
      <h3>{T('cert_h_client')}</h3>
      <ul><li><b>Nombre:</b> {vars.cliente}</li>{order.customer_dni && <li><b>DNI:</b> {order.customer_dni}</li>}</ul>
      <hr />
      <h3>{T('cert_h_item')}</h3>
      <ul>
        <li><b>Producto:</b> {lines[0]}</li>
        {lines.slice(1).map((l) => <li key={l}>{l}</li>)}
        {order.product.condition && <li><b>Condición:</b> {CONDITIONS[order.product.condition]}</li>}
        {order.receipt_ref && <li><b>Comprobante:</b> {order.receipt_ref}</li>}
      </ul>
      {order.product_serial && <p><b>Número de serie:</b> {order.product_serial}</p>}
      <hr />
      <h3>{T('cert_h_terms')}</h3>
      <ul>
        <li><Rich text={T('cert_warranty')} /></li>
        {terms.map((t) => <li key={t}><Rich text={fill(t, vars)} /></li>)}
      </ul>
    </article>
  )
}

// Certificado generado con los datos de la compra: se imprime o se guarda en PDF desde el navegador.
export default function Certificate({ order, onClose }) {
  useScrollLock(true)
  const { s } = useSite()

  // La hoja se escala para verse completa en cualquier pantalla.
  const area = useRef(null)
  const doc = useRef(null)
  const [fit, setFit] = useState({ k: 1, w: 680, h: 0 })
  useLayoutEffect(() => {
    const calc = () => {
      if (!area.current || !doc.current) return
      const aw = area.current.clientWidth - 16
      const ah = area.current.clientHeight - 8
      const w = doc.current.offsetWidth
      const h = doc.current.offsetHeight
      const k = Math.max(0.4, window.innerWidth < 700 ? Math.min(1, aw / w) : Math.min(1, aw / w, ah / h))
      setFit({ k, w, h })
    }
    calc()
    const ro = new ResizeObserver(calc)
    ro.observe(area.current)
    window.addEventListener('resize', calc)
    return () => { ro.disconnect(); window.removeEventListener('resize', calc) }
  }, [])

  return createPortal(
    <div className="cert-overlay" role="dialog" aria-modal="true" aria-label="Certificado de garantía">
      <div className="cert-bar">
        <strong>Certificado de garantía</strong>
        <button className="cert-x" onClick={onClose} aria-label="Cerrar"><X size={19} /></button>
      </div>
      <div className="cert-scroll" ref={area}>
        <div className="cert-fit" style={{ width: fit.w * fit.k, height: fit.h * fit.k }}>
        <CertDoc order={order} s={s} innerRef={doc} style={{ transform: `scale(${fit.k})` }} />
        </div>
      </div>
      <div className="cert-actions">
        <button className="btn primary big" onClick={() => window.print()}><Printer size={18} /> Guardar PDF / imprimir</button>
        <button className="btn big cert-close" onClick={onClose}>Cerrar</button>
      </div>
    </div>,
    document.body
  )
}

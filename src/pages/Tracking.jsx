import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Check, Copy, Eye, EyeOff, FileText, Gift, KeyRound, MapPin, PackageCheck, QrCode, Receipt, ShieldCheck, ExternalLink, Tag, Truck, Wand2 } from 'lucide-react'
import ImageViewer from '../components/ImageViewer'
import Stepper from '../components/Stepper'
import Certificate from '../components/Certificate'
import Photo from '../components/Photo'
import { payIcon } from '../components/ui/PayIcon'
import { splitTitle } from '../components/ProductCard'
import { useCatalog } from '../lib/hooks'
import { Link } from 'react-router-dom'
import Price from '../components/ui/Price'
import { WhatsAppIcon } from '../components/ui/Brand'
import { CONDITIONS, EXAMPLE_DNI, EXAMPLE_TOKEN, IMPORT_STEPS, MODALITIES, ORDER_STATUS, SHIP_STEPS, wa } from '../config'
import { getMyTracking, getTracking } from '../lib/data'
import { noDb, supabase } from '../lib/supabase'
import { dateLong, dateShort, dateTime, money } from '../lib/format'
import ProductCard from '../components/ProductCard'

// El enlace lleva solo un token. El DNI se escribe aquí y se valida en el servidor.
export default function Tracking() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const token = params.get('t') || ''
  const isExample = token === EXAMPLE_TOKEN
  const [dni, setDni] = useState('')
  const [order, setOrder] = useState(null)
  const [state, setState] = useState('idle') // idle | loading | notfound | error
  const [showKey, setShowKey] = useState(false)
  const [file, setFile] = useState(null)
  const [copied, setCopied] = useState(-1)
  const [cert, setCert] = useState(false)
  const { products } = useCatalog()

  useEffect(() => {
    setOrder(null)
    setState('idle')
  }, [token])

  // Con sesión iniciada y el pedido vinculado a la cuenta no hace falta el DNI
  useEffect(() => {
    if (noDb || !token) return
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return
      try {
        const mine = await getMyTracking(token)
        if (mine) setOrder(mine)
      } catch {}
    })
  }, [token])

  const submit = async (e) => {
    e?.preventDefault()
    setState('loading')
    try {
      const res = await getTracking(token, dni.trim())
      if (res) {
        setOrder(res)
        setState('idle')
      } else setState('notfound')
    } catch {
      setState('error')
    }
  }

  const go = (e) => {
    e.preventDefault()
    const raw = code.trim()
    if (!raw) return
    let t = raw
    try { t = new URL(raw).searchParams.get('t') || raw } catch {}
    nav(`/seguimiento?t=${encodeURIComponent(t)}`)
  }

  if (!order && !token)
    return (
      <div className="wrap page-head section">
        <div className="trk-land">
          <div className="trk-copy">
            <p className="eyebrow">Seguimiento</p>
            <h1>Sigue tu compra</h1>
            <p className="lead">Tus pagos, la importación y el envío, en un solo lugar.</p>
            <form className="trk-find" onSubmit={go}>
              <label htmlFor="trk-code">Código o enlace de seguimiento</label>
              <div className="trk-field">
                <input id="trk-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Pega aquí el enlace que te enviamos" autoComplete="off" />
                <button className="btn primary" type="submit">Buscar <ArrowRight size={16} /></button>
              </div>
              <p className="trk-help">
                ¿No lo tienes? <a className="link" href={wa('Hola MacBoom, necesito mi enlace de seguimiento.')} target="_blank" rel="noreferrer">Escríbenos por WhatsApp</a> o entra a <Link className="link" to="/cuenta">Mi cuenta</Link> para ver todos tus pedidos.
              </p>
            </form>
          </div>
          <aside className="trk-steps" aria-label="Qué verás en tu seguimiento">
            <h2>Qué verás aquí</h2>
            <ol>
              <li><span><PackageCheck size={18} /></span><div><b>Importación USA → Perú</b><small>Compra, almacén, embarque, aduana y llegada a tienda.</small></div></li>
              <li><span><Truck size={18} /></span><div><b>Envío en Perú</b><small>Guía, entrega a Shalom y código para rastrearlo.</small></div></li>
              <li><span><KeyRound size={18} /></span><div><b>Pagos y clave de recojo</b><small>Cada abono registrado y tu clave al completar el pago.</small></div></li>
            </ol>
            <a className="btn" href={`/seguimiento?t=${EXAMPLE_TOKEN}`}>Ver un pedido de ejemplo <ArrowRight size={16} /></a>
          </aside>
        </div>
      </div>
    )

  if (!order)
    return (
      <div className="wrap page-head section narrow">
        <p className="eyebrow">Seguimiento</p>
        <h1>Sigue tu compra</h1>
        <p className="lead">Tus pagos, la importación y el envío, en un solo lugar.</p>
        {isExample && (

              <div className="demo-hint">
                <p><b>Este es un pedido de ejemplo.</b> Así verá un cliente su compra completa. El DNI es {EXAMPLE_DNI}.</p>
                <button className="btn sm" type="button" onClick={() => setDni(EXAMPLE_DNI)}><Wand2 size={15} /> Usar el DNI de ejemplo</button>
              </div>
            )}
            <form className="glass form" onSubmit={submit}>
              <label>
                Ingresa tu DNI para ver tu pedido
                <input inputMode="numeric" autoComplete="off" maxLength={12} value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))} placeholder="DNI del titular" required />
              </label>
              <button className="btn primary big" disabled={state === 'loading' || dni.length < 8}>
                {state === 'loading' ? 'Buscando…' : <>Ver mi pedido <ArrowRight size={18} /></>}
              </button>
              {state === 'notfound' && <p className="error">No encontramos un pedido con esos datos. Revisa el enlace y tu DNI.</p>}
              {state === 'error' && <p className="error">Hubo un problema de conexión. Intenta de nuevo.</p>}
              <small className="muted"><ShieldCheck size={14} style={{ verticalAlign: '-2px' }} /> Tu DNI se verifica en el servidor y nunca aparece en el enlace.</small>
            </form>
      </div>
    )

  const isPdf = (u) => /\.pdf($|\?)/i.test(u || '')
  const copy = async (t, i) => {
    try {
      await navigator.clipboard.writeText(t)
      setCopied(i)
      setTimeout(() => setCopied(-1), 1600)
    } catch {}
  }
  const left = Math.max(0, order.agreed_price - order.paid)
  const pct = Math.min(100, Math.round((order.paid / order.agreed_price) * 100))
  const done = order.paid >= order.agreed_price
  const [name, spec] = splitTitle(order.product.title)
  const mode = MODALITIES[order.product.modality]
  const known = [...IMPORT_STEPS, ...SHIP_STEPS].map((x) => x.toLowerCase())
  const others = order.events.filter((e) => !known.includes(e.label.toLowerCase()))
  const hasImport = order.events.some((e) => IMPORT_STEPS.map((x) => x.toLowerCase()).includes(e.label.toLowerCase()))
  const hasShip = order.events.some((e) => SHIP_STEPS.map((x) => x.toLowerCase()).includes(e.label.toLowerCase()))
  const hasShalom = order.shalom_order || order.shalom_label_url || order.shalom_ticket_url || order.pickup_key || order.receipt_url || hasShip
  const extras = products.filter((p) => p.category === 'accesorios' && p.status === 'disponible').slice(0, 3)
  const docs = [
    ['Boleta de compra', order.receipt_url, Receipt, 'Aparece cuando emitimos tu comprobante'],
    ['Ticket de Shalom', order.shalom_ticket_url, Truck, 'Se sube al despachar tu equipo'],
    ['Rótulo del envío', order.shalom_label_url, Tag, 'Se sube junto con la guía'],
  ]
  const bought = order.purchase_date || order.created_at

  return (
    <div className="wrap page-head section track">
      {isExample && <div className="demo-hint"><p><b>Pedido de ejemplo.</b> Los datos son ficticios y sirven para mostrar cómo se ve un seguimiento completo.</p></div>}
      <p className="track-hello">Hola <b>{order.customer_name.split(' ')[0]}</b>, esta es tu compra</p>

      <motion.div className="tcard" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <section className="t-head">
          <div className="t-thumb"><Photo src={order.product.images?.[0]} thumb label="" /></div>
          <div className="t-title">
            <h1>{name}</h1>
            {spec && <p>{spec}</p>}
            <span className={`status-badge st-${order.status}`}>{ORDER_STATUS[order.status]}</span>
          </div>
        </section>

        <dl className="t-meta">
          <div><dt>Pedido</dt><dd><code>{order.code}</code></dd></div>
          <div><dt>Modalidad</dt><dd>{mode?.label}</dd></div>
          {order.product.condition && <div><dt>Condición</dt><dd>{CONDITIONS[order.product.condition]}</dd></div>}
          <div><dt>Precio acordado</dt><dd>{money(order.agreed_price)}</dd></div>
        </dl>

        <section className="t-sec">
          <h2 className="t-h"><span className="ic"><Receipt size={16} /></span> Tu compra</h2>
          <div className="row-between t-line">
            <span className="muted">Separado el {dateLong(bought)}</span>
            <span>Abonado <b>{money(order.paid)}</b> de {money(order.agreed_price)}</span>
          </div>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Avance del pago"><i style={{ width: `${pct}%` }} /></div>
          {done && <p className="ok"><Check size={15} style={{ verticalAlign: '-2px' }} /> Pagado al 100%</p>}
          <ul className="plain pay-list">
            {order.payments.map((p, i) => (
              <li key={i}>
                <span>{dateShort(p.paid_at)}{p.reference ? ` · Op. ${p.reference}` : ''}</span>
                <b>{money(p.amount)}</b>
              </li>
            ))}
          </ul>
          {done && order.status === 'entregado' && <p className="ok">Compra completada el {dateShort(order.updated_at).replace(/\.$/, '')}.</p>}
          {order.gift && (
            <p className="gift-line"><Gift size={18} /> {order.gift.name}: {order.gift.delivered ? <b>entregado</b> : <b>se entrega junto con tu equipo</b>}</p>
          )}

          {left > 0 && order.pay_methods?.length > 0 && (
            <>
              <h3 className="t-sub">Cómo pagar tu saldo · <Price value={left} size="sm" /></h3>
              <div className="pay-info">
                {order.pay_methods.map((m, i) => {
                  const Icon = payIcon(m.kind)
                  return (
                    <div className="pay-card" key={i}>
                      {m.logo_url ? <img className="logo" src={m.logo_url} alt={m.label} /> : <span className="pay-ic"><Icon size={20} /></span>}
                      <div>
                        <b>{m.label}</b>
                        {m.holder && <small>A nombre de {m.holder}</small>}
                        {m.account_number && <code>{m.account_number}</code>}
                        {m.cci && <small>CCI <code>{m.cci}</code></small>}
                        <small>Después de pagar, envíanos la captura por WhatsApp.</small>
                      </div>
                      <div className="row" style={{ margin: 0 }}>
                        {m.account_number && (
                          <button className="btn sm" onClick={() => copy(m.account_number, i)}>
                            {copied === i ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar</>}
                          </button>
                        )}
                        {m.qr_url && <button className="btn sm" onClick={() => setFile({ src: m.qr_url, title: `QR ${m.label}` })}><QrCode size={14} /> Ver QR</button>}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </section>

        {hasImport && (
          <section className="t-sec">
            <h2 className="t-h"><span className="ic"><PackageCheck size={16} /></span> Importación · USA → Perú</h2>
            <Stepper steps={IMPORT_STEPS} events={order.events} onFile={(f) => setFile(f)} />
          </section>
        )}

        {(hasShip || hasShalom) && (
          <section className="t-sec">
            <h2 className="t-h"><span className="ic"><MapPin size={16} /></span> Envío en Perú{order.shalom_destination ? ` · ${order.shalom_destination}` : ''}</h2>
            {hasShip && <Stepper steps={SHIP_STEPS} events={order.events} onFile={(f) => setFile(f)} />}
          </section>
        )}

        {hasShalom && (
          <section className="t-sec">
            <h2 className="t-h"><span className="ic"><Tag size={16} /></span> Datos de tu envío Shalom</h2>
            <dl className="t-meta flat">
              <div><dt>N.º de orden</dt><dd>{order.shalom_order || 'Lo agregamos en breve'}{order.shalom_order && <button className="copy-i" onClick={() => copy(order.shalom_order, 99)} aria-label="Copiar"><Copy size={13} /></button>}</dd></div>
              <div><dt>Código</dt><dd>{order.shalom_code || 'Lo agregamos en breve'}</dd></div>
              <div><dt>Serie</dt><dd>{order.shalom_serial || 'Lo agregamos en breve'}</dd></div>
            </dl>
            <div className="shalom-guide">
              <div className="sg-head">
                <span className="ic"><Truck size={17} /></span>
                <div><strong>Cómo ver tu envío en Shalom</strong><small>El estado del paquete en Perú lo muestra Shalom, no esta página.</small></div>
              </div>
              <ol>
                <li><span>1</span><p>Entra a <a className="link" href="https://shalom.com.pe/rastrea" target="_blank" rel="noreferrer">shalom.com.pe/rastrea <ExternalLink size={13} /></a></p></li>
                <li><span>2</span><p>Escribe tu <b>N.° de orden</b> y tu <b>código</b> (están arriba). Verás el estado general.</p></li>
                <li><span>3</span><p>Para ver todo el detalle, <b>regístrate o inicia sesión</b> en Shalom con tu DNI y los mismos datos que nos diste. Solo el titular puede verlo.</p></li>
              </ol>
              <a className="btn sm" href="https://shalom.com.pe/rastrea" target="_blank" rel="noreferrer">Abrir rastreo de Shalom <ExternalLink size={14} /></a>
            </div>
            <div className="doc-grid">
              {docs.map(([label, url, Icon, empty]) =>
                url ? (
                  <button key={label} className="doc-card" onClick={() => (isPdf(url) ? window.open(url, '_blank') : setFile({ src: url, title: label }))}>
                    <span className="doc-prev">{isPdf(url) ? <FileText size={38} /> : <img src={url} alt={label} loading="lazy" />}</span>
                    <span className="doc-foot"><span><Icon size={15} /> {label}</span><em>Ver y ampliar</em></span>
                  </button>
                ) : (
                  <div key={label} className="doc-card empty">
                    <span className="doc-prev"><Icon size={30} /><small>{empty}</small></span>
                    <span className="doc-foot"><span><Icon size={15} /> {label}</span><em>Pendiente</em></span>
                  </div>
                )
              )}
            </div>
            {order.pickup_key ? (
              <div className="key">
                <KeyRound size={20} />
                <div>
                  <small>Clave de recojo</small>
                  <strong>{showKey ? order.pickup_key : '••••'}</strong>
                </div>
                <button className="btn sm" onClick={() => setShowKey((x) => !x)}>
                  {showKey ? <><EyeOff size={15} /> Ocultar</> : <><Eye size={15} /> Mostrar clave</>}
                </button>
              </div>
            ) : (
              <p className="notice">La clave de recojo se libera cuando se confirma el pago completo.</p>
            )}
            {order.pickup_key && <small className="muted">Preséntala con tu DNI en la agencia Shalom para recoger tu equipo. No la compartas con nadie.</small>}
          </section>
        )}

        {others.length > 0 && (
          <section className="t-sec">
            <h2 className="t-h"><span className="ic"><FileText size={16} /></span> Novedades</h2>
            <ol className="timeline">
              {others.map((ev, i) => (
                <li key={i} className={i === others.length - 1 ? 'now' : ''}>
                  <b>{ev.label}</b>
                  <small>{dateTime(ev.at)}</small>
                  {ev.note && <p>{ev.note}</p>}
                  {ev.attachment && (isPdf(ev.attachment)
                    ? <a className="link" href={ev.attachment} target="_blank" rel="noreferrer"><FileText size={15} /> Ver documento (PDF)</a>
                    : <button className="link" onClick={() => setFile({ src: ev.attachment, title: ev.label })}><FileText size={15} /> Ver documento</button>)}
                </li>
              ))}
            </ol>
          </section>
        )}

        {order.warranty_until && (
          <section className="t-sec">
            <h2 className="t-h"><span className="ic"><ShieldCheck size={16} /></span> Garantía</h2>
            <button className="warranty" onClick={() => setCert(true)}>
              <span className="w-ic"><ShieldCheck size={22} /></span>
              <span><b>Ver certificado de garantía</b><small>Válida hasta el {dateShort(order.warranty_until)}</small></span>
              <ArrowRight size={18} />
            </button>
          </section>
        )}

        <p className="t-updated">Actualizado {dateTime(order.updated_at)}</p>
      </motion.div>

      {extras.length > 0 && (
        <section className="t-extras">
          <div className="section-head">
            <div><h2>Complementa tu equipo</h2><p>Accesorios que nuestros clientes usan con su Mac. Agrégalos y te los enviamos juntos.</p></div>
            <Link className="link" to="/catalogo?categoria=accesorios">Ver todos los accesorios <ArrowRight size={15} /></Link>
          </div>
          <div className="grid">{extras.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      <p className="muted center">
        ¿Dudas con tu compra?{' '}
        <a className="link" href={wa(`Hola MacBoom, consulto por mi pedido ${order.code}.`)} target="_blank" rel="noreferrer"><WhatsAppIcon size={15} /> Escríbenos por WhatsApp</a>
      </p>

      {file && <ImageViewer src={file.src} title={file.title} onClose={() => setFile(null)} />}
      {cert && <Certificate order={order} onClose={() => setCert(false)} />}
    </div>
  )
}

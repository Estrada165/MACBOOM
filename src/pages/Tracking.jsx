import { onlyDigits } from '../lib/input'
import { coverage, dueText, schedule } from '../lib/plan'
import { trackingLinkMessage } from '../lib/waText'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Check, ChevronDown, Copy, Eye, EyeOff, FileText, Gift, Handshake, KeyRound, MapPin, PackageCheck, QrCode, Receipt, ShieldCheck, ExternalLink, Tag, Truck, Wallet, Wand2 } from 'lucide-react'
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
import { useSite } from '../lib/site'
import { CONDITIONS, EXAMPLE_DNI, EXAMPLE_TOKEN, IMPORT_STEPS, MEET_STEPS, MODALITIES, SHIP_STEPS, statusLabels, wa } from '../config'
import { getMyTracking, getTracking } from '../lib/data'
import { noDb, supabase } from '../lib/supabase'
import { dateLong, dateShort, dateTime, money } from '../lib/format'
import ProductCard from '../components/ProductCard'
import { safeUrl } from '../lib/url'

const LEARN = [
  ['usa', PackageCheck, 'Importación', 'Sigues tu equipo desde que lo compramos en Estados Unidos hasta que llega a nuestra tienda en Ica.'],
  ['peru', Truck, 'Envío en Perú', 'Ves la guía, la entrega a Shalom y el código para rastrearlo en su web.'],
  ['pagos', KeyRound, 'Pagos y clave', 'Cada abono queda registrado y, con el pago completo, se libera tu clave de recojo.'],
]

// El enlace lleva solo un token. El DNI se escribe aquí y se valida en el servidor.
export default function Tracking() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const token = params.get('t') || ''
  const isExample = token === EXAMPLE_TOKEN
  const { s: site } = useSite()
  const showEx = site.show_examples !== '0'
  const [dni, setDni] = useState('')
  const [order, setOrder] = useState(null)
  const [state, setState] = useState('idle') // idle | loading | notfound | error
  const [showKey, setShowKey] = useState(false)
  const [file, setFile] = useState(null)
  const [copied, setCopied] = useState(-1)
  const [cert, setCert] = useState(false)
  const [route, setRoute] = useState(null)
  const [plan, setPlan] = useState(null)
  const { products } = useCatalog()

  useEffect(() => {
    setOrder(null)
    setState('idle')
  }, [token])

  // Enlace enviado por la tienda con el DNI del titular: abre directo y limpia la barra de direcciones
  useEffect(() => {
    const d = (params.get('d') || '').replace(/\D/g, '')
    if (noDb || !token || !d) return
    setDni(d)
    getTracking(token, d).then((res) => { if (res) setOrder(res) }).catch(() => {})
    const u = new URL(window.location.href)
    u.searchParams.delete('d')
    window.history.replaceState(null, '', u.pathname + u.search)
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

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

  // Plan de cuotas (si la tienda lo armó): se pide con el mismo DNI o con la cuenta vinculada
  useEffect(() => {
    setPlan(null)
    if (noDb || !order || !token) return
    supabase.rpc('get_order_plan', { p_token: token, p_dni: dni.trim() || null }).then(({ data }) => { if (data?.rows?.length) setPlan(data) })
  }, [order]) // eslint-disable-line react-hooks/exhaustive-deps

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
            <span className="trk-badge"><MapPin size={22} /></span>
            <h1>Sigue tu compra</h1>
            <p className="lead">Tus pagos, la importación y el envío, en un solo lugar.</p>
            <form className="trk-find" onSubmit={go}>
              <label htmlFor="trk-code">Código o enlace de seguimiento</label>
              <div className="trk-field">
                <input id="trk-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Pega tu enlace o código" autoComplete="off" />
                <button className="btn primary" type="submit">Buscar <ArrowRight size={16} /></button>
              </div>
              <p className="trk-help">
                ¿Sin enlace? <Link className="link" to="/cuenta?modo=enlace">Recíbelo en tu correo</Link> o <a className="link" href={wa(trackingLinkMessage())} target="_blank" rel="noreferrer">escríbenos</a>.
              </p>
            </form>
          </div>
          <div className="trk-learn">
            <ul className="trk-feats" aria-label="Qué verás en tu seguimiento">
              {LEARN.map(([k, Icon, label, text]) => (
                <li key={k}><span className="ic"><Icon size={20} /></span><div><b>{label}</b><p>{text}</p></div></li>
              ))}
            </ul>
            {showEx && <a className="btn ghost trk-ex" href={`/seguimiento?t=${EXAMPLE_TOKEN}`}>Ver un pedido de ejemplo <ArrowRight size={16} /></a>}
          </div>
        </div>
      </div>
    )

  if (!order)
    return (
      <div className="wrap page-head section narrow">
        <p className="eyebrow">Seguimiento</p>
        <h1>Sigue tu compra</h1>
        <p className="lead">Tus pagos, la importación y el envío, en un solo lugar.</p>
        {isExample && showEx && (

              <div className="demo-hint">
                <p><b>Este es un pedido de ejemplo.</b> Así verá un cliente su compra completa. El DNI es {EXAMPLE_DNI}.</p>
                <button className="btn sm" type="button" onClick={() => setDni(EXAMPLE_DNI)}><Wand2 size={15} /> Usar el DNI de ejemplo</button>
              </div>
            )}
            <form className="glass form" onSubmit={submit}>
              <label>
                Ingresa tu DNI para ver tu pedido
                <input inputMode="numeric" autoComplete="off" maxLength={12} value={dni} onChange={(e) => setDni(onlyDigits(e.target.value, 12))} placeholder="DNI del titular" required />
              </label>
              <button className="btn primary big" disabled={state === 'loading' || dni.length < 8}>
                {state === 'loading' ? 'Buscando…' : <>Ver mi pedido <ArrowRight size={18} /></>}
              </button>
              {state === 'notfound' && <p className="error">No encontramos un pedido con esos datos. Revisa el enlace y tu DNI.</p>}
              {state === 'error' && <p className="error">Hubo un problema de conexión. Intenta de nuevo.</p>}
              <small className="muted"><ShieldCheck size={14} style={{ verticalAlign: '-2px' }} /> Tu DNI se verifica en el servidor y solo lo ve el titular del pedido.</small>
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
  const isMeet = order.delivery_type === 'contraentrega'
  const known = [...IMPORT_STEPS, ...SHIP_STEPS, ...MEET_STEPS].map((x) => x.toLowerCase())
  const others = order.events.filter((e) => !known.includes(e.label.toLowerCase()))
  const hasImport = order.events.some((e) => IMPORT_STEPS.map((x) => x.toLowerCase()).includes(e.label.toLowerCase()))
  const hasShip = order.events.some((e) => SHIP_STEPS.map((x) => x.toLowerCase()).includes(e.label.toLowerCase()))
  const hasShalom = !isMeet && (order.shalom_order || order.shalom_label_url || order.shalom_ticket_url || order.pickup_key || order.receipt_url || hasShip)
  const extras = products.filter((p) => p.category === 'accesorios' && p.status === 'disponible').slice(0, 3)
  const docs = [
    ['Boleta de compra', order.receipt_url, Receipt, 'Aparece cuando emitimos tu comprobante'],
    ['Ticket de Shalom', order.shalom_ticket_url, Truck, 'Se sube al despachar tu equipo'],
    ...(order.shalom_label_url ? [['Rótulo del envío', order.shalom_label_url, Tag, '']] : []),
  ]
  const bought = order.purchase_date || order.created_at
  const shipReached = order.events.some((e) => e.done !== false && SHIP_STEPS.map((x) => x.toLowerCase()).includes(e.label.toLowerCase()))
  const lastKey = isMeet ? 'meet' : 'peru'
  const meetReached = order.events.some((e) => e.done !== false && MEET_STEPS.map((x) => x.toLowerCase()).includes(e.label.toLowerCase()) && e.label.toLowerCase() !== 'equipo separado')
  const routes = [...(hasImport ? [['usa', 'Importación USA → Perú', PackageCheck]] : []), ...(isMeet ? [['meet', 'Entrega en Ica', MapPin]] : (hasShip || hasShalom) ? [['peru', 'Envío en Perú', MapPin]] : [])]
  const curRoute = routes.some((r) => r[0] === route) ? route : (isMeet ? meetReached : shipReached) || !hasImport ? lastKey : 'usa'
  const delivered = order.status === 'entregado'

  return (
    <div className="wrap page-head section track">
      <p className="track-hello">Hola <b>{order.customer_name.split(' ')[0]}</b>, esta es tu compra {isExample && <span className="ex-pill">Pedido de ejemplo</span>}</p>

      <motion.div className="tcard" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <section className="t-hero">
          <div className="t-thumb"><Photo src={order.product.images?.[0]} thumb label="" /></div>
          <div className="t-title">
            <h1>{name}</h1>
            {spec && <p>{spec}</p>}
          </div>
          <div className="t-state">
            <span className={`status-badge st-${order.status}`}>{statusLabels(order.delivery_type)[order.status]}</span>
            <small>{delivered ? `Entregado el ${dateLong(order.updated_at)}` : `Actualizado ${dateTime(order.updated_at)}`}</small>
          </div>
        </section>

        <div className="t-chips">
          <div><small>Pedido</small><b><code>{order.code}</code></b></div>
          <div><small>Precio acordado</small><b>{money(order.agreed_price)}</b></div>
          <div className={done ? 'ok' : ''}><small>Pago</small><b>{done ? <><Check size={15} /> Pago completo</> : `${pct}% pagado`}</b></div>
          <div><small>Modalidad</small><b>{mode?.label}</b></div>
        </div>

        {routes.length > 0 && (
          <section className="t-sec">
            <div className="t-h-row">
              <h2 className="t-h"><span className="ic"><MapPin size={16} /></span> Dónde está tu equipo</h2>
              {routes.length > 1 && (
                <div className="route-tabs" role="tablist">
                  {routes.map(([k, label, Icon]) => (
                    <button key={k} role="tab" aria-selected={curRoute === k} className={curRoute === k ? 'on' : ''} onClick={() => setRoute(k)}><Icon size={15} /> <span>{label}</span></button>
                  ))}
                </div>
              )}
            </div>
            <p className="route-lead">
              {curRoute === 'usa'
                ? 'Tu equipo viaja desde Estados Unidos hasta nuestra tienda en Ica. Toca una etapa para saber qué significa.'
                : curRoute === 'meet'
                ? 'Te entregamos el equipo en persona en Ica. Lo revisas y pagas el saldo al recibirlo. Toca una etapa para saber qué significa.'
                : `De nuestra tienda en Ica a tu agencia Shalom${order.shalom_destination ? ` (${order.shalom_destination})` : ''}. Toca una etapa para saber qué significa.`}
            </p>
            <Stepper key={curRoute} steps={curRoute === 'usa' ? IMPORT_STEPS : curRoute === 'meet' ? MEET_STEPS : SHIP_STEPS} events={order.events} onFile={(f) => setFile(f)} />
          </section>
        )}

        <section className="t-sec">
          <h2 className="t-h"><span className="ic"><Receipt size={16} /></span> Pagos</h2>
          <div className="pay-sum">
            <div className="ps-top">
              <div><small>Abonado</small><strong>{money(order.paid)}</strong></div>
              <div className="ps-pct"><b>{pct}%</b></div>
            </div>
            <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Avance del pago"><i style={{ width: `${pct}%` }} /></div>
            <div className="ps-meta">
              <span><small>Total</small><b>{money(order.agreed_price)}</b></span>
              <span><small>Saldo</small><b>{left > 0 ? money(left) : 'S/ 0.00'}</b></span>
              <span><small>Separado el</small><b>{dateShort(bought)}</b></span>
            </div>
          </div>
          {plan && (() => {
            const cov = coverage(schedule(plan.rows, Number(plan.agreed_price)), Number(order.paid))
            const next = cov.find((c) => c.next)
            return (
              <>
                <h3 className="t-sub">Tu plan de pagos</h3>
                {next ? (
                  <div className="plan-next">
                    <small>Siguiente pago</small>
                    <b>{next.label}</b>
                    <strong>{money(next.remaining)}</strong>
                    {next.due_on && <em>Hasta el {dueText(next.due_on)}</em>}
                  </div>
                ) : <p className="plan-done"><Check size={16} /> Tu plan de pagos está completo.</p>}
                <ol className="plan-list">
                  {cov.map((c, i) => (
                    <li key={i} className={c.state}>
                      <span className="pn">{c.state === 'paid' ? <Check size={13} /> : i + 1}</span>
                      <span className="pt"><b>{c.label}{c.percent != null ? ` · ${Number(c.percent)}%` : ''}</b><small>{c.state === 'paid' ? 'Pagada' : c.state === 'partial' ? `Faltan ${money(c.remaining)}` : 'Pendiente'}</small></span>
                      <b className="pa">{money(c.amount)}</b>
                    </li>
                  ))}
                </ol>
              </>
            )
          })()}
          {order.payments.length > 0 && (
            <>
              <h3 className="t-sub">Abonos registrados</h3>
              <ul className="plain pay-list">
                {order.payments.map((p, i) => (
                  <li key={i}>
                    <span className="pl-n">{i + 1}</span>
                    <span className="pl-d"><b>{dateShort(p.paid_at)}</b>{p.reference && <small>Operación {p.reference}</small>}</span>
                    <b className="pl-a">{money(p.amount)}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
          {order.gift && (
            <div className="gift-card">
              <span className="gi"><Gift size={20} /></span>
              <div><small>Regalo incluido</small><b>{order.gift.name}</b></div>
              <em className={order.gift.delivered ? 'ok' : ''}>{order.gift.delivered ? 'Entregado' : 'Va con tu equipo'}</em>
            </div>
          )}

          {left > 0 && order.pay_methods?.length > 0 && (
            <details className="sg-acc pay-acc">
              <summary>
                <span className="ic"><Wallet size={16} /></span>
                <span className="pa-t"><b>Cómo pagar tu saldo</b><small>{[...new Set(order.pay_methods.map((m) => m.label))].slice(0, 4).join(' · ')}</small></span>
                <Price value={left} size="sm" />
                <ChevronDown size={18} className="chev" />
              </summary>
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
                <small className="muted pa-note">Después de pagar, envíanos la captura por WhatsApp.</small>
              </div>
            </details>
          )}
        </section>

        {isMeet && (
          <section className="t-sec">
            <h2 className="t-h"><span className="ic"><Handshake size={16} /></span> Tu entrega en persona</h2>
            <dl className="sh-data meet-data">
              <div><dt>Punto de encuentro</dt><dd>{order.meet_point || <em>Lo coordinamos contigo por WhatsApp</em>}</dd></div>
              <div><dt>Fecha y hora</dt><dd>{order.meet_at ? `${dateLong(order.meet_at)} · ${new Date(order.meet_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true })}` : <em>Por confirmar</em>}</dd></div>
              <div><dt>Saldo a pagar al recibir</dt><dd><b>{left > 0 ? money(left) : 'S/ 0.00 · ya está pagado'}</b></dd></div>
            </dl>
            {order.meet_note && <p className="notice">{order.meet_note}</p>}
            {order.receipt_url && (
              <div className="doc-grid n1">
                <button className="doc-card" onClick={() => (isPdf(order.receipt_url) ? window.open(order.receipt_url, '_blank', 'noopener,noreferrer') : setFile({ src: order.receipt_url, title: 'Boleta de compra' }))}>
                  <span className="doc-prev">{isPdf(order.receipt_url) ? <FileText size={38} /> : <img src={order.receipt_url} alt="Boleta de compra" loading="lazy" />}</span>
                  <span className="doc-foot"><span><Receipt size={15} /> Boleta de compra</span><em>Ver y ampliar</em></span>
                </button>
              </div>
            )}
            <ul className="meet-tips">
              <li>Revisa el equipo con calma antes de pagar el saldo.</li>
              <li>Lleva tu DNI. Puedes pagar en efectivo, Yape o Plin.</li>
              <li>Si necesitas cambiar el lugar o la hora, escríbenos por WhatsApp.</li>
            </ul>
          </section>
        )}

        {hasShalom && (
          <section className="t-sec">
            <h2 className="t-h"><span className="ic"><Tag size={16} /></span> Tu envío con Shalom</h2>
            <dl className="sh-data">
              <div><dt>N.º de orden</dt><dd>{order.shalom_order || <em>Lo agregamos en breve</em>}{order.shalom_order && <button className="copy-i" onClick={() => copy(order.shalom_order, 99)} aria-label="Copiar"><Copy size={13} /></button>}</dd></div>
              <div><dt>Código</dt><dd>{order.shalom_code || <em>Lo agregamos en breve</em>}</dd></div>
              <div><dt>Serie</dt><dd>{order.shalom_serial || <em>Lo agregamos en breve</em>}</dd></div>
            </dl>

            <details className="sg-acc">
              <summary><span className="ic"><Truck size={16} /></span> Cómo ver el estado en Shalom <ChevronDown size={16} className="chev" /></summary>
              <ol>
                <li><span>1</span><p>Entra a <a className="link" href="https://shalom.com.pe/rastrea" target="_blank" rel="noreferrer">shalom.com.pe/rastrea <ExternalLink size={13} /></a></p></li>
                <li><span>2</span><p>Escribe tu <b>N.° de orden</b> y tu <b>código</b>. Verás el estado general.</p></li>
                <li><span>3</span><p>Para el detalle completo, <b>inicia sesión en Shalom</b> con tu DNI y los datos que nos diste. Solo el titular puede verlo.</p></li>
              </ol>
              <a className="btn sm" href="https://shalom.com.pe/rastrea" target="_blank" rel="noreferrer">Abrir rastreo de Shalom <ExternalLink size={14} /></a>
            </details>

            <div className={`doc-grid n${docs.length}`}>
              {docs.map(([label, url, Icon, empty]) =>
                url ? (
                  <button key={label} className="doc-card" onClick={() => (isPdf(url) ? window.open(url, '_blank', 'noopener,noreferrer') : setFile({ src: url, title: label }))}>
                    <span className="doc-prev">{isPdf(url) ? <FileText size={38} /> : <img src={url} alt={label} loading="lazy" />}</span>
                    <span className="doc-foot"><span><Icon size={15} /> {label}</span><em>Ver y ampliar</em></span>
                  </button>
                ) : (
                  <div key={label} className="doc-card empty">
                    <span className="doc-prev"><Icon size={26} /><small>{empty}</small></span>
                    <span className="doc-foot"><span><Icon size={15} /> {label}</span><em>Pendiente</em></span>
                  </div>
                )
              )}
            </div>
            {order.pickup_key ? (
              <div className="key">
                <span className="k-ic"><KeyRound size={20} /></span>
                <div>
                  <small>Clave de recojo</small>
                  <strong className="k-code">{(showKey ? String(order.pickup_key) : '••••').split('').map((c, i) => <i key={i}>{c}</i>)}</strong>
                </div>
                <button className="btn sm" onClick={() => setShowKey((x) => !x)}>
                  {showKey ? <><EyeOff size={15} /> Ocultar</> : <><Eye size={15} /> Mostrar</>}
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
                    ? <a className="link" href={safeUrl(ev.attachment) || undefined} target="_blank" rel="noreferrer"><FileText size={15} /> Ver documento (PDF)</a>
                    : <button className="link" onClick={() => setFile({ src: ev.attachment, title: ev.label })}><FileText size={15} /> Ver documento</button>)}
                </li>
              ))}
            </ol>
          </section>
        )}

        {order.warranty_until && (
          <section className="t-sec">
            <button className="warranty" onClick={() => setCert(true)}>
              <span className="w-ic"><ShieldCheck size={22} /></span>
              <span><b>Ver certificado de garantía</b><small>Válida hasta el {dateShort(order.warranty_until)}</small></span>
              <ArrowRight size={18} />
            </button>
          </section>
        )}
      </motion.div>

      {extras.length > 0 && (
        <section className="t-extras">
          <div className="section-head">
            <div><h2>Complementa tu equipo</h2><p>Accesorios que nuestros clientes usan con su Mac. Te los enviamos juntos.</p></div>
            <Link className="link" to="/catalogo?categoria=accesorios">Ver todos <ArrowRight size={15} /></Link>
          </div>
          <div className="grid">{extras.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      {file && <ImageViewer src={file.src} title={file.title} onClose={() => setFile(null)} />}
      {cert && <Certificate order={order} onClose={() => setCert(false)} />}
    </div>
  )
}

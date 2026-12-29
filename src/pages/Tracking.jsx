import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ImageViewer from '../components/ImageViewer'
import { ORDER_STATUS, wa } from '../config'
import { getMyTracking, getTracking } from '../lib/data'
import { isDemo, supabase } from '../lib/supabase'
import { dateLong, dateTime, money } from '../lib/format'

// El enlace lleva solo un token. El DNI se escribe aquí y se valida en el servidor.
export default function Tracking() {
  const [params] = useSearchParams()
  const token = params.get('t') || (isDemo ? 'demo' : '')
  const [dni, setDni] = useState('')
  const [order, setOrder] = useState(null)
  const [state, setState] = useState('idle') // idle | loading | notfound | error
  const [showKey, setShowKey] = useState(false)
  const [file, setFile] = useState(null)

  // Con sesión iniciada y el pedido vinculado a la cuenta no hace falta el DNI
  useEffect(() => {
    if (isDemo || !token) return
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return
      try {
        const mine = await getMyTracking(token)
        if (mine) setOrder(mine)
      } catch {}
    })
  }, [token])

  const submit = async (e) => {
    e.preventDefault()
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

  if (!order)
    return (
      <div className="wrap section narrow">
        <h1>Sigue tu compra</h1>
        <p className="lead">Tus pagos, la importación y el envío, en un solo lugar.</p>
        {!token ? (
          <p className="notice">
            Abre el enlace de seguimiento que te enviamos por WhatsApp. ¿No lo tienes?{' '}
            <a className="link" href={wa('Hola MacBoom, necesito mi enlace de seguimiento.')} target="_blank" rel="noreferrer">
              Escríbenos
            </a>
            .
          </p>
        ) : (
          <form className="glass form" onSubmit={submit}>
            <label>
              Ingresa tu DNI para ver tu pedido
              <input
                inputMode="numeric"
                autoComplete="off"
                maxLength={12}
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                placeholder="DNI del titular"
                required
              />
            </label>
            <button className="btn primary big" disabled={state === 'loading' || dni.length < 8}>
              {state === 'loading' ? 'Buscando…' : 'Ver mi pedido'}
            </button>
            {state === 'notfound' && <p className="error">No encontramos un pedido con esos datos. Revisa el enlace y tu DNI.</p>}
            {state === 'error' && <p className="error">Hubo un problema de conexión. Intenta de nuevo.</p>}
            {isDemo && <small className="muted">Modo demo: DNI 12345678</small>}
          </form>
        )}
      </div>
    )

  const isPdf = (u) => /\.pdf($|\?)/i.test(u || '')
  const copy = async (t) => {
    try { await navigator.clipboard.writeText(t) } catch {}
  }
  const left = Math.max(0, order.agreed_price - order.paid)
  const pct = Math.min(100, Math.round((order.paid / order.agreed_price) * 100))
  const done = order.paid >= order.agreed_price

  return (
    <div className="wrap section narrow">
      <h1>Hola {order.customer_name.split(' ')[0]}, esta es tu compra</h1>

      <div className="glass panel">
        <div className="panel-head">
          <div>
            <small className="muted">Pedido {order.code}</small>
            <h2>{order.product.title}</h2>
          </div>
          <span className="badge m-inmediata">{ORDER_STATUS[order.status]}</span>
        </div>

        <h3>Pagos</h3>
        <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100">
          <i style={{ width: `${pct}%` }} />
        </div>
        <p>
          Abonado <b>{money(order.paid)}</b> de {money(order.agreed_price)} {done && <span className="ok">✓ Pagado al 100%</span>}
        </p>
        <ul className="plain">
          {order.payments.map((p, i) => (
            <li key={i}>
              <span>{dateTime(p.paid_at)}{p.reference ? ` · Op. ${p.reference}` : ''}</span>
              <b>{money(p.amount)}</b>
            </li>
          ))}
        </ul>

        {order.gift && (
          <p className="gift-line">
            🎁 {order.gift.name}: {order.gift.delivered ? <b>entregado</b> : <b>se entrega junto con tu equipo</b>}
          </p>
        )}

        {left > 0 && order.pay_methods?.length > 0 && (
          <>
            <h3>Cómo pagar tu saldo ({money(left)})</h3>
            <div className="pay-info">
              {order.pay_methods.map((m, i) => (
                <div className="pay-card" key={i}>
                  {m.logo_url ? <img className="logo" src={m.logo_url} alt={m.label} /> : <b>{m.label}</b>}
                  <div>
                    {m.logo_url && <b>{m.label}</b>}
                    {m.holder && <small>A nombre de {m.holder}</small>}
                    {m.account_number && <code>{m.account_number}</code>}
                    {m.cci && <small>CCI <code>{m.cci}</code></small>}
                    <small>Después de pagar, envíanos la captura por WhatsApp.</small>
                  </div>
                  <div className="row" style={{ margin: 0 }}>
                    {m.account_number && <button className="btn sm" onClick={() => copy(m.account_number)}>Copiar</button>}
                    {m.qr_url && <button className="btn sm" onClick={() => setFile({ src: m.qr_url, title: `QR ${m.label}` })}>Ver QR</button>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <h3>Etapas</h3>
        <ol className="timeline">
          {order.events.map((ev, i) => (
            <li key={i} className={i === order.events.length - 1 ? 'now' : ''}>
              <b>{ev.label}</b>
              <small>{dateTime(ev.at)}</small>
              {ev.note && <p>{ev.note}</p>}
              {ev.attachment &&
                (isPdf(ev.attachment) ? (
                  <a className="link" href={ev.attachment} target="_blank" rel="noreferrer">Ver documento (PDF)</a>
                ) : (
                  <button className="link" onClick={() => setFile({ src: ev.attachment, title: ev.label })}>
                    Ver documento
                  </button>
                ))}
            </li>
          ))}
        </ol>
        <small className="muted">Última actualización: {dateTime(order.updated_at)}</small>

        {(order.shalom_order || order.pickup_key) && (
          <>
            <h3>Envío con Shalom</h3>
            {order.shalom_order && (
              <p>
                N.º de orden <b>{order.shalom_order}</b>
                {order.shalom_serial && <> · Serie <b>{order.shalom_serial}</b></>}
              </p>
            )}
            {order.pickup_key ? (
              <div className="key">
                <small>Clave de recojo</small>
                <strong>{showKey ? order.pickup_key : '••••'}</strong>
                <button className="btn" onClick={() => setShowKey((s) => !s)}>
                  {showKey ? 'Ocultar' : 'Mostrar clave'}
                </button>
                <small>Preséntala con tu DNI en la agencia. No la compartas con nadie.</small>
              </div>
            ) : (
              <p className="notice">La clave de recojo se libera cuando se confirma el pago completo.</p>
            )}
          </>
        )}

        {order.warranty_until && (
          <>
            <h3>Garantía</h3>
            <p>Válida hasta el <b>{dateLong(order.warranty_until)}</b>.</p>
          </>
        )}
      </div>

      <p className="muted center">
        ¿Dudas con tu compra?{' '}
        <a className="link" href={wa(`Hola MacBoom, consulto por mi pedido ${order.code}.`)} target="_blank" rel="noreferrer">
          Escríbenos por WhatsApp
        </a>
      </p>

      {file && <ImageViewer src={file.src} title={file.title} onClose={() => setFile(null)} />}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { getLive } from '../lib/data'
import { wa } from '../config'

// Lo activa el administrador cuando empieza un live. Se apaga solo si tiene hora de fin.
export default function LiveBanner() {
  const [live, setLive] = useState(null)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    const load = () => getLive().then((l) => alive && setLive(l)).catch(() => {})
    load()
    const id = setInterval(load, 60000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [])

  if (!live?.active) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(live.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  return (
    <>
      <button className="live-bar" onClick={() => setOpen(true)}>
        <span className="dot" /> EN VIVO AHORA · {live.title || 'Live de MacBoom'} <u>Ver</u>
      </button>
      {open && (
        <div className="modal-wrap" onClick={() => setOpen(false)}>
          <div className="modal glass" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Estamos en vivo</h3>
            <p>Entra al live de TikTok y reserva el equipo que te guste, con precio especial mientras dure la transmisión.</p>
            <div className="row">
              <a className="btn primary" href={live.url} target="_blank" rel="noreferrer">
                Abrir el live
              </a>
              <button className="btn" onClick={copy}>
                {copied ? '¡Copiado!' : 'Copiar enlace'}
              </button>
            </div>
            <a className="link" href={wa('Hola MacBoom, quiero reservar un equipo del live.')} target="_blank" rel="noreferrer">
              Reservar por WhatsApp
            </a>
            <button className="btn ghost" onClick={() => setOpen(false)}>
              Cerrar
            </button>
          </div>
        </div>
      )}
    </>
  )
}

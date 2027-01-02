import { liveMessage } from '../lib/waText'
import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { getLive } from '../lib/data'
import { wa } from '../config'
import Modal from './ui/Modal'
import { WhatsAppIcon } from './ui/Brand'
import { safeUrl } from '../lib/url'

// Lo activa el administrador cuando empieza un live. Se apaga solo si tiene hora de fin.
export default function LiveBanner() {
  const [live, setLive] = useState(null)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    const load = () => getLive().then((l) => alive && setLive(l ? { ...l, url: safeUrl(l.url) } : l)).catch(() => {})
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
      <Modal open={open} onClose={() => setOpen(false)} title="Estamos en vivo" subtitle="Reserva el equipo que te guste, con precio especial mientras dure la transmisión." size="sm">
        <div className="live-opts">
          {live.url && (
            <a className="live-opt main" href={live.url} target="_blank" rel="noreferrer">
              <span className="lo-ic"><ExternalLink size={20} /></span>
              <span><b>Abrir el live ahora</b><small>Se abre en la app o en el navegador de tu celular</small></span>
            </a>
          )}
          {live.url && (
            <button className="live-opt" onClick={copy}>
              <span className="lo-ic">{copied ? <Check size={20} /> : <Copy size={20} />}</span>
              <span><b>{copied ? 'Enlace copiado' : 'Copiar enlace'}</b><small>Pégalo en tu navegador si desde aquí no abre</small></span>
            </button>
          )}
          <a className="live-opt wa" href={wa(liveMessage())} target="_blank" rel="noreferrer">
            <span className="lo-ic"><WhatsAppIcon size={20} /></span>
            <span><b>Reservar por WhatsApp</b><small>Un asesor confirma stock y precio del live</small></span>
          </a>
        </div>
        {live.url && (
          <div className="share-box">
            <div className="qr"><QRCodeSVG value={live.url} size={132} /></div>
            <small className="muted">¿Estás en la computadora? Escanea el código con tu celular.</small>
          </div>
        )}
      </Modal>
    </>
  )
}

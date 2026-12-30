import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { getLive } from '../lib/data'
import { wa } from '../config'
import Modal from './ui/Modal'
import { WhatsAppIcon } from './ui/Brand'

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
      <Modal open={open} onClose={() => setOpen(false)} title="Estamos en vivo" subtitle="Reserva el equipo que te guste, con precio especial mientras dure la transmisión." size="sm"
        footer={<>
          <a className="btn" href={wa('Hola MacBoom, quiero reservar un equipo del live.')} target="_blank" rel="noreferrer"><WhatsAppIcon size={17} /> Reservar</a>
          <a className="btn primary" href={live.url} target="_blank" rel="noreferrer">Abrir el live <ExternalLink size={16} /></a>
        </>}>
        <div className="share-box">
          {live.url && <div className="qr"><QRCodeSVG value={live.url} size={168} /></div>}
          <small className="muted">Escanea el código con tu celular o copia el enlace.</small>
          <button className="btn sm" onClick={copy}>
            {copied ? <><Check size={15} /> Copiado</> : <><Copy size={15} /> Copiar enlace</>}
          </button>
        </div>
      </Modal>
    </>
  )
}

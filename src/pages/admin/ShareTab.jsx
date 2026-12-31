import { useRef, useState } from 'react'
import { Download, Link2 } from 'lucide-react'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { useSite } from '../../lib/site'

const TARGETS = [['/catalogo', 'Catálogo'], ['/', 'Inicio'], ['/comparar', 'Comparador'], ['/seguimiento', 'Seguir pedido']]

export default function ShareTab() {
  const { s } = useSite()
  const [domain, setDomain] = useState(window.location.origin)
  const [path, setPath] = useState('/catalogo')
  const [logo, setLogo] = useState(true)
  const box = useRef(null)
  const base = domain.trim().replace(/\/+$/, '') || window.location.origin
  const url = `${/^https?:\/\//.test(base) ? base : `https://${base}`}${path}`
  const img = logo && s.logo_url ? { src: s.logo_url, height: 46, width: 46, excavate: true } : undefined

  const png = () => {
    const c = box.current?.querySelector('canvas')
    if (!c) return
    const a = document.createElement('a')
    a.download = 'qr-macboom.png'
    a.href = c.toDataURL('image/png')
    a.click()
  }
  const svg = () => {
    const el = document.getElementById('qr-svg')
    if (!el) return
    const blob = new Blob([new XMLSerializer().serializeToString(el)], { type: 'image/svg+xml' })
    const a = document.createElement('a')
    a.download = 'qr-macboom.svg'
    a.href = URL.createObjectURL(blob)
    a.click()
  }

  return (
    <div className="adm-share">
      <section className="adm-box">
        <div className="adm-box-h"><div><h2>Código QR de tu tienda</h2><p>Lleva directo a la página que elijas, sin pasar por el inicio de sesión.</p></div></div>
        <div className="fld"><span>Página de destino</span>
          <div className="pills adm-seg" role="group" aria-label="Página de destino">
            {TARGETS.map(([p, l]) => <button key={p} type="button" className={`pill ${path === p ? 'on' : ''}`} onClick={() => setPath(p)}>{l}</button>)}
          </div>
        </div>
        <label className="fld"><span>Dirección de la tienda</span><input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="https://macboom.pe" /><small className="muted">Si luego compran un dominio propio, escríbelo aquí y descarga el QR nuevo. Los QR hechos con la dirección anterior dejarán de servir cuando esa dirección se apague.</small></label>
        {s.logo_url && <label className="chk adm-chk"><input type="checkbox" checked={logo} onChange={(e) => setLogo(e.target.checked)} /> Poner el logo en el centro</label>}
        <p className="adm-link"><Link2 size={16} /> <span>{url}</span></p>
      </section>
      <section className="adm-box adm-qr">
        <div ref={box} className="adm-qr-frame">
          <QRCodeCanvas value={url} size={1024} marginSize={2} level="H" imageSettings={img && { ...img, height: 200, width: 200 }} style={{ width: '100%', height: 'auto', maxWidth: 280 }} />
          <div hidden><QRCodeSVG id="qr-svg" value={url} size={512} marginSize={2} level="H" /></div>
        </div>
        <div className="row">
          <button className="btn primary" onClick={png}><Download size={16} /> Descargar PNG</button>
          <button className="btn" onClick={svg}><Download size={16} /> Descargar SVG</button>
        </div>
        <small className="muted">PNG para redes y TikTok; SVG si lo van a imprimir en grande.</small>
      </section>
    </div>
  )
}

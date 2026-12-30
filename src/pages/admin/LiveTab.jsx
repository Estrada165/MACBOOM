import { useEffect, useState } from 'react'
import Select from '../../components/ui/Select'
import { supabase } from '../../lib/supabase'
import { Field, friendly, ok } from './ui'

const DURATIONS = [['', 'Hasta que yo lo apague'], ['2', '2 horas'], ['4', '4 horas'], ['6', '6 horas']]

export default function LiveTab({ flash }) {
  const [live, setLive] = useState({ id: null, active: false, title: 'Live de MacBoom', url: '', ends_at: null })
  const [hours, setHours] = useState('4')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.from('live_sessions').select('*').order('id', { ascending: false }).limit(1).maybeSingle().then((r) => r.data && setLive(r.data))
  }, [])

  const save = async (active) => {
    setBusy(true)
    try {
      const row = {
        active, title: live.title?.trim() || 'Live de MacBoom', url: live.url?.trim() || null,
        ends_at: active && hours ? new Date(Date.now() + Number(hours) * 3600e3).toISOString() : null,
      }
      const res = live.id
        ? await supabase.from('live_sessions').update(row).eq('id', live.id).select().single()
        : await supabase.from('live_sessions').insert(row).select().single()
      setLive(ok(res))
      flash(active ? 'Banner EN VIVO activado' : 'Banner desactivado')
    } catch (e) {
      flash(friendly(e))
    }
    setBusy(false)
  }

  return (
    <section className="glass panel">
      <h2>Banner “En vivo ahora”</h2>
      <p className="muted">Cuando empieces un live de TikTok, pega el enlace y actívalo: aparece arriba en toda la web con un botón para abrirlo o copiar el enlace.</p>
      <div className="cols">
        <Field label="Título"><input value={live.title || ''} onChange={(e) => setLive({ ...live, title: e.target.value })} /></Field>
        <Field label="Enlace del live (TikTok)"><input type="url" value={live.url || ''} onChange={(e) => setLive({ ...live, url: e.target.value })} placeholder="https://www.tiktok.com/@…/live" /></Field>
        <Field label="Se apaga solo en">
          <Select value={hours} onChange={(e) => setHours(e.target.value)}>{DURATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        </Field>
      </div>
      <div className="row" style={{ marginTop: '1rem' }}>
        {live.active ? (
          <button className="btn danger" disabled={busy} onClick={() => save(false)}>Terminar live</button>
        ) : (
          <button className="btn primary" disabled={busy || !live.url} onClick={() => save(true)}>Activar banner</button>
        )}
        {live.active && <button className="btn" disabled={busy} onClick={() => save(true)}>Actualizar y renovar tiempo</button>}
        {live.active && <span className="ok status-pill s-disponible">Visible ahora{live.ends_at ? ` hasta las ${new Date(live.ends_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}` : ''}</span>}
      </div>
    </section>
  )
}

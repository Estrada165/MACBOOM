import { useEffect, useMemo, useState } from 'react'
import { Check, CircleAlert, CircleCheck, Copy, FileText, MessageCircle, MessageSquareReply, RefreshCw, Sparkles, Zap } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { money } from '../../lib/format'
import { friendly, ok } from './ui'

const TASKS = [
  { id: 'descripcion', title: 'Mejorar la descripción', sub: 'Texto para la ficha del equipo', Icon: FileText, product: true, apply: true },
  { id: 'whatsapp', title: 'Publicación para WhatsApp o redes', sub: 'Para anunciar un equipo', Icon: MessageCircle, product: true, emoji: true },
  { id: 'responder', title: 'Responder a un cliente', sub: 'Pega su mensaje y recibe una propuesta', Icon: MessageSquareReply, message: true, emoji: true },
]
const TONES = [['cercano', 'Cercano'], ['formal', 'Formal'], ['corto', 'Corto'], ['detallado', 'Detallado'], ['vendedor', 'Vendedor']]

const describe = (p) => {
  const specs = Array.isArray(p.specs) ? p.specs.map((s) => (Array.isArray(s) ? s.join(': ') : String(s))).join(', ') : Object.values(p.specs || {}).join(', ')
  const batt = p.battery_health != null ? `, batería ${p.battery_health}%${p.battery_cycles != null ? ` con ${p.battery_cycles} ciclos` : ''}` : ''
  return `${p.title}. Precio ${money(p.price)}. ${specs}${batt}. ${p.description ? `Descripción actual: ${p.description}` : ''}`.trim()
}

function GeminiCheck() {
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const run = async () => {
    setBusy(true); setErr(''); setRes(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const r = await fetch('/api/admin-assistant', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` }, body: JSON.stringify({ action: 'test' }) })
      const j = await r.json().catch(() => ({}))
      if (r.status === 404) throw new Error('La función no existe en este despliegue. En local no corre: pruébalo en la web publicada.')
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      setRes(j)
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  const Row = ({ good, children }) => <li className={good ? 'ok' : 'bad'}>{good ? <CircleCheck size={17} /> : <CircleAlert size={17} />}<span>{children}</span></li>
  const env = res?.env
  const anyOk = res?.models?.some((m) => m.ok)
  return (
    <section className="adm-box gem">
      <div className="adm-box-h">
        <div><h2>Conexión con Gemini</h2><p>Comprueba que la clave y las variables de Vercel funcionan. No muestra ninguna clave.</p></div>
        <button type="button" className="btn" onClick={run} disabled={busy}><Zap size={16} /> {busy ? 'Probando…' : 'Probar conexión'}</button>
      </div>
      {err && <p className="adm-err">{err}</p>}
      {res && (
        <ul className="gem-list">
          <Row good={env.supabase_url && env.supabase_anon}>Supabase (SUPABASE_URL y clave pública): {env.supabase_url && env.supabase_anon ? 'configurado' : 'faltan variables en Vercel (SUPABASE_URL y SUPABASE_ANON_KEY, sin VITE_, o las VITE_ equivalentes)'}</Row>
          {res.stage !== 'env' && <Row good={env.gemini_key}>GEMINI_API_KEY: {env.gemini_key ? (res.shape === false ? 'existe, pero no parece una clave de Google (debe empezar con AIza)' : 'configurada') : 'no llega al servidor. Créala en Vercel → Settings → Environment Variables (sin VITE_, para Production) y haz Redeploy'}</Row>}
          <Row good={env.service_role}>SUPABASE_SERVICE_ROLE_KEY: {env.service_role ? 'configurada (contraseña temporal disponible)' : 'falta (solo afecta "Generar contraseña temporal")'}</Row>
          {res.models?.map((m) => <Row key={m.model} good={m.ok}>{m.model}: {m.ok ? 'responde bien' : `error ${m.status}${m.message ? ` · ${m.message}` : ''}`}</Row>)}
          {res.models && <li className={`gem-sum ${anyOk ? 'ok' : 'bad'}`}>{anyOk ? 'Todo listo: el asistente y MacAI ya pueden usar Gemini.' : 'Ningún modelo respondió. Revisa el mensaje de arriba: "API key not valid" = clave mal copiada; 429 = límite gratuito agotado; 403 = la API no está habilitada para esa clave.'}</li>}
        </ul>
      )}
    </section>
  )
}

export default function AssistantTab({ flash }) {
  const [products, setProducts] = useState([])
  const [task, setTask] = useState(TASKS[0])
  const [pid, setPid] = useState('')
  const [tone, setTone] = useState('cercano')
  const [emojis, setEmojis] = useState(true)
  const [message, setMessage] = useState('')
  const [extra, setExtra] = useState('')
  const [out, setOut] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    supabase.from('products').select('id,title,price,specs,description,battery_health,battery_cycles').order('created_at', { ascending: false }).then(({ data }) => setProducts(data || []))
  }, [])
  const prod = useMemo(() => products.find((p) => p.id === pid), [products, pid])
  const pick = (t) => { setTask(t); setOut(''); setErr(''); setTone(t.id === 'whatsapp' ? 'vendedor' : 'cercano') }
  const ready = (!task.product || prod) && (!task.message || message.trim().length > 2)

  const run = async () => {
    setBusy(true); setErr(''); setOut('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const r = await fetch('/api/admin-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` },
        body: JSON.stringify({ action: task.id, tone, emojis: task.emoji ? emojis : false, product: prod ? describe(prod) : '', message, extra }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error === 'sin_clave' ? 'Falta GEMINI_API_KEY en Vercel (sin VITE_) y volver a desplegar.' : j.error || 'No se pudo generar el texto')
      setOut(j.text)
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  const copy = async () => { try { await navigator.clipboard.writeText(out); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { flash('Selecciona el texto y cópialo manualmente') } }
  const apply = async () => {
    if (!prod || !out.trim()) return
    try { ok(await supabase.from('products').update({ description: out.trim() }).eq('id', prod.id)); setProducts(products.map((p) => (p.id === prod.id ? { ...p, description: out.trim() } : p))); flash('Descripción aplicada al equipo') } catch (e) { flash(friendly(e)) }
  }

  return (
    <>
      <GeminiCheck />
      <div className="adm-tasks" role="tablist" aria-label="Qué quieres hacer">
        {TASKS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={task.id === t.id} className={`adm-task ${task.id === t.id ? 'on' : ''}`} onClick={() => pick(t)}>
            <t.Icon size={20} /><b>{t.title}</b><small>{t.sub}</small>
          </button>
        ))}
      </div>

      <section className="adm-box">
        <div className="adm-box-h"><div><h2>{task.title}</h2><p>Revisa el texto antes de usarlo. Nada se guarda sin tu clic.</p></div></div>
        {task.product && (
          <label className="fld"><span>Equipo</span>
            <select value={pid} onChange={(e) => setPid(e.target.value)}>
              <option value="">Elige un equipo…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </label>
        )}
        {task.message && (
          <>
            <label className="fld"><span>Mensaje del cliente</span><textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Pega aquí lo que te escribió" maxLength={1200} /></label>
            <label className="fld"><span>Equipo relacionado (opcional)</span>
              <select value={pid} onChange={(e) => setPid(e.target.value)}><option value="">Ninguno</option>{products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
            </label>
          </>
        )}
        <div className="fld"><span>Tono</span>
          <div className="pills adm-seg" role="radiogroup" aria-label="Tono">
            {TONES.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={tone === k} className={`pill ${tone === k ? 'on' : ''}`} onClick={() => setTone(k)}>{l}</button>)}
          </div>
        </div>
        {task.emoji && (
          <button type="button" className={`adm-switch ${emojis ? 'on' : ''}`} role="switch" aria-checked={emojis} onClick={() => setEmojis(!emojis)}><i /><span>{emojis ? 'Con emojis' : 'Sin emojis'}</span></button>
        )}
        <label className="fld"><span>Indicaciones extra (opcional)</span><input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Ej.: menciona que incluye mouse de regalo" maxLength={300} /></label>
        <div className="row adm-actions">
          <button type="button" className="btn primary" disabled={busy || !ready} onClick={run}><Sparkles size={16} /> {busy ? 'Escribiendo…' : out ? 'Generar de nuevo' : 'Generar texto'}</button>
        </div>
        {err && <p className="notice" role="alert">{err}</p>}
        {out && (
          <div className="adm-result">
            <textarea rows={9} value={out} onChange={(e) => setOut(e.target.value)} aria-label="Texto generado (puedes editarlo)" />
            <div className="row adm-actions">
              <button type="button" className="btn" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copiado' : 'Copiar'}</button>
              {task.apply && prod && <button type="button" className="btn primary" onClick={apply}><Check size={16} /> Aplicar a la descripción del equipo</button>}
              <button type="button" className="btn ghost" onClick={run} disabled={busy}><RefreshCw size={16} /> Otra versión</button>
            </div>
          </div>
        )}
        <p className="adm-hint">Usa la cuenta gratuita de Gemini, que tiene un límite de uso. Si se agota, el panel te avisa y puedes intentar más tarde.</p>
      </section>
    </>
  )
}

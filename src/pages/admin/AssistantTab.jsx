import { useEffect, useMemo, useState } from 'react'
import { BarChart3, Check, CircleAlert, CircleCheck, Copy, FileText, MessageCircle, MessageSquareReply, RefreshCw, Sparkles, Zap } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { money } from '../../lib/format'
import { friendly, ok } from './ui'

const TASKS = [
  { id: 'descripcion', title: 'Mejorar la descripción', sub: 'Texto para la ficha del equipo', Icon: FileText, product: true, apply: true },
  { id: 'whatsapp', title: 'Publicación para WhatsApp o redes', sub: 'Para anunciar un equipo', Icon: MessageCircle, product: true, emoji: true },
  { id: 'responder', title: 'Responder a un cliente', sub: 'Pega su mensaje y recibe una propuesta', Icon: MessageSquareReply, message: true, emoji: true },
  { id: 'analisis', title: 'Analizar mi negocio', sub: 'Pregunta por ventas, pedidos o stock', Icon: BarChart3, question: true },
]
const IDEAS = ['¿Cómo van mis ventas por mes?', '¿Qué equipo se pide más?', '¿Cuántos pedidos hay por estado?', '¿Cuánto stock tengo por categoría?', '¿Qué me conviene publicar esta semana?']
const TONES = [['cercano', 'Cercano'], ['formal', 'Formal'], ['corto', 'Corto'], ['detallado', 'Detallado'], ['vendedor', 'Vendedor']]

const describe = (p) => {
  const specs = Array.isArray(p.specs) ? p.specs.map((s) => (Array.isArray(s) ? s.join(': ') : String(s))).join(', ') : Object.values(p.specs || {}).join(', ')
  const batt = p.battery_health != null ? `, batería ${p.battery_health}%${p.battery_cycles != null ? ` con ${p.battery_cycles} ciclos` : ''}` : ''
  return `${p.title}. Precio ${money(p.price)}. ${specs}${batt}. ${p.description ? `Descripción actual: ${p.description}` : ''}`.trim()
}

function Chart({ c }) {
  const W = 560, H = 230, L = 44, B = 42, T = 14, R = 10
  const max = Math.max(...c.values, 1)
  const n = c.values.length
  const bw = (W - L - R) / n
  const x = (i) => L + bw * i + bw / 2
  const y = (v) => T + (H - T - B) * (1 - v / max)
  const fmt = (v) => (Math.abs(v) >= 1000 ? `${Math.round(v / 100) / 10}k` : String(Math.round(v * 100) / 100))
  const ticks = [0, 0.5, 1].map((k) => max * k)
  return (
    <figure className="an-chart">
      <figcaption>{c.title}{c.unit ? ` · ${c.unit}` : ''}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={c.title}>
        {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="gl" /><text x={L - 6} y={y(t) + 4} textAnchor="end" className="ax">{fmt(t)}</text></g>)}
        {c.type === 'line'
          ? <><polyline className="ln" fill="none" points={c.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />{c.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="4" className="dt"><title>{`${c.labels[i]}: ${fmt(v)}`}</title></circle>)}</>
          : c.values.map((v, i) => <g key={i}><rect x={x(i) - Math.min(bw * 0.36, 26)} y={y(v)} width={Math.min(bw * 0.72, 52)} height={Math.max(2, H - B - y(v))} rx="6" className="bar"><title>{`${c.labels[i]}: ${fmt(v)}`}</title></rect><text x={x(i)} y={y(v) - 5} textAnchor="middle" className="vl">{fmt(v)}</text></g>)}
        {c.labels.map((l, i) => <text key={i} x={x(i)} y={H - B + 16} textAnchor="middle" className="ax">{l.length > 9 && n > 6 ? `${l.slice(0, 8)}…` : l}</text>)}
      </svg>
    </figure>
  )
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
  const [chart, setChart] = useState(null)
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    supabase.from('products').select('id,title,price,specs,description,battery_health,battery_cycles').order('created_at', { ascending: false }).then(({ data }) => setProducts(data || []))
  }, [])
  const prod = useMemo(() => products.find((p) => p.id === pid), [products, pid])
  const pick = (t) => { setTask(t); setOut(''); setChart(null); setErr(''); setTone(t.id === 'whatsapp' ? 'vendedor' : 'cercano') }
  const ready = (!task.product || prod) && (!task.message || message.trim().length > 2) && (!task.question || question.trim().length > 2)

  const run = async () => {
    setBusy(true); setErr(''); setOut(''); setChart(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const r = await fetch('/api/admin-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` },
        body: JSON.stringify({ action: task.id, tone, emojis: task.emoji ? emojis : false, product: prod ? describe(prod) : '', message, extra, question }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error === 'sin_clave' ? 'Falta GEMINI_API_KEY en Vercel (sin VITE_) y volver a desplegar.' : j.error || 'No se pudo generar el texto')
      setOut(j.text); setChart(j.chart || null)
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
        {task.question && (
          <>
            <label className="fld"><span>Tu pregunta</span><textarea rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ej.: ¿Cómo van mis ventas por mes?" maxLength={400} /></label>
            <div className="an-ideas">{IDEAS.map((i) => <button key={i} type="button" className="pill" onClick={() => setQuestion(i)}>{i}</button>)}</div>
            <p className="adm-hint">El asistente lee un resumen de tus pedidos, pagos, equipos y usuarios. No recibe nombres, DNI, teléfonos ni correos de clientes. Puede mostrarte gráficas, pero no genera fotos.</p>
          </>
        )}
        {!task.question && <div className="fld"><span>Tono</span>
          <div className="pills adm-seg" role="radiogroup" aria-label="Tono">
            {TONES.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={tone === k} className={`pill ${tone === k ? 'on' : ''}`} onClick={() => setTone(k)}>{l}</button>)}
          </div>
        </div>}
        {task.emoji && (
          <button type="button" className={`adm-switch ${emojis ? 'on' : ''}`} role="switch" aria-checked={emojis} onClick={() => setEmojis(!emojis)}><i /><span>{emojis ? 'Con emojis' : 'Sin emojis'}</span></button>
        )}
        {!task.question && <label className="fld"><span>Indicaciones extra (opcional)</span><input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Ej.: menciona que incluye mouse de regalo" maxLength={300} /></label>}
        <div className="row adm-actions">
          <button type="button" className="btn primary" disabled={busy || !ready} onClick={run}><Sparkles size={16} /> {busy ? (task.question ? 'Analizando…' : 'Escribiendo…') : task.question ? (out ? 'Preguntar de nuevo' : 'Analizar') : out ? 'Generar de nuevo' : 'Generar texto'}</button>
        </div>
        {err && <p className="notice" role="alert">{err}</p>}
        {out && task.question && (
          <div className="adm-result an-res">
            <p className="an-txt">{out}</p>
            {chart && <Chart c={chart} />}
          </div>
        )}
        {out && !task.question && (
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

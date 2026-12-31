import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GoogleIcon, Wordmark } from '../../components/ui/Brand'
import { authMessage } from '../../lib/auth'

// Acceso del panel: correo y contraseña (o Google). Entrar no basta: además la cuenta debe tener el rol de administrador.
export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
    if (error) setErr(authMessage(error))
    setBusy(false)
  }
  const reset = async () => {
    if (!email.trim()) return setErr('Escribe tu correo y vuelve a pulsar “Olvidé mi contraseña”.')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/cuenta` })
    setErr(error ? authMessage(error) : 'Te enviamos un enlace al correo para crear una contraseña nueva.')
  }

  return (
    <div className="adm-gate">
      <form className="adm-card adm-login" onSubmit={submit}>
        <Wordmark />
        <span className="adm-lock"><Lock size={20} /></span>
        <h1>Panel de administración</h1>
        <p className="muted">Solo para el equipo de la tienda. Entra con tu cuenta de administrador.</p>
        <label className="fld"><span>Correo</span><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></label>
        <label className="fld"><span>Contraseña</span>
          <div className="pw"><input type={show ? 'text' : 'password'} autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Tu contraseña" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        </label>
        {err && <p className="adm-note" role="alert">{err}</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" className="link-btn" onClick={reset}>Olvidé mi contraseña</button>
        <div className="adm-or"><span>o</span></div>
        <button type="button" className="btn big" onClick={() => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } })}><GoogleIcon /> Entrar con Google</button>
        <Link className="link" to="/">Volver a la tienda</Link>
      </form>
    </div>
  )
}

// Instalación de la app (PWA). El navegador avisa una sola vez con 'beforeinstallprompt': lo guardamos.
let deferred = null
const subs = new Set()
const ping = () => subs.forEach((f) => f())
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; ping() })
  window.addEventListener('appinstalled', () => { deferred = null; ping() })
}
export const canPrompt = () => !!deferred
export const onInstallChange = (f) => { subs.add(f); return () => subs.delete(f) }
export async function promptInstall() {
  if (!deferred) return false
  deferred.prompt()
  const r = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }))
  deferred = null
  ping()
  return r.outcome === 'accepted'
}

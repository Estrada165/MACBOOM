// Detecta el dispositivo para mostrar la guía correcta de notificaciones.
export function detectDevice() {
  const ua = navigator.userAgent || ''
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const android = /Android/.test(ua)
  const os = ios ? 'ios' : android ? 'android' : /Windows/.test(ua) ? 'windows' : /Mac/.test(ua) ? 'mac' : /Linux/.test(ua) ? 'linux' : 'otro'
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Brave/.test(ua) || navigator.brave ? 'Brave' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'tu navegador'
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true
  const label = { ios: 'iPhone o iPad', android: 'Android', windows: 'computadora con Windows', mac: 'Mac', linux: 'computadora', otro: 'este dispositivo' }[os]
  return { os, mobile: ios || android, browser, standalone, label }
}

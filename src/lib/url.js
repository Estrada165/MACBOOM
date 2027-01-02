// Solo enlaces http(s): evita "javascript:" u otros esquemas si alguien guardara un dato raro en la base.
export const safeUrl = (u) => {
  try {
    const x = new URL(String(u || '').trim())
    return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : ''
  } catch { return '' }
}

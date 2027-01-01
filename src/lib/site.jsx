import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, noDb } from './supabase'

// Fotos de stock libres (Unsplash). Se usan hasta que la tienda suba las suyas desde Ajustes.
// Si alguna no carga, la web cae a una ilustración vectorial.
const stock = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80`
export const DEFAULT_IMAGES = {
  hero: stock('1498049860654-af1a5c566876') + '&w=1400',
  auth: stock('1587560699334-cc4ff634909a') + '&w=1400',
}

const Ctx = createContext({ s: {}, ready: false, refresh: () => {}, missingTable: false })

export function SiteProvider({ children }) {
  // Se guarda la última configuración conocida: en visitas siguientes la foto propia aparece de inmediato
  const [s, setS] = useState(() => { try { return JSON.parse(localStorage.getItem('mb-site')) || {} } catch { return {} } })
  const [ready, setReady] = useState(noDb)
  const [missingTable, setMissing] = useState(false)

  const refresh = useCallback(async () => {
    if (noDb) return
    const { data, error } = await supabase.from('site_settings').select('key,value')
    if (error) {
      // 42P01 / PGRST205: aún no se ejecutó 003_sitio.sql. La web funciona igual con valores por defecto.
      setMissing(true)
      setReady(true)
      return
    }
    setMissing(false)
    const next = Object.fromEntries((data || []).filter((r) => r.value).map((r) => [r.key, r.value]))
    try { localStorage.setItem('mb-site', JSON.stringify(next)) } catch {}
    setS(next)
    setReady(true)
  }, [])

  useEffect(() => { refresh() }, [refresh])

  // El logo cargado desde el panel también es el ícono de la pestaña.
  useEffect(() => {
    const url = s.logo_url
    if (!url) return
    let link = document.querySelector('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/png'
    link.href = url
  }, [s.logo_url])

  const value = useMemo(() => ({ s, ready, refresh, missingTable }), [s, ready, refresh, missingTable])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useSite = () => useContext(Ctx)

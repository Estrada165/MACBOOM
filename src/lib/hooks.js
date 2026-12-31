import { useEffect, useMemo, useState } from 'react'
import { getCampaigns, getCategories, getProducts, getPaymentLogos, getTags } from './data'
import { applyCampaigns } from './promo'

export function useCatalog() {
  const [state, setState] = useState({ loading: true, error: null, products: [], categories: [], tags: [], campaigns: [] })
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    let alive = true
    Promise.all([getCategories(), getProducts(), getTags(), getCampaigns()])
      .then(([categories, products, tags, campaigns]) => alive && setState({ loading: false, error: null, categories, products, tags, campaigns }))
      .catch((error) => { console.error('Catálogo:', error); return alive && setState({ loading: false, error, products: [], categories: [], tags: [], campaigns: [] }) })
    // las ofertas se encienden y apagan solas: se revisa cada 30 s
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])
  const products = useMemo(() => applyCampaigns(state.products, state.campaigns, now), [state.products, state.campaigns, now])
  return { ...state, products }
}

export function usePayments() {
  const [list, setList] = useState([])
  useEffect(() => {
    getPaymentLogos().then(setList).catch(() => {})
  }, [])
  return list
}

// Etiquetas en memoria: se piden una sola vez y se comparten entre todas las tarjetas.
let tagsPromise
export function useTagMap() {
  const [map, setMap] = useState({})
  useEffect(() => {
    tagsPromise ||= getTags()
    tagsPromise.then((t) => setMap(Object.fromEntries(t.map((x) => [x.id, x])))).catch(() => {})
  }, [])
  return map
}

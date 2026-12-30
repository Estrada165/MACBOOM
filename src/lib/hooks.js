import { useEffect, useState } from 'react'
import { getCategories, getProducts, getPaymentLogos, getTags } from './data'

export function useCatalog() {
  const [state, setState] = useState({ loading: true, error: null, products: [], categories: [], tags: [] })
  useEffect(() => {
    let alive = true
    Promise.all([getCategories(), getProducts(), getTags()])
      .then(([categories, products, tags]) => alive && setState({ loading: false, error: null, categories, products, tags }))
      .catch((error) => { console.error('Catálogo:', error); return alive && setState({ loading: false, error, products: [], categories: [], tags: [] }) })
    return () => {
      alive = false
    }
  }, [])
  return state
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

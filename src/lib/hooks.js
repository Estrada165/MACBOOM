import { useEffect, useState } from 'react'
import { getCategories, getProducts, getPaymentLogos } from './data'

export function useCatalog() {
  const [state, setState] = useState({ loading: true, error: null, products: [], categories: [] })
  useEffect(() => {
    let alive = true
    Promise.all([getCategories(), getProducts()])
      .then(([categories, products]) => alive && setState({ loading: false, error: null, categories, products }))
      .catch((error) => { console.error('Catálogo:', error); return alive && setState({ loading: false, error, products: [], categories: [] }) })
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

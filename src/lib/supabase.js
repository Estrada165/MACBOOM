import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Sin variables de entorno no hay base de datos: la tienda se ve vacía y el panel avisa qué falta.
export const supabase = url && key ? createClient(url, key) : null
export const noDb = !supabase

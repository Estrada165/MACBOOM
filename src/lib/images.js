import { supabase } from './supabase'

// Cada foto se guarda dos veces: el original (hasta 2400 px, para el visor y el zoom nítido)
// y una miniatura liviana (720 px) para tarjetas y listados.
const THUMB = '_t.webp'
export const thumbOf = (url) => (url && url.endsWith('.webp') && !url.endsWith(THUMB) ? url.replace(/\.webp$/, THUMB) : url)

const loadBitmap = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => reject(new Error('No se pudo leer la imagen'))
    img.src = url
  })

async function resize(file, maxEdge, quality) {
  const img = await loadBitmap(file)
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.round(img.naturalWidth * scale)
  const h = Math.round(img.naturalHeight * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen'))), 'image/webp', quality)
  )
}

const uid = () => crypto.randomUUID()

async function put(bucket, path, blob, contentType) {
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

// Foto de producto, logo o QR → { url (original), thumb }
export async function uploadPhoto(file, folder = 'equipos') {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Usa una imagen JPG, PNG o WebP')
  if (file.size > 25 * 1024 * 1024) throw new Error('La imagen pesa más de 25 MB')
  const id = uid()
  const [orig, thumb] = await Promise.all([resize(file, 2400, 0.9), resize(file, 720, 0.78)])
  const url = await put('productos', `${folder}/${id}.webp`, orig, 'image/webp')
  await put('productos', `${folder}/${id}${THUMB}`, thumb, 'image/webp')
  return url
}

// Documento de un pedido (rótulo, ticket de Shalom). Imágenes: se conserva alta resolución.
export async function uploadOrderFile(file, orderId) {
  if (file.type === 'application/pdf') {
    if (file.size > 12 * 1024 * 1024) throw new Error('El PDF pesa más de 12 MB')
    return put('pedidos', `${orderId}/${uid()}.pdf`, file, 'application/pdf')
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Usa una imagen o un PDF')
  // Boletas y tickets suelen ser imágenes muy largas: se guarda el archivo ORIGINAL sin recomprimir,
  // así el zoom conserva cada detalle. Solo si pesa demasiado se reduce (con calidad casi máxima).
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type]
  if (file.size <= 20 * 1024 * 1024) return put('pedidos', `${orderId}/${uid()}.${ext}`, file, file.type)
  const blob = await resize(file, 9000, 0.97)
  return put('pedidos', `${orderId}/${uid()}.webp`, blob, 'image/webp')
}

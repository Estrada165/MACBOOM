# MacBoom · rediseño

Tienda de equipos Apple revisados (Ica, Perú). React + Vite + Supabase, desplegable en Vercel.

**Estado: v0.1, prototipo funcional.** Corre sin base de datos en *modo demo* con datos de ejemplo.

## Probar en local

```bash
npm install
npm run dev
```

- Seguimiento de ejemplo: `/seguimiento?t=demo` · DNI `12345678`
- Panel (demo): `/admin`

## Conectar Supabase

1. Crea el proyecto en tu cuenta de Supabase.
2. En **SQL Editor** pega y ejecuta `supabase/schema.sql`.
3. En **Storage** crea los buckets `productos` (público) y `pedidos` (privado).
4. En **Authentication > Providers** activa Google.
5. Copia `.env.example` a `.env` y completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
6. Inicia sesión una vez en la app y ejecuta en el SQL Editor:
   `update profiles set role = 'admin' where email = 'tu-correo@gmail.com';`

## Qué incluye

| Área | Estado |
|---|---|
| Portada, catálogo con filtros por modalidad, ficha de producto | Hecho |
| Tema claro/oscuro con transición de "gota" | Hecho |
| Visor de imágenes a pantalla completa con zoom (usa el archivo original) | Hecho |
| Pedido por WhatsApp con combos | Hecho |
| Seguimiento seguro: el enlace solo lleva un token, el DNI se valida en el servidor | Hecho |
| Clave de recojo visible solo con el pago completo | Hecho (función SQL) |
| Regalos con stock propio (la etiqueta solo se muestra si hay unidades) | Hecho en datos; falta pantalla en el panel |
| Precio por pedido con historial de cambios | Hecho en datos; falta pantalla en el panel |
| Banner "En vivo ahora" activado desde el panel | Hecho |
| Cuenta con Google o enlace por correo, "Mis pedidos" | Hecho (necesita Supabase) |
| Panel: pedidos y estados | Base hecha |
| App instalable (manifest + service worker) | Base hecha |

## Pendiente

- Panel: crear pedido, registrar pagos, editar precio acordado, subir rótulo/ticket, gestionar regalos y métodos de pago.
- Notificaciones: guardar suscripciones push y enviarlas con una Edge Function; correo en cada cambio de estado.
- Fotos reales de productos en Storage (hoy se muestra una ilustración).
- Datos de la tienda por confirmar: número oficial de WhatsApp, RUC y razón social, dirección en Ica, política de garantía y devoluciones, Libro de Reclamaciones.
- Shalom: no se conoce una API pública; los estados se actualizan manualmente desde el panel.
- Direcciones antiguas del sitio actual: añadir redirecciones al migrar (ver la auditoría).

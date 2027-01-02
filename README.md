# MacBoom · rediseño

Tienda de equipos Apple revisados (Ica, Perú). React + Vite + Supabase, desplegada en Vercel.

Sin variables de entorno no hay datos: la tienda se ve vacía y el panel avisa qué falta conectar.

## Flujo de trabajo

`main` es producción: Vercel publica cada `git push` a `main` en pocos segundos. Cualquier otra rama genera una URL de prueba (preview) sin tocar la tienda. Si algo sale mal, en Vercel > Deployments se puede volver a la versión anterior con un clic.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # comprueba que compila antes de subir
```

## 1. Base de datos (Supabase)

En **SQL Editor**, en este orden:

1. `supabase/schema.sql`: tablas, reglas y seguridad base.
2. `supabase/002_admin.sql`: panel, Storage, seguridad de pedidos y datos de pago. Crea los buckets `productos` y `pedidos` solos.
3. `supabase/003_sitio.sql`: logo, fotos de portada e ingreso, redes y datos de la tienda editables desde Panel > Ajustes.
4. `supabase/004_permisos.sql`: permisos de las tablas para la API (corrige "permission denied for table ..." / 42501). Ejecútalo si la web no carga el catálogo.
3. `supabase/verify.sql`: **solo lectura**. Devuelve una tabla de comprobaciones (todo en `true`, salvo el administrador hasta que lo crees).
4. Opcional: `supabase/seed_catalogo.sql` carga 3 equipos por categoría (sin fotos) y un pedido de ejemplo ya entregado (`/seguimiento?t=ejemplo-macboom`, DNI `12345678`). Todo se edita desde el panel; las instrucciones para borrarlo están al inicio del archivo.

Ambos scripts se pueden repetir sin romper nada, pero si repites `schema.sql` repite también `002_admin.sql` después.

**Authentication**
- *Providers > Google*: activar (Client ID y Secret de Google Cloud; la URI de redirección autorizada es la que muestra Supabase: `https://<tu-proyecto>.supabase.co/auth/v1/callback`).
- *URL Configuration*: en **Site URL** el dominio de Vercel; en **Redirect URLs** agrega ese dominio con `/**` y `http://localhost:5173/**`.

**Primer administrador**: entra una vez a `/cuenta` con tu Google y ejecuta en el SQL Editor:

```sql
update profiles set role = 'admin' where email = 'tu-correo@gmail.com';
```

## 2. Despliegue (Vercel)

1. Vercel > *Add New > Project* > importar `Estrada165/MACBOOM`. Detecta Vite sola (`vercel.json` ya trae las reglas de rutas).
2. *Environment Variables* (sin espacios tras el `=`):
   - `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Supabase > Project Settings > API; la clave *anon* es pública por diseño, **nunca** uses la `service_role`).
   - `VITE_WHATSAPP` = número oficial en formato internacional sin `+`.
3. *Deploy*. Luego agrega el dominio de Vercel en Supabase (*URL Configuration*, ver arriba).

## 3. Cómo se carga el contenido (todo desde `/admin`)

| Pestaña | Qué se hace |
|---|---|
| **Equipos** | Crear y editar equipos, subir fotos, regalo incluido, preventa con fecha y % de reserva. |
| **Pedidos** | Crear pedido (separa el equipo solo), registrar pagos, cambiar el precio acordado con motivo, agregar etapas con rótulo o ticket, datos de Shalom y clave de recojo, entregar regalo, copiar el enlace de seguimiento o enviarlo por WhatsApp. |
| **Ajustes** | Medios de pago (logo, QR, cuenta, CCI), regalos con stock, categorías. |
| **En vivo** | Activar el banner con el enlace del live de TikTok; se apaga solo a la hora elegida. |

**Fotos.** La tienda pública no muestra ilustraciones: cada equipo tiene un espacio vacío ("Foto próximamente") hasta que subas fotos. Al subir, se guarda el original (hasta 2400 px) para el zoom y una miniatura de 720 px para el catálogo. Para el visor nítido conviene fotografiar con luz pareja: tapa, teclado, pantalla encendida, puertos y captura de salud de batería.

**Reglas de negocio que ya hace la base de datos**
- Crear un pedido congela el precio de catálogo y deja el equipo en *separado*. Cancelar lo libera; *Entregado* lo marca vendido.
- El precio acordado por pedido no cambia el precio del catálogo y deja historial con motivo.
- Un regalo solo se anuncia si hay stock, y se descuenta una sola vez al entregarlo.
- La clave de recojo solo se muestra al cliente con el pago completo.
- El cliente ve el seguimiento con su enlace + DNI (el DNI nunca viaja en la URL), o sin DNI si inició sesión con el mismo correo del pedido.

## 4. Avisos al celular (opcional)

Requiere Supabase CLI y una clave VAPID (`npx web-push generate-vapid-keys`).

1. En Vercel agrega `VITE_VAPID_PUBLIC_KEY` (la pública).
2. `supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:tu@correo.com SITE_URL=https://tu-dominio WEBHOOK_SECRET=<cadena larga al azar>`
3. `supabase functions deploy notify-order --no-verify-jwt`
4. Supabase > *Database > Webhooks* > nuevo: tabla `order_events`, evento `INSERT`, tipo *Supabase Edge Functions* > `notify-order`, con el encabezado `x-webhook-secret` igual a `WEBHOOK_SECRET`.
5. El cliente activa los avisos en *Mi cuenta > Activar avisos*. En iPhone solo funciona con la app instalada en la pantalla de inicio (iOS 16.4 o superior).

Solo reciben aviso los clientes que iniciaron sesión con el correo de su pedido.

## Estado

Probado de punta a punta contra Postgres real (sin Google): crear equipo con fotos, pedido, pagos, precio con motivo, etapa con rótulo, regalo, seguimiento anónimo y con cuenta, y bloqueos de seguridad.

**Sin probar todavía** (necesitan tus cuentas): inicio de sesión con Google, avisos push, el despliegue en Vercel y las políticas de Storage reales de Supabase.

## Pendiente de la tienda

Número oficial de WhatsApp (hay dos en el sitio actual), RUC y razón social, dirección en Ica (el pie del sitio actual dice Lima), política de garantía y devoluciones, Libro de Reclamaciones, y si se emite boleta o factura en todos los equipos. Shalom no tiene API pública conocida: las etapas se registran a mano. Al migrar, redirigir las direcciones antiguas (ver la auditoría).


## Seguridad y rendimiento (enero 2027)

- `supabase/017_endurecimiento.sql`: permisos mínimos, índices y políticas más rápidas. Es idempotente; ejecutarlo en el SQL Editor después de 016.
- `vercel.json` define la política de seguridad de contenido (CSP). Si cambias el script de tema de `index.html`, recalcula su hash sha256 y actualízalo allí.
- Las claves `SUPABASE_SERVICE_ROLE_KEY` y `GEMINI_API_KEY` viven solo como variables de Vercel (sin prefijo `VITE_`).

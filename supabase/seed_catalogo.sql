-- MacBoom · catálogo inicial (OPCIONAL, sin fotos)
-- 4 equipos por categoría + 1 pedido de ejemplo ya entregado para mostrar cómo se ve el seguimiento.
-- Las fotos se suben después desde Panel > Equipos. Todos los precios son editables desde el panel.
-- Ejecutar DESPUÉS de schema.sql y 002_admin.sql. Se puede correr más de una vez (no duplica).
--
-- Para quitar todo lo de ejemplo:
--   delete from orders   where code = 'MB-EJEMPLO';
--   delete from products where code like 'MB-EJ-%';

do $$
declare
  gift int := (select min(id) from gifts);
  cat_pro int := (select id from categories where slug = 'macbook-pro');
  cat_air int := (select id from categories where slug = 'macbook-air');
  cat_ipad int := (select id from categories where slug = 'ipad');
  cat_neo int := (select id from categories where slug = 'macbook-neo');
  cat_acc int := (select id from categories where slug = 'accesorios');
begin
  insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status) values
  -- ───── MacBook Pro ─────
  ('MB-EJ-PRO-1', 'macbook-pro-14-m1-pro-16gb-512gb', cat_pro, 'MacBook Pro 14" M1 Pro | 16GB | 512GB',
   'La Pro compacta para trabajar en serio: pantalla Liquid Retina XDR de 120 Hz, sonido de estudio y batería para todo el día. Ideal para diseño, programación y edición de video en 4K.',
   'inmediata', 'excelente', 3699, true, true,
   '{"Pantalla":"14.2\" Liquid Retina XDR","Procesador":"Apple M1 Pro, 8 núcleos","Memoria":"16 GB","Almacenamiento":"512 GB SSD","Puertos":"3 Thunderbolt 4, HDMI, SDXC, MagSafe 3","Año":"2021"}'::jsonb,
   94, 132, null, 30, gift, 'disponible'),
  ('MB-EJ-PRO-2', 'macbook-pro-16-m1-pro-32gb-1tb', cat_pro, 'MacBook Pro 16" M1 Pro | 32GB | 1TB',
   'Pantalla de 16 pulgadas y 32 GB de memoria para cargas exigentes: edición 4K, máquinas virtuales y desarrollo con varios entornos abiertos a la vez.',
   'preventa', 'excelente', 4599, true, true,
   '{"Pantalla":"16.2\" Liquid Retina XDR","Procesador":"Apple M1 Pro, 10 núcleos","Memoria":"32 GB","Almacenamiento":"1 TB SSD","Puertos":"3 Thunderbolt 4, HDMI, SDXC, MagSafe 3","Año":"2021"}'::jsonb,
   97, 88, current_date + 21, 30, gift, 'disponible'),
  ('MB-EJ-PRO-3', 'macbook-pro-14-m3-pro-18gb-512gb', cat_pro, 'MacBook Pro 14" M3 Pro | 18GB | 512GB',
   'Más potencia gráfica y mejor eficiencia con el chip M3 Pro. Para quien edita video, modela en 3D o compila proyectos grandes sin esperar.',
   'a_pedido', 'excelente', 5899, true, true,
   '{"Pantalla":"14.2\" Liquid Retina XDR","Procesador":"Apple M3 Pro, 11 núcleos","Memoria":"18 GB","Almacenamiento":"512 GB SSD","Puertos":"3 Thunderbolt 4, HDMI, SDXC, MagSafe 3","Año":"2023"}'::jsonb,
   null, null, null, 30, gift, 'disponible'),

  -- ───── MacBook Air ─────
  ('MB-EJ-AIR-1', 'macbook-air-13-m1-8gb-256gb', cat_air, 'MacBook Air 13" M1 | 8GB | 256GB',
   'Ligera, silenciosa y sin ventilador. La opción más inteligente para estudiar, trabajar y navegar con fluidez todo el día.',
   'inmediata', 'muy_bueno', 1999, true, true,
   '{"Pantalla":"13.3\" Retina","Procesador":"Apple M1, 8 núcleos","Memoria":"8 GB","Almacenamiento":"256 GB SSD","Puertos":"2 Thunderbolt / USB 4","Año":"2020"}'::jsonb,
   91, 210, null, 30, gift, 'disponible'),
  ('MB-EJ-AIR-2', 'macbook-air-13-m1-16gb-512gb', cat_air, 'MacBook Air 13" M1 | 16GB | 512GB',
   'La configuración más cómoda del Air M1: el doble de memoria y almacenamiento para programar, diseñar y trabajar con muchas pestañas sin que se sienta lenta.',
   'inmediata', 'muy_bueno', 2249, true, true,
   '{"Pantalla":"13.3\" Retina","Procesador":"Apple M1, 8 núcleos","Memoria":"16 GB","Almacenamiento":"512 GB SSD","Puertos":"2 Thunderbolt / USB 4","Año":"2020"}'::jsonb,
   93, 160, null, 30, gift, 'disponible'),
  ('MB-EJ-AIR-3', 'macbook-air-15-m2-16gb-512gb', cat_air, 'MacBook Air 15" M2 | 16GB | 512GB',
   'Pantalla amplia de 15 pulgadas en un cuerpo de solo 1,2 cm. Parlantes de seis altavoces y carga MagSafe para trabajar cómodo en cualquier lugar.',
   'preventa', 'excelente', 3499, true, true,
   '{"Pantalla":"15.3\" Liquid Retina","Procesador":"Apple M2, 8 núcleos","Memoria":"16 GB","Almacenamiento":"512 GB SSD","Puertos":"2 Thunderbolt / USB 4, MagSafe 3","Año":"2023"}'::jsonb,
   98, 45, current_date + 18, 30, gift, 'disponible'),

  -- ───── iPad ─────
  ('MB-EJ-IPAD-1', 'ipad-9na-gen-64gb-wifi', cat_ipad, 'iPad 9.ª gen | 64GB | Wi-Fi | 10.2"',
   'El iPad para empezar: perfecto para clases, lectura, videollamadas y entretenimiento. Compatible con Apple Pencil de 1.ª generación.',
   'inmediata', 'bueno', 899, false, false,
   '{"Pantalla":"10.2\" Retina","Procesador":"Apple A13 Bionic","Almacenamiento":"64 GB","Conectividad":"Wi-Fi","Año":"2021"}'::jsonb,
   null, null, null, 30, null, 'disponible'),
  ('MB-EJ-IPAD-2', 'ipad-air-m1-64gb-wifi', cat_ipad, 'iPad Air 5.ª gen M1 | 64GB | Wi-Fi',
   'Potencia de chip M1 en un iPad delgado y liviano. Pantalla Liquid Retina de 10.9", compatible con Apple Pencil 2 y Magic Keyboard.',
   'inmediata', 'excelente', 1950, true, true,
   '{"Pantalla":"10.9\" Liquid Retina","Procesador":"Apple M1","Almacenamiento":"64 GB","Conectividad":"Wi-Fi","Año":"2022"}'::jsonb,
   null, null, null, 30, null, 'disponible'),
  ('MB-EJ-IPAD-3', 'ipad-pro-11-m2-256gb-wifi', cat_ipad, 'iPad Pro 11" M2 | 256GB | Wi-Fi',
   'Pantalla ProMotion de 120 Hz y chip M2 para ilustrar, editar video y tomar notas con el Apple Pencil con casi cero latencia.',
   'preventa', 'excelente', 3199, true, true,
   '{"Pantalla":"11\" Liquid Retina, ProMotion 120 Hz","Procesador":"Apple M2","Almacenamiento":"256 GB","Conectividad":"Wi-Fi 6E","Año":"2022"}'::jsonb,
   null, null, current_date + 14, 30, null, 'disponible'),

  -- ───── MacBook Neo ─────
  ('MB-EJ-NEO-1', 'macbook-neo-13-256gb', cat_neo, 'MacBook Neo 13" | 8GB | 256GB',
   'La MacBook más accesible: chip A18 Pro, pantalla Liquid Retina de 13", teclado con Touch ID y hasta 16 horas de video. Ideal para el día a día y para estudiar.',
   'inmediata', 'excelente', 2449, true, true,
   '{"Pantalla":"13\" Liquid Retina","Procesador":"Apple A18 Pro, 6 núcleos","Memoria":"8 GB","Almacenamiento":"256 GB SSD","Puertos":"1 USB-C 3, 1 USB-C 2, jack 3.5 mm","Año":"2026"}'::jsonb,
   100, 8, null, 30, gift, 'disponible'),
  ('MB-EJ-NEO-2', 'macbook-neo-13-512gb', cat_neo, 'MacBook Neo 13" | 8GB | 512GB',
   'El doble de almacenamiento para fotos, proyectos y apps, con el mismo cuerpo ligero y colorido. Incluye Touch ID en el teclado.',
   'inmediata', 'excelente', 2899, true, true,
   '{"Pantalla":"13\" Liquid Retina","Procesador":"Apple A18 Pro, 6 núcleos","Memoria":"8 GB","Almacenamiento":"512 GB SSD","Puertos":"1 USB-C 3, 1 USB-C 2, jack 3.5 mm","Año":"2026"}'::jsonb,
   100, 5, null, 30, gift, 'disponible'),
  ('MB-EJ-NEO-3', 'macbook-neo-13-512gb-color-a-pedido', cat_neo, 'MacBook Neo 13" | 512GB | Color a elección',
   'Elige el acabado que quieras (plata, rosa, cítrico o índigo) y lo importamos para ti. Precio referencial: se confirma al coordinar.',
   'a_pedido', 'excelente', 3099, true, true,
   '{"Pantalla":"13\" Liquid Retina","Procesador":"Apple A18 Pro, 6 núcleos","Memoria":"8 GB","Almacenamiento":"512 GB SSD","Acabados":"Plata, Rosa, Cítrico, Índigo","Año":"2026"}'::jsonb,
   null, null, null, 30, gift, 'disponible'),

  -- ───── Accesorios ─────
  ('MB-EJ-ACC-1', 'cargador-usb-c-70w-apple', cat_acc, 'Cargador Apple USB-C 70 W',
   'Cargador original para MacBook Air y MacBook Pro de 13". Probado y con cable USB-C a MagSafe o USB-C según el equipo.',
   'inmediata', 'muy_bueno', 129, false, false,
   '{"Potencia":"70 W","Conector":"USB-C","Compatible":"MacBook Air y MacBook Pro 13\""}'::jsonb,
   null, null, null, 30, null, 'disponible'),
  ('MB-EJ-ACC-2', 'apple-pencil-usb-c', cat_acc, 'Apple Pencil (USB-C)',
   'Escribe, dibuja y anota en tu iPad con precisión. Se carga y empareja por USB-C. Compatible con los iPad con puerto USB-C.',
   'inmediata', 'excelente', 249, false, false,
   '{"Conexión":"USB-C","Compatible":"iPad con puerto USB-C","Sensibilidad":"Inclinación y precisión de pixel"}'::jsonb,
   null, null, null, 30, null, 'disponible'),
  ('MB-EJ-ACC-3', 'magic-mouse-usb-c-blanco', cat_acc, 'Magic Mouse (USB-C) blanco',
   'Superficie Multi-Touch para desplazarte con un dedo. Batería recargable y emparejamiento automático con tu Mac.',
   'inmediata', 'excelente', 219, false, false,
   '{"Conexión":"Bluetooth","Carga":"USB-C","Color":"Blanco"}'::jsonb,
   null, null, null, 30, null, 'disponible'),
  ('MB-EJ-PRO-4', 'macbook-pro-13-m2-8gb-256gb', cat_pro, 'MacBook Pro 13" M2 | 8GB | 256GB',
   'El Pro clásico con Touch Bar y ventilador activo: rinde parejo en tareas largas como programar, editar fotos o trabajar con documentos pesados.',
   'inmediata', 'muy_bueno', 2899, true, true,
   '{"Pantalla":"13.3\" Retina con Touch Bar","Procesador":"Apple M2, 8 núcleos","Memoria":"8 GB","Almacenamiento":"256 GB SSD","Puertos":"2 Thunderbolt / USB 4","Año":"2022"}'::jsonb,
   92, 175, null, 30, gift, 'disponible'),
  ('MB-EJ-AIR-4', 'macbook-air-13-m2-8gb-256gb', cat_air, 'MacBook Air 13" M2 | 8GB | 256GB',
   'Diseño renovado, pantalla más grande y carga MagSafe. Un Air para el día a día, con batería que dura toda la jornada.',
   'inmediata', 'excelente', 2599, true, true,
   '{"Pantalla":"13.6\" Liquid Retina","Procesador":"Apple M2, 8 núcleos","Memoria":"8 GB","Almacenamiento":"256 GB SSD","Puertos":"2 Thunderbolt / USB 4, MagSafe 3","Año":"2022"}'::jsonb,
   95, 74, null, 30, gift, 'disponible'),
  ('MB-EJ-IPAD-4', 'ipad-10ma-gen-64gb-wifi', cat_ipad, 'iPad 10.ª gen | 64GB | Wi-Fi | 10.9"',
   'Pantalla de 10,9 pulgadas, puerto USB-C y cámara frontal horizontal para videollamadas. Ideal para estudiar, dibujar y ver series.',
   'inmediata', 'excelente', 1299, true, true,
   '{"Pantalla":"10.9\" Liquid Retina","Procesador":"Apple A14 Bionic","Almacenamiento":"64 GB","Conectividad":"Wi-Fi","Año":"2022"}'::jsonb,
   null, null, null, 30, null, 'disponible'),
  ('MB-EJ-NEO-4', 'macbook-neo-13-256gb-citrico-preventa', cat_neo, 'MacBook Neo 13" | 8GB | 256GB | Cítrico',
   'El acabado cítrico, ahora en preventa. Reservas con un adelanto y sigues cada etapa hasta que llega a Ica.',
   'preventa', 'excelente', 2549, true, true,
   '{"Pantalla":"13\" Liquid Retina","Procesador":"Apple A18 Pro, 6 núcleos","Memoria":"8 GB","Almacenamiento":"256 GB SSD","Acabado":"Cítrico","Año":"2026"}'::jsonb,
   100, 3, current_date + 10, 30, gift, 'disponible'),
  ('MB-EJ-ACC-4', 'airpods-pro-2-usb-c', cat_acc, 'AirPods Pro (2.ª gen) USB-C',
   'Cancelación activa de ruido, modo ambiente y audio espacial. Estuche de carga con USB-C y estuche probado.',
   'inmediata', 'excelente', 749, false, false,
   '{"Chip":"Apple H2","Cancelación de ruido":"Activa","Estuche":"USB-C, MagSafe","Compatible":"iPhone, iPad y Mac"}'::jsonb,
   null, null, null, 30, null, 'disponible')
  on conflict (code) do nothing;

  -- Equipo del pedido de ejemplo (al crear el pedido pasa a 'vendido' y aparece con la etiqueta VENDIDO)
  insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, reserve_pct, gift_id, status)
  values ('MB-EJ-VENDIDO', 'macbook-air-13-m2-16gb-512gb-vendido', cat_air, 'MacBook Air 13" M2 | 16GB | 512GB',
          'Equipo de ejemplo ya entregado. Sirve para mostrar cómo se ve el seguimiento de un pedido completo.',
          'preventa', 'excelente', 3399, true, true,
          '{"Pantalla":"13.6\" Liquid Retina","Procesador":"Apple M2, 8 núcleos","Memoria":"16 GB","Almacenamiento":"512 GB SSD","Año":"2022"}'::jsonb,
          96, 62, 30, gift, 'disponible')
  on conflict (code) do nothing;
end $$;

-- Pedido de ejemplo, completado de principio a fin. Enlace: /seguimiento?t=ejemplo-macboom  ·  DNI: 12345678
do $$
declare pid uuid; oid uuid;
begin
  if exists (select 1 from orders where code = 'MB-EJEMPLO') then return; end if;
  select id into pid from products where code = 'MB-EJ-VENDIDO';
  if pid is null then return; end if;
  update products set status = 'disponible' where id = pid and status <> 'disponible';  -- el pedido lo vuelve a separar

  insert into orders (code, customer_name, customer_dni, customer_phone, product_id, agreed_price, status,
                      pickup_key, shalom_order, shalom_serial, warranty_until, notes, tracking_token, created_at)
  values ('MB-EJEMPLO', 'Valeria Quispe', '12345678', '51900000000', pid, 3299, 'entregado',
          '4821', '0457-1283940', 'A-4821', current_date + 170, 'Pedido de ejemplo. Puedes borrarlo cuando quieras.',
          'ejemplo-macboom', now() - interval '14 days')
  returning id into oid;

  update orders set gift_delivered = true where id = oid;   -- regalo ya entregado
  update products set status = 'vendido' where id = pid;

  delete from order_events where order_id = oid;           -- el disparador de alta crea uno con la hora de hoy

  insert into order_payments (order_id, amount, reference, paid_at) values
    (oid, 990.00, '48213', now() - interval '14 days'),
    (oid, 2309.00, '77120', now() - interval '3 days');

  insert into order_events (order_id, stage, label, note, created_at) values
    (oid, 'comprado-en-usa',        'Comprado en USA',        'Compramos tu equipo y lo inspeccionamos antes de enviarlo.', now() - interval '40 days'),
    (oid, 'rumbo-al-almacen-usa',   'Rumbo al almacén USA',   null, now() - interval '38 days'),
    (oid, 'en-almacen-usa',         'En almacén USA',         null, now() - interval '35 days'),
    (oid, 'embarcado-a-peru',       'Embarcado a Perú',       'Sale rumbo a Lima.', now() - interval '30 days'),
    (oid, 'llego-a-lima',           'Llegó a Lima',           null, now() - interval '24 days'),
    (oid, 'en-courier-aduana',      'En courier / aduana',    null, now() - interval '22 days'),
    (oid, 'rumbo-a-tienda',         'Rumbo a tienda',         null, now() - interval '18 days'),
    (oid, 'en-tienda',              'En tienda',              'Ya está en nuestra tienda de Ica, revisado y probado.', now() - interval '16 days'),
    (oid, 'preparando-envio',       'Preparando envío',       'Lo embalamos con protección antigolpes.', now() - interval '12 days'),
    (oid, 'guia-creada',            'Guía creada',            null, now() - interval '12 days'),
    (oid, 'entregado-a-shalom',     'Entregado a Shalom',     'Tu orden de envío está en la sección Datos de tu envío Shalom.', now() - interval '11 days'),
    (oid, 'en-camino',              'En camino',              'El paquete viaja con normalidad.', now() - interval '9 days'),
    (oid, 'listo-para-recoger',     'Listo para recoger',     'Ya puedes recogerlo. Tu clave está disponible con el pago completo.', now() - interval '4 days'),
    (oid, 'entregado',              'Entregado',              'Recogiste tu equipo. Gracias por comprar en MacBoom. Tu garantía ya está activa.', now() - interval '2 days');
end $$;

-- Datos del pedido de ejemplo para el certificado y el envío (requiere 005_seguimiento_etiquetas.sql)
do $$ begin
  if exists (select 1 from information_schema.columns where table_name='orders' and column_name='product_serial') then
    update orders set product_serial = 'FVFGJ2SAQ6LT', receipt_ref = 'Boleta EB01-10', shalom_code = 'HWKP',
           shalom_destination = 'SHALOM LIMA / LIMA / CALLE EJEMPLO'
     where code = 'MB-EJEMPLO';
  end if;
end $$;

-- Documentos de muestra del pedido de ejemplo (boleta, ticket y rótulo ficticios en /ejemplo). Requiere 005 y 006.
do $$ begin
  if exists (select 1 from information_schema.columns where table_name='orders' and column_name='receipt_url') then
    update orders set receipt_url = '/ejemplo/boleta.svg', shalom_ticket_url = '/ejemplo/ticket-shalom.svg', shalom_label_url = '/ejemplo/rotulo.svg'
     where code = 'MB-EJEMPLO';
  end if;
end $$;

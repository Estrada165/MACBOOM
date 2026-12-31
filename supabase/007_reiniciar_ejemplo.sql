-- MacBoom · REINICIAR el pedido de ejemplo (borra el anterior y lo crea de nuevo, completo)
-- Muestra las DOS líneas de tiempo: importación USA -> Perú y envío en Perú con Shalom.
-- Enlace: /seguimiento?t=ejemplo-macboom  ·  DNI: 12345678
-- Se puede ejecutar todas las veces que quieras. Solo toca el pedido MB-EJEMPLO.
-- Requisitos: haber ejecutado antes seed_catalogo.sql (crea el equipo MB-EJ-VENDIDO) y, para los documentos, 005 y 006.

do $$
declare oid uuid;
begin
  select id into oid from orders where code = 'MB-EJEMPLO';
  if oid is not null then
    delete from order_events   where order_id = oid;
    delete from order_payments where order_id = oid;
    delete from orders         where id = oid;
  end if;
  update products set status = 'disponible' where code = 'MB-EJ-VENDIDO';
end $$;

-- Pedido de ejemplo, completado de principio a fin. Enlace: /seguimiento?t=ejemplo-macboom  ·  DNI: 12345678
do $$
declare pid uuid; oid uuid;
begin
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

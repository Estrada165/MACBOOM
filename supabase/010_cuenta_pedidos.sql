-- MacBoom · 010 · Mi cuenta: pedidos con foto + pedido de prueba vinculado a tu cuenta
-- Se puede ejecutar varias veces. No borra datos.

-- 1) my_orders ahora devuelve la foto y el código del equipo
drop function if exists my_orders();
create or replace function my_orders()
returns table (id uuid, code text, status order_status, agreed_price numeric,
               tracking_token text, product_title text, created_at timestamptz,
               product_image text, product_code text)
language sql stable security definer set search_path = public as $$
  select o.id, o.code, o.status, o.agreed_price, o.tracking_token, p.title, o.created_at,
         (p.images)[1], p.code
  from orders o join products p on p.id = o.product_id
  where o.customer_id = auth.uid()
  order by o.created_at desc;
$$;
revoke execute on function my_orders() from public, anon;
grant  execute on function my_orders() to authenticated;

-- 2) Vincular el pedido de ejemplo (MB-EJEMPLO, ya entregado: con boleta, certificado y todo el recorrido)
--    a TU cuenta. Cambia el correo si usas otro. Antes debes haber creado la cuenta en /cuenta.
--    Requiere haber ejecutado 007_reiniciar_ejemplo.sql (crea el pedido de ejemplo).
update orders
   set customer_id = (select id from auth.users where lower(email) = lower('carlosestradamanchay@gmail.com')),
       customer_email = 'carlosestradamanchay@gmail.com'
 where code = 'MB-EJEMPLO'
   and exists (select 1 from auth.users where lower(email) = lower('carlosestradamanchay@gmail.com'));

-- 3) Segundo pedido de prueba EN CURSO (para ver Seguimiento): MB-PRUEBA, "En camino" con Shalom.
--    Enlace: /seguimiento?t=prueba-macboom · DNI 87654321. Toma un equipo disponible cualquiera (queda "separado").
--    Para quitarlo: delete from orders where code = 'MB-PRUEBA';  (y devuelve el equipo a "disponible" desde el admin)
do $$
declare pid uuid; oid uuid; uid uuid;
begin
  if exists (select 1 from orders where code = 'MB-PRUEBA') then return; end if;
  select id into uid from auth.users where lower(email) = lower('carlosestradamanchay@gmail.com');
  select id into pid from products where status = 'disponible' and code <> 'MB-EJ-VENDIDO' order by created_at limit 1;
  if pid is null then return; end if;
  insert into orders (code, customer_name, customer_dni, customer_phone, customer_email, customer_id, product_id, agreed_price, status,
                      shalom_order, shalom_serial, notes, tracking_token, created_at)
  values ('MB-PRUEBA', 'Carlos Estrada', '87654321', '51900000001', case when uid is not null then 'carlosestradamanchay@gmail.com' end, uid, pid,
          (select price from products where id = pid), 'enviado', '0457-1283999', 'B-1020', 'Pedido de prueba. Puedes borrarlo cuando quieras.',
          'prueba-macboom', now() - interval '9 days')
  returning id into oid;
  delete from order_events where order_id = oid;
  insert into order_payments (order_id, amount, reference, paid_at)
    values (oid, 500.00, '90001', now() - interval '8 days');
  insert into order_events (order_id, stage, label, note, created_at) values
    (oid, 'comprado-en-usa',      'Comprado en USA',      'Compramos tu equipo y lo inspeccionamos antes de enviarlo.', now() - interval '9 days'),
    (oid, 'en-almacen-usa',       'En almacén USA',       null, now() - interval '8 days'),
    (oid, 'embarcado-a-peru',     'Embarcado a Perú',     'Sale rumbo a Lima.', now() - interval '6 days'),
    (oid, 'llego-a-lima',         'Llegó a Lima',         null, now() - interval '4 days'),
    (oid, 'en-tienda',            'En tienda',            'Ya está en nuestra tienda de Ica, revisado y probado.', now() - interval '2 days'),
    (oid, 'preparando-envio',     'Preparando envío',     'Lo embalamos con protección antigolpes.', now() - interval '1 day'),
    (oid, 'entregado-a-shalom',   'Entregado a Shalom',   null, now() - interval '20 hours'),
    (oid, 'en-camino',            'En camino',            'El paquete viaja con normalidad.', now() - interval '5 hours');
end $$;

notify pgrst, 'reload schema';

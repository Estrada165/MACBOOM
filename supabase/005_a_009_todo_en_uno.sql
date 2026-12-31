-- MacBoom · SQL 005 a 009 en un solo archivo. Se puede ejecutar varias veces sin problema (si ya corriste alguno, no se rompe ni se duplica nada).
-- Contiene: 005 seguimiento y etiquetas · 006 fechas y mantenimiento · 007 reiniciar pedido de ejemplo · 008 ofertas · 009 reseñas y usuarios.


-- ════════════════════════════════════════════════
-- 005_seguimiento_etiquetas
-- ════════════════════════════════════════════════

-- 005 · Etiquetas de producto + datos extra del pedido (certificado, rótulo y ticket de Shalom)
-- Se puede ejecutar varias veces sin problema.

-- ───────── Etiquetas administrables ─────────
create table if not exists tags (
  id    serial primary key,
  name  text not null check (char_length(name) between 1 and 30),
  color text not null default 'gray' check (color in ('gray','green','amber','blue','red','violet','pink','teal')),
  sort  int  not null default 0
);
alter table tags enable row level security;
drop policy if exists tags_read on tags;
create policy tags_read on tags for select using (true);
drop policy if exists tags_admin on tags;
create policy tags_admin on tags for all using (is_admin()) with check (is_admin());

alter table products add column if not exists tag_ids int[] not null default '{}';

insert into tags (name, color, sort)
select * from (values
  ('Excelente', 'green', 1), ('Muy bueno', 'blue', 2), ('Oferta', 'red', 3),
  ('Nuevo ingreso', 'violet', 4), ('Últimas unidades', 'amber', 5)
) v(name, color, sort)
where not exists (select 1 from tags);

-- ───────── Datos extra del pedido ─────────
alter table orders add column if not exists product_serial     text;   -- N.º de serie del equipo (certificado)
alter table orders add column if not exists receipt_ref        text;   -- Ej. Boleta EB01-10
alter table orders add column if not exists purchase_date      date;   -- Fecha de compra (si es distinta a la de creación)
alter table orders add column if not exists shalom_code        text;
alter table orders add column if not exists shalom_destination text;   -- Ej. SHALOM PIURA / PIURA / 26 DE OCTUBRE
alter table orders add column if not exists shalom_label_url   text;   -- Rótulo
alter table orders add column if not exists shalom_ticket_url  text;   -- Ticket

-- ───────── Lo que ve el cliente (ahora con todo lo del certificado) ─────────
create or replace function build_tracking(o orders) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare paid numeric; res jsonb;
begin
  select coalesce(sum(amount), 0) into paid from order_payments where order_id = o.id;
  select jsonb_build_object(
    'code', o.code,
    'customer_name', o.customer_name,
    'customer_dni', o.customer_dni,
    'status', o.status,
    'created_at', o.created_at,
    'purchase_date', o.purchase_date,
    'product', (select jsonb_build_object('title', p.title, 'code', p.code, 'slug', p.slug, 'condition', p.condition,
                                          'modality', p.modality, 'images', p.images, 'specs', p.specs,
                                          'issues_receipt', p.issues_receipt)
                from products p where p.id = o.product_id),
    'list_price', o.list_price,
    'agreed_price', o.agreed_price,
    'paid', paid,
    'payments', coalesce((select jsonb_agg(jsonb_build_object('amount', amount, 'paid_at', paid_at, 'reference', reference)
                                           order by paid_at) from order_payments where order_id = o.id), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('stage', stage, 'label', label, 'note', note,
                                                            'attachment', attachment, 'at', created_at)
                                         order by created_at) from order_events where order_id = o.id), '[]'),
    'gift', case when o.gift_delivered is null then null else
              jsonb_build_object('name', (select g.name from products p join gifts g on g.id = p.gift_id where p.id = o.product_id),
                                 'delivered', o.gift_delivered) end,
    'pay_methods', case when paid < o.agreed_price then
              coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'label', label, 'holder', holder,
                                                            'account_number', account_number, 'cci', cci,
                                                            'qr_url', qr_url, 'logo_url', logo_url) order by sort, id)
                        from payment_methods where active), '[]') else '[]'::jsonb end,
    'shalom_order', o.shalom_order,
    'shalom_serial', o.shalom_serial,
    'shalom_code', o.shalom_code,
    'shalom_destination', o.shalom_destination,
    'shalom_label_url', o.shalom_label_url,
    'shalom_ticket_url', o.shalom_ticket_url,
    'pickup_key', case when paid >= o.agreed_price then o.pickup_key else null end,
    'product_serial', o.product_serial,
    'receipt_ref', o.receipt_ref,
    'warranty_until', o.warranty_until,
    'seller', (select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from site_settings where key in ('seller_name','seller_ruc','warranty_terms')),
    'updated_at', o.updated_at
  ) into res;
  return res;
end $$;
revoke execute on function build_tracking(orders) from public, anon, authenticated;

-- ───────── Permisos ─────────
grant select on tags to anon;
grant select, insert, update, delete on tags to authenticated;
grant usage, select on all sequences in schema public to authenticated;


-- ════════════════════════════════════════════════
-- 006_fechas_mantenimiento
-- ════════════════════════════════════════════════

-- 006 · Fechas previstas en el seguimiento, boleta de compra y latido contra la pausa por inactividad
-- Se puede ejecutar varias veces sin problema. Requiere haber ejecutado 005.

-- ───────── Etapas: hechas o previstas ─────────
alter table order_events add column if not exists done boolean not null default true;  -- false = etapa prevista
alter table order_events add column if not exists eta  date;                           -- fecha prevista (si done = false)
alter table orders add column if not exists receipt_url text;                          -- imagen o PDF de la boleta de compra

create or replace function build_tracking(o orders) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare paid numeric; res jsonb;
begin
  select coalesce(sum(amount), 0) into paid from order_payments where order_id = o.id;
  select jsonb_build_object(
    'code', o.code,
    'customer_name', o.customer_name,
    'customer_dni', o.customer_dni,
    'status', o.status,
    'created_at', o.created_at,
    'purchase_date', o.purchase_date,
    'product', (select jsonb_build_object('title', p.title, 'code', p.code, 'slug', p.slug, 'condition', p.condition,
                                          'modality', p.modality, 'images', p.images, 'specs', p.specs,
                                          'issues_receipt', p.issues_receipt)
                from products p where p.id = o.product_id),
    'list_price', o.list_price,
    'agreed_price', o.agreed_price,
    'paid', paid,
    'payments', coalesce((select jsonb_agg(jsonb_build_object('amount', amount, 'paid_at', paid_at, 'reference', reference)
                                           order by paid_at) from order_payments where order_id = o.id), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('stage', stage, 'label', label, 'note', note,
                                                            'attachment', attachment, 'at', created_at,
                                                            'done', done, 'eta', eta)
                                         order by created_at) from order_events where order_id = o.id), '[]'),
    'gift', case when o.gift_delivered is null then null else
              jsonb_build_object('name', (select g.name from products p join gifts g on g.id = p.gift_id where p.id = o.product_id),
                                 'delivered', o.gift_delivered) end,
    'pay_methods', case when paid < o.agreed_price then
              coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'label', label, 'holder', holder,
                                                            'account_number', account_number, 'cci', cci,
                                                            'qr_url', qr_url, 'logo_url', logo_url) order by sort, id)
                        from payment_methods where active), '[]') else '[]'::jsonb end,
    'shalom_order', o.shalom_order,
    'shalom_serial', o.shalom_serial,
    'shalom_code', o.shalom_code,
    'shalom_destination', o.shalom_destination,
    'shalom_label_url', o.shalom_label_url,
    'shalom_ticket_url', o.shalom_ticket_url,
    'receipt_url', o.receipt_url,
    'pickup_key', case when paid >= o.agreed_price then o.pickup_key else null end,
    'product_serial', o.product_serial,
    'receipt_ref', o.receipt_ref,
    'warranty_until', o.warranty_until,
    'seller', (select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from site_settings where key in ('seller_name','seller_ruc','warranty_terms')),
    'updated_at', o.updated_at
  ) into res;
  return res;
end $$;
revoke execute on function build_tracking(orders) from public, anon, authenticated;

-- ───────── Mantenimiento ─────────
-- Latido: una consulta mínima que cuenta como actividad (la usa el ping externo y pg_cron)
create or replace function ping() returns text language sql stable as $$ select 'ok'::text $$;
grant execute on function ping() to anon, authenticated;

-- Latido cada 3 días con pg_cron, si está disponible (el ping externo de GitHub Actions es el respaldo principal).
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron no está disponible: activa la extensión en Database → Extensions y vuelve a ejecutar este archivo.';
    return;
  end;
  perform cron.unschedule(jobid) from cron.job where jobname = 'macboom-latido';
  perform cron.schedule('macboom-latido', '0 9 */3 * *', 'select public.ping()');
exception when others then
  raise notice 'No se pudo programar pg_cron: %', sqlerrm;
end $$;


-- ════════════════════════════════════════════════
-- 007_reiniciar_ejemplo
-- ════════════════════════════════════════════════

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


-- ════════════════════════════════════════════════
-- 008_ofertas
-- ════════════════════════════════════════════════

-- MacBoom · Campañas de ofertas (Black Friday, Navidad, Fiestas Patrias, Año nuevo…)
-- Pega y ejecuta en el SQL Editor de TU proyecto. Se puede volver a correr sin problema.
--
-- Cada campaña tiene inicio y fin (fecha y hora). Dentro de ese rango la web muestra el precio
-- anterior tachado y el precio de oferta; al llegar el fin, todo vuelve solo al precio normal.
--   · Porcentaje a TODOS los equipos disponibles, o solo a los equipos elegidos.
--   · O un precio de oferta manual para un equipo concreto (tiene prioridad sobre el porcentaje).
-- El precio normal del equipo (products.price) nunca se modifica.
-- El precio de un pedido se sigue negociando aparte: "precio acordado" en cada pedido.

create table if not exists campaigns (
  id          bigint generated always as identity primary key,
  name        text not null,                       -- nombre interno
  label       text,                                -- etiqueta pública (si va vacía se usa el nombre)
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  mode        text not null default 'elegidos' check (mode in ('todos', 'elegidos')),
  percent     numeric(5,2) check (percent is null or (percent > 0 and percent <= 90)),
  active      boolean not null default true,       -- interruptor manual (pausar sin borrar)
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists campaign_items (
  campaign_id bigint not null references campaigns(id) on delete cascade,
  product_id  uuid   not null references products(id) on delete cascade,
  promo_price numeric(10,2) check (promo_price is null or promo_price >= 0),  -- vacío = usa el porcentaje
  primary key (campaign_id, product_id)
);

alter table campaigns      enable row level security;
alter table campaign_items enable row level security;

drop policy if exists campaigns_read  on campaigns;
drop policy if exists campaigns_admin on campaigns;
create policy campaigns_read  on campaigns for select using (active or public.is_admin());
create policy campaigns_admin on campaigns for all    using (public.is_admin()) with check (public.is_admin());

drop policy if exists campaign_items_read  on campaign_items;
drop policy if exists campaign_items_admin on campaign_items;
create policy campaign_items_read  on campaign_items for select
  using (exists (select 1 from campaigns c where c.id = campaign_id and (c.active or public.is_admin())));
create policy campaign_items_admin on campaign_items for all using (public.is_admin()) with check (public.is_admin());

grant select on campaigns, campaign_items to anon, authenticated;
grant insert, update, delete on campaigns, campaign_items to authenticated;

-- Campaña de ejemplo: "Año nuevo" (8 % a dos equipos y un precio manual)
do $$
declare cid bigint; pro uuid; air uuid;
begin
  if exists (select 1 from campaigns where name = 'Año nuevo') then return; end if;
  select id into pro from products where code = 'MB-EJ-PRO-1';
  select id into air from products where code = 'MB-EJ-AIR-1';
  if pro is null and air is null then return; end if;
  insert into campaigns (name, label, starts_at, ends_at, mode, percent)
  values ('Año nuevo', 'Año nuevo', now() - interval '1 day', timestamptz '2027-01-15 23:59:00-05', 'elegidos', 8)
  returning id into cid;
  if pro is not null then insert into campaign_items (campaign_id, product_id, promo_price) values (cid, pro, 3499); end if;
  if air is not null then insert into campaign_items (campaign_id, product_id) values (cid, air); end if;
end $$;

notify pgrst, 'reload schema';


-- ════════════════════════════════════════════════
-- 009_resenas_usuarios
-- ════════════════════════════════════════════════

-- MacBoom · 009 · Reseñas de clientes y lista de usuarios para el panel
-- Ejecutar DESPUÉS de 008_ofertas.sql. Se puede correr más de una vez.
-- 1) reviews: opiniones de clientes que ya recibieron su equipo (el admin puede ocultarlas o borrarlas).
-- 2) admin_users() y admin_user_orders(): lista de usuarios y su historial, solo visible para administradores.

create table if not exists reviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  order_id      uuid not null references orders(id) on delete cascade,
  author_name   text not null check (char_length(author_name) between 1 and 60),
  rating        int  not null check (rating between 1 and 5),
  comment       text check (comment is null or char_length(comment) <= 600),
  product_title text,
  status        text not null default 'visible' check (status in ('visible', 'oculta')),
  created_at    timestamptz not null default now(),
  unique (order_id)
);
create index if not exists reviews_status_idx on reviews (status, created_at desc);

alter table reviews enable row level security;

-- Lectura: todos ven las visibles; cada cliente ve las suyas; el admin ve todas.
drop policy if exists reviews_read on reviews;
create policy reviews_read on reviews for select to anon, authenticated
  using (status = 'visible' or user_id = auth.uid() or is_admin());

-- Los clientes no pueden leer la tabla de pedidos directamente, así que la comprobación va en una función segura.
create or replace function can_review(oid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from orders o where o.id = oid and o.customer_id = auth.uid() and o.status = 'entregado');
$$;
grant execute on function can_review(uuid) to authenticated;

-- Crear: solo sobre un pedido propio ya entregado.
drop policy if exists reviews_insert on reviews;
create policy reviews_insert on reviews for insert to authenticated
  with check (user_id = auth.uid() and status = 'visible' and can_review(order_id));

-- Moderar: solo el admin cambia el estado; el autor puede borrar la suya.
drop policy if exists reviews_admin_update on reviews;
create policy reviews_admin_update on reviews for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists reviews_delete on reviews;
create policy reviews_delete on reviews for delete to authenticated using (is_admin() or user_id = auth.uid());

grant select on reviews to anon, authenticated;
grant insert, update, delete on reviews to authenticated;

-- Lista de usuarios (solo administradores). No expone contraseñas: Supabase solo guarda su huella cifrada.
create or replace function admin_users()
returns table (id uuid, full_name text, email text, role text, created_at timestamptz,
               orders_count bigint, delivered_count bigint, last_order timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.email, p.role, p.created_at,
         (select count(*) from orders o where o.customer_id = p.id or (p.email is not null and lower(o.customer_email) = lower(p.email))),
         (select count(*) from orders o where (o.customer_id = p.id or (p.email is not null and lower(o.customer_email) = lower(p.email))) and o.status = 'entregado'),
         (select max(o.created_at) from orders o where o.customer_id = p.id or (p.email is not null and lower(o.customer_email) = lower(p.email)))
  from profiles p
  where is_admin()
  order by p.created_at desc;
$$;

create or replace function admin_user_orders(uid uuid)
returns table (code text, status order_status, agreed_price numeric, product_title text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.code, o.status, o.agreed_price, p.title, o.created_at
  from orders o
  join products p on p.id = o.product_id
  join profiles u on u.id = uid
  where is_admin() and (o.customer_id = uid or (u.email is not null and lower(o.customer_email) = lower(u.email)))
  order by o.created_at desc;
$$;

revoke all on function admin_users() from public, anon;
revoke all on function admin_user_orders(uuid) from public, anon;
grant execute on function admin_users() to authenticated;
grant execute on function admin_user_orders(uuid) to authenticated;

-- Interruptor para ocultar el pedido y el DNI de ejemplo en la web (por defecto se muestran)
insert into site_settings (key, value) values ('show_examples', '1') on conflict (key) do nothing;

notify pgrst, 'reload schema';

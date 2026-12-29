-- MacBoom · migración 002: panel de administración, Storage y seguridad de pedidos
-- Ejecutar DESPUÉS de schema.sql, en Supabase > SQL Editor. Es idempotente (se puede repetir).

-- ───────────────────────── 1. Seguridad de pedidos ─────────────────────────
-- Antes el cliente podía leer su fila completa de "orders" (incluida la nota interna y la
-- clave de recojo aunque no hubiera pagado). Ahora solo el admin lee las tablas; el cliente
-- entra por funciones que devuelven únicamente lo que corresponde.
drop policy if exists orders_read on orders;
drop policy if exists order_events_read on order_events;
drop policy if exists order_payments_read on order_payments;

alter table orders drop constraint if exists orders_dni_format;
alter table orders add constraint orders_dni_format
  check (customer_dni is null or customer_dni ~ '^[0-9]{8,12}$');

-- ───────────────────────── 2. Reglas del pedido ─────────────────────────
-- Antes de insertar: congela el precio de catálogo, propone el precio acordado
-- (editable) y marca el regalo como pendiente solo si todavía hay stock.
create or replace function order_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
declare p products%rowtype; g gifts%rowtype;
begin
  select * into p from products where id = new.product_id;
  if not found then raise exception 'Equipo no encontrado'; end if;
  new.list_price   := p.price;
  new.agreed_price := coalesce(new.agreed_price, p.price);
  if p.gift_id is not null then
    select * into g from gifts where id = p.gift_id;
    if g.stock > 0 then new.gift_delivered := false; end if;
  end if;
  return new;
end $$;

drop trigger if exists orders_before_insert on orders;
create trigger orders_before_insert before insert on orders
  for each row execute function order_defaults();

-- Cambio de estado: deja la etapa en la línea de tiempo y mueve el equipo del catálogo
create or replace function on_order_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare lbl text;
begin
  if new.status is distinct from old.status then
    lbl := case new.status
      when 'reservado'    then 'Equipo separado'
      when 'en_proceso'   then 'En proceso'
      when 'en_tienda'    then 'Equipo en tienda'
      when 'enviado'      then 'Enviado'
      when 'listo_recojo' then 'Listo para recoger'
      when 'entregado'    then 'Entregado'
      when 'cancelado'    then 'Pedido cancelado'
    end;
    insert into order_events (order_id, stage, label, created_by)
    values (new.id, new.status::text, lbl, auth.uid());

    if new.status = 'cancelado' then
      update products set status = 'disponible' where id = new.product_id and status = 'separado';
    elsif new.status = 'entregado' then
      update products set status = 'vendido' where id = new.product_id;
    elsif old.status = 'cancelado' then
      update products set status = 'separado' where id = new.product_id and status = 'disponible';
      if not found then
        raise exception 'El equipo ya no está disponible: no se puede reactivar este pedido';
      end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists orders_status_change on orders;
create trigger orders_status_change after update of status on orders
  for each row execute function on_order_status_change();

-- Precio acordado con motivo (no toca el precio del catálogo)
create or replace function log_price_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.agreed_price is distinct from old.agreed_price then
    insert into price_history (order_id, old_price, new_price, reason, changed_by)
    values (new.id, old.agreed_price, new.agreed_price,
            nullif(current_setting('mb.price_reason', true), ''), auth.uid());
  end if;
  return new;
end $$;

create or replace function set_agreed_price(p_order uuid, p_price numeric, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'No autorizado'; end if;
  if p_price is null or p_price < 0 then raise exception 'Precio inválido'; end if;
  perform set_config('mb.price_reason', coalesce(p_reason, ''), true);
  update orders set agreed_price = p_price where id = p_order;
end $$;

-- Entregar el regalo: descuenta una unidad una sola vez y lo deja en la línea de tiempo
create or replace function deliver_gift(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g int; done boolean;
begin
  if not is_admin() then raise exception 'No autorizado'; end if;
  select p.gift_id, o.gift_delivered into g, done
    from orders o join products p on p.id = o.product_id where o.id = p_order;
  if g is null then raise exception 'Este equipo no tiene regalo'; end if;
  if done is true then raise exception 'El regalo ya fue entregado'; end if;
  update gifts set stock = stock - 1 where id = g and stock > 0;
  if not found then raise exception 'Sin stock del regalo'; end if;
  update orders set gift_delivered = true where id = p_order;
  insert into order_events (order_id, stage, label, created_by)
  values (p_order, 'regalo', 'Regalo entregado', auth.uid());
end $$;

-- ───────────────────────── 3. Lo que ve el cliente ─────────────────────────
-- Arma el seguimiento. Función interna: nadie la llama directamente.
create or replace function build_tracking(o orders) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare paid numeric; res jsonb;
begin
  select coalesce(sum(amount), 0) into paid from order_payments where order_id = o.id;
  select jsonb_build_object(
    'code', o.code,
    'customer_name', o.customer_name,
    'status', o.status,
    'product', (select jsonb_build_object('title', p.title, 'condition', p.condition, 'modality', p.modality,
                                          'images', p.images, 'specs', p.specs)
                from products p where p.id = o.product_id),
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
    'pickup_key', case when paid >= o.agreed_price then o.pickup_key else null end,
    'warranty_until', o.warranty_until,
    'updated_at', o.updated_at
  ) into res;
  return res;
end $$;

revoke execute on function build_tracking(orders) from public, anon, authenticated;

-- Con enlace + DNI (cliente sin cuenta). Misma respuesta si falla el token o el DNI.
create or replace function get_order_tracking(p_token text, p_dni text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o orders%rowtype;
begin
  select * into o from orders where tracking_token = p_token;
  if not found or o.customer_dni is null or o.customer_dni <> p_dni then return null; end if;
  return build_tracking(o);
end $$;

-- Con sesión iniciada: si el pedido está vinculado a la cuenta no hace falta el DNI
create or replace function get_my_order_tracking(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o orders%rowtype;
begin
  if auth.uid() is null then return null; end if;
  select * into o from orders where tracking_token = p_token and customer_id = auth.uid();
  if not found then return null; end if;
  return build_tracking(o);
end $$;

create or replace function my_orders()
returns table (id uuid, code text, status order_status, agreed_price numeric,
               tracking_token text, product_title text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.id, o.code, o.status, o.agreed_price, o.tracking_token, p.title, o.created_at
  from orders o join products p on p.id = o.product_id
  where o.customer_id = auth.uid()
  order by o.created_at desc;
$$;

-- Vincula a la cuenta los pedidos creados con el mismo correo (verificado)
create or replace function claim_my_orders() returns int
language plpgsql security definer set search_path = public, auth as $$
declare n int; em text;
begin
  if auth.uid() is null then return 0; end if;
  select lower(email) into em from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if em is null then return 0; end if;
  update orders set customer_id = auth.uid()
   where customer_id is null and lower(customer_email) = em;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function get_my_order_tracking(text), my_orders(), claim_my_orders(),
                           set_agreed_price(uuid, numeric, text), deliver_gift(uuid) from public, anon;
grant  execute on function get_my_order_tracking(text), my_orders(), claim_my_orders(),
                           set_agreed_price(uuid, numeric, text), deliver_gift(uuid) to authenticated;
grant  execute on function get_order_tracking(text, text) to anon, authenticated;

-- Logos de medios de pago para mostrar en la web (sin números de cuenta)
create or replace view payment_methods_public as
  select id, kind, label, logo_url, sort from payment_methods where active;
grant select on payment_methods_public to anon, authenticated;

-- ───────────────────────── 4. Storage ─────────────────────────
-- productos: fotos (original + miniatura), logos y QR · pedidos: rótulos y tickets.
-- Ambos son públicos de lectura pero con nombres aleatorios imposibles de adivinar; el enlace
-- a un documento de pedido solo se entrega tras validar enlace + DNI (o la sesión del dueño).
-- Solo el admin puede subir, cambiar o borrar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('productos', 'productos', true,  8388608,  array['image/jpeg','image/png','image/webp']),
  ('pedidos',   'pedidos',   true, 12582912,  array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists mb_storage_admin_select on storage.objects;
drop policy if exists mb_storage_admin_insert on storage.objects;
drop policy if exists mb_storage_admin_update on storage.objects;
drop policy if exists mb_storage_admin_delete on storage.objects;
create policy mb_storage_admin_select on storage.objects for select to authenticated
  using (bucket_id in ('productos','pedidos') and public.is_admin());
create policy mb_storage_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('productos','pedidos') and public.is_admin());
create policy mb_storage_admin_update on storage.objects for update to authenticated
  using (bucket_id in ('productos','pedidos') and public.is_admin())
  with check (bucket_id in ('productos','pedidos') and public.is_admin());
create policy mb_storage_admin_delete on storage.objects for delete to authenticated
  using (bucket_id in ('productos','pedidos') and public.is_admin());

-- ───────────────────────── 5. Medios de pago de partida ─────────────────────────
-- Quedan inactivos y sin datos: se completan y activan desde el panel.
insert into payment_methods (kind, label, sort, active)
select * from (values
  ('yape', 'Yape', 1, false),
  ('plin', 'Plin', 2, false),
  ('transferencia', 'Transferencia bancaria', 3, false),
  ('tarjeta', 'Tarjeta de crédito o débito', 4, false)
) v(kind, label, sort, active)
where not exists (select 1 from payment_methods);

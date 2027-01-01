-- 016 · Contraentrega en Ica (pago y entrega en persona)
-- Pega todo en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez sin problema.
--
-- Cada pedido tiene un TIPO DE ENTREGA:
--   envio          → se despacha por Shalom (ticket, rótulo, clave de recojo). Es lo de siempre.
--   contraentrega  → se separa con un adelanto y el saldo se paga en persona, en un punto acordado en Ica.
-- Los pedidos que ya existen quedan como "envio".

alter table orders add column if not exists delivery_type text not null default 'envio';
alter table orders add column if not exists meet_point    text;          -- Punto de encuentro (lugar)
alter table orders add column if not exists meet_at       timestamptz;   -- Fecha y hora pactadas
alter table orders add column if not exists meet_note     text;          -- Nota visible para el cliente

do $$ begin
  alter table orders add constraint orders_delivery_type_chk check (delivery_type in ('envio', 'contraentrega'));
exception when duplicate_object then null; end $$;

-- 1) El seguimiento del cliente recibe el tipo de entrega y los datos del encuentro.
do $$
declare d text;
begin
  select pg_get_functiondef('public.build_tracking(public.orders)'::regprocedure) into d;
  if d not like '%delivery_type%' then
    d := replace(d, '''updated_at'', o.updated_at',
      '''delivery_type'', o.delivery_type, ''meet_point'', o.meet_point, ''meet_at'', o.meet_at, ''meet_note'', o.meet_note, ''updated_at'', o.updated_at');
    execute d;
  end if;
end $$;

-- 2) Los nombres de las etapas automáticas cambian según el tipo de entrega.
create or replace function on_order_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare lbl text;
begin
  if new.status is distinct from old.status then
    if new.delivery_type = 'contraentrega' then
      lbl := case new.status
        when 'reservado'    then 'Equipo separado'
        when 'en_proceso'   then 'Punto de encuentro coordinado'
        when 'en_tienda'    then 'Equipo en tienda'
        when 'enviado'      then 'En camino al punto de encuentro'
        when 'listo_recojo' then 'Listo para la entrega'
        when 'entregado'    then 'Entregado y pagado'
        when 'cancelado'    then 'Pedido cancelado'
      end;
    else
      lbl := case new.status
        when 'reservado'    then 'Equipo separado'
        when 'en_proceso'   then 'En proceso'
        when 'en_tienda'    then 'Equipo en tienda'
        when 'enviado'      then 'Enviado'
        when 'listo_recojo' then 'Listo para recoger'
        when 'entregado'    then 'Entregado'
        when 'cancelado'    then 'Pedido cancelado'
      end;
    end if;
    insert into order_events (order_id, stage, label, created_by)
    values (new.id, new.status::text, lbl, auth.uid());

    if new.status = 'cancelado' then
      update products set status = 'disponible' where id = new.product_id and status in ('separado', 'vendido');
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

-- 3) "Mis pedidos" en la cuenta del cliente también conoce el tipo de entrega (para nombrar bien el estado).
drop function if exists my_orders();
create function my_orders()
returns table (id uuid, code text, status order_status, agreed_price numeric,
               tracking_token text, product_title text, created_at timestamptz,
               product_image text, product_code text, delivery_type text)
language sql stable security definer set search_path = public as $$
  select o.id, o.code, o.status, o.agreed_price, o.tracking_token, p.title, o.created_at,
         (p.images)[1], p.code, o.delivery_type
  from orders o join products p on p.id = o.product_id
  where o.customer_id = auth.uid()
  order by o.created_at desc;
$$;
revoke execute on function my_orders() from public, anon;
grant  execute on function my_orders() to authenticated;

notify pgrst, 'reload schema';

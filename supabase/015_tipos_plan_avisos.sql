-- MacBoom · 015 · Tipo de accesorio, plan de cuotas visible al cliente y preferencias de avisos
-- Se puede ejecutar más de una vez. Ejecútalo después del 014.

-- 1) Tipo de accesorio (cargador, mouse, funda…): texto libre, se escribe en cada equipo.
alter table products add column if not exists kind text;

-- 2) Preferencias de avisos de cada cuenta (las lee el envío de notificaciones).
alter table profiles add column if not exists notify_prefs jsonb not null default '{}'::jsonb;

-- 3) El cliente ve su plan de cuotas en el seguimiento.
--    Se valida igual que el seguimiento: token + DNI del titular, o cuenta vinculada al pedido.
create or replace function get_order_plan(p_token text, p_dni text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o orders%rowtype;
begin
  select * into o from orders where tracking_token = p_token;
  if not found then return null; end if;
  if not ((p_dni is not null and o.customer_dni = p_dni) or (auth.uid() is not null and o.customer_id = auth.uid())) then
    return null;
  end if;
  return jsonb_build_object(
    'agreed_price', o.agreed_price,
    'paid', coalesce((select sum(amount) from order_payments where order_id = o.id), 0),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('label', label, 'percent', percent, 'amount', amount, 'due_on', due_on) order by position)
                      from order_installments where order_id = o.id), '[]'::jsonb)
  );
end $$;
grant execute on function get_order_plan(text, text) to anon, authenticated;

-- 4) El pedido de ejemplo del seguimiento muestra un plan 30 · 20 · 50 (si existe y no tiene plan).
do $$
declare oid uuid;
begin
  select id into oid from orders where tracking_token = 'ejemplo-macboom';
  if oid is not null and not exists (select 1 from order_installments where order_id = oid) then
    insert into order_installments (order_id, position, label, percent) values
      (oid, 1, 'Separación', 30), (oid, 2, 'Segundo pago', 20), (oid, 3, 'Pago final', 50);
  end if;
end $$;

notify pgrst, 'reload schema';
select 'ok' as resultado;

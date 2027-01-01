-- MacBoom · 014 · Plan de pagos por cuotas (opcional) para los pedidos
-- El plan es solo un calendario (ej. 30% + 20% + 50%). Lo que cuenta como pagado
-- sigue siendo la tabla order_payments: cada pago/abono/separación se va aplicando
-- a las cuotas en orden. Se puede ejecutar más de una vez.

create table if not exists order_installments (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  position   int  not null,
  label      text not null,
  percent    numeric(6,2) check (percent > 0 and percent <= 100),  -- si es null se usa amount
  amount     numeric(10,2) check (amount > 0),
  due_on     date,
  created_at timestamptz not null default now(),
  check (percent is not null or amount is not null)
);
create index if not exists order_installments_order_idx on order_installments(order_id, position);

alter table order_installments enable row level security;
drop policy if exists order_installments_admin on order_installments;
create policy order_installments_admin on order_installments
  for all using (is_admin()) with check (is_admin());

grant select, insert, update, delete on order_installments to authenticated;

-- Al pedido de prueba (si existe) se le pone el plan 30 · 20 · 50 para probar.
do $$
declare oid uuid;
begin
  select id into oid from orders where code = 'MB-PRUEBA';
  if oid is not null then
    delete from order_installments where order_id = oid;
    insert into order_installments (order_id, position, label, percent) values
      (oid, 1, 'Separación', 30),
      (oid, 2, 'Segundo pago', 20),
      (oid, 3, 'Pago final', 50);
  end if;
end $$;

notify pgrst, 'reload schema';

select 'ok' as resultado, (select count(*) from order_installments) as cuotas;

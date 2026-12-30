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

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

-- 017 · Endurecimiento y rendimiento (auditoría de enero 2027)
-- Idempotente: se puede ejecutar más de una vez. No borra datos ni cambia el comportamiento de la tienda.
-- Ejecutar en el SQL Editor de Supabase.

-- ───────────── 1. Seguridad ─────────────

-- 1.1 Las funciones de trigger no deben poder llamarse desde la API pública.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

-- 1.2 Reseñas: solo quien tiene sesión necesita saber si puede reseñar.
revoke execute on function public.can_review(uuid) from public, anon;
grant  execute on function public.can_review(uuid) to authenticated;

-- 1.3 Perfil propio: el cliente solo puede cambiar su nombre y sus avisos (no su correo ni su rol).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant  update (full_name, notify_prefs) on public.profiles to authenticated;
-- La política anterior consultaba la misma tabla para bloquear el cambio de rol y provocaba un error de recursión
-- ("infinite recursion detected in policy") al guardar el perfil. Ahora el rol no puede cambiarse porque la
-- columna ni siquiera tiene permiso de escritura, y la política queda simple y rápida.
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- 1.4 Defensa extra: estas tablas solo se escriben desde el panel (RLS ya lo exige; aquí se quita el permiso de base).
revoke insert, update, delete on
  public.campaign_items, public.campaigns, public.categories, public.gifts, public.live_sessions,
  public.order_events, public.order_installments, public.order_payments, public.orders,
  public.payment_methods, public.price_history, public.products, public.site_settings, public.tags
  from anon;

-- 1.5 Límites de texto: evitan relleno masivo de la base con reseñas o suscripciones enormes.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'reviews_len_chk') then
    alter table public.reviews add constraint reviews_len_chk
      check (char_length(coalesce(comment, '')) <= 1200 and char_length(coalesce(author_name, '')) <= 80 and char_length(coalesce(product_title, '')) <= 200) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'push_subscriptions_len_chk') then
    alter table public.push_subscriptions add constraint push_subscriptions_len_chk
      check (char_length(endpoint) <= 1000 and char_length(p256dh) <= 300 and char_length(auth) <= 100) not valid;
  end if;
end $$;

-- 1.6 Funciones sin ruta de búsqueda fija (buena práctica de Supabase).
alter function public.touch_updated_at() set search_path = public;
alter function public.site_settings_touch() set search_path = public;

-- ───────────── 2. Rendimiento ─────────────

-- 2.1 Índices en columnas que se consultan siempre (pedidos, pagos, etapas, reseñas, avisos).
create index if not exists order_payments_order_idx     on public.order_payments (order_id, paid_at);
create index if not exists order_payments_method_idx    on public.order_payments (method_id);
create index if not exists orders_product_idx           on public.orders (product_id);
create index if not exists orders_created_idx           on public.orders (created_at desc);
create index if not exists orders_status_idx            on public.orders (status);
create index if not exists orders_email_idx             on public.orders (lower(customer_email)) where customer_id is null;
create index if not exists price_history_order_idx      on public.price_history (order_id, changed_at desc);
create index if not exists push_subscriptions_user_idx  on public.push_subscriptions (user_id);
create index if not exists reviews_user_idx             on public.reviews (user_id);
create index if not exists products_created_idx         on public.products (created_at desc);
create index if not exists products_gift_idx            on public.products (gift_id);
create index if not exists campaign_items_product_idx   on public.campaign_items (product_id);

-- 2.2 Políticas más rápidas: is_admin() y auth.uid() se calculan una sola vez por consulta, no por fila.
do $$
declare p record; q text; w text;
begin
  for p in select schemaname, tablename, policyname, qual, with_check from pg_policies where schemaname = 'public' loop
    q := p.qual; w := p.with_check;
    if q is not null and q !~* 'select (public\.)?is_admin|select auth\.uid' then
      q := regexp_replace(q, '(?<!select )\m(public\.)?is_admin\(\)', '(select is_admin())', 'g');
      q := regexp_replace(q, '(?<!select )\mauth\.uid\(\)', '(select auth.uid())', 'g');
    else q := null; end if;
    if w is not null and w !~* 'select (public\.)?is_admin|select auth\.uid' then
      w := regexp_replace(w, '(?<!select )\m(public\.)?is_admin\(\)', '(select is_admin())', 'g');
      w := regexp_replace(w, '(?<!select )\mauth\.uid\(\)', '(select auth.uid())', 'g');
    else w := null; end if;
    if q is not null and q <> p.qual then
      execute format('alter policy %I on %I.%I using (%s)', p.policyname, p.schemaname, p.tablename, q);
    end if;
    if w is not null and w <> p.with_check then
      execute format('alter policy %I on %I.%I with check (%s)', p.policyname, p.schemaname, p.tablename, w);
    end if;
  end loop;
end $$;

-- 2.3 Estadísticas al día para el planificador.
analyze public.orders; analyze public.order_payments; analyze public.order_events; analyze public.products;

notify pgrst, 'reload schema';

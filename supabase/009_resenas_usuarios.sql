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

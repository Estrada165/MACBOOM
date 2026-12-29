-- MacBoom · esquema de base de datos (Supabase / PostgreSQL)
-- Ejecutar completo en: Supabase > SQL Editor. Es idempotente en lo posible.
-- Después: Authentication > Providers > Google (activar) y crear tu usuario admin
-- (ver al final: "Primer administrador").

create extension if not exists pgcrypto;

-- ───────────────────────── Tipos ─────────────────────────
do $$ begin
  create type modality as enum ('inmediata', 'preventa', 'a_pedido');
exception when duplicate_object then null; end $$;

do $$ begin
  create type product_condition as enum ('excelente', 'muy_bueno', 'bueno');
exception when duplicate_object then null; end $$;

do $$ begin
  create type product_status as enum ('disponible', 'separado', 'vendido', 'oculto');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum (
    'reservado',      -- pedido creado, equipo separado
    'en_proceso',     -- importación / preparación
    'en_tienda',      -- equipo ya está en tienda
    'enviado',        -- entregado a Shalom (provincia)
    'listo_recojo',   -- en agencia / tienda esperando al cliente
    'entregado',
    'cancelado'
  );
exception when duplicate_object then null; end $$;

-- ───────────────────────── Perfiles y roles ─────────────────────────
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text,
  email      text,
  role       text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Crea el perfil automáticamente al registrarse (Google o correo)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
          new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function handle_new_user();

-- ───────────────────────── Catálogo ─────────────────────────
create table if not exists categories (
  id        serial primary key,
  slug      text unique not null,
  name      text not null,
  image_url text,
  sort      int not null default 0,
  active    boolean not null default true
);

-- Regalos con stock propio: la etiqueta solo se muestra si hay unidades
create table if not exists gifts (
  id    serial primary key,
  name  text not null,
  stock int not null default 0 check (stock >= 0)
);

create table if not exists products (
  id              uuid primary key default gen_random_uuid(),
  code            text unique not null,            -- ej. JJ08-15622-66266
  slug            text unique not null,            -- ej. macbook-pro-m1-pro-16gb-1tb
  category_id     int references categories(id),
  title           text not null,
  description     text,
  modality        modality not null default 'inmediata',
  condition       product_condition,
  price           numeric(10,2) not null check (price >= 0),
  price_includes_igv boolean not null default true,
  issues_receipt  boolean not null default true,   -- boleta/factura
  specs           jsonb not null default '{}'::jsonb,
  images          text[] not null default '{}',    -- URLs de Storage (originales)
  battery_health  int,
  battery_cycles  int,
  eta_date        date,                            -- llegada referencial (preventa)
  reserve_pct     int not null default 30 check (reserve_pct between 0 and 100),
  gift_id         int references gifts(id),
  location        text not null default 'Tienda física (Ica)',
  status          product_status not null default 'disponible',
  created_at      timestamptz not null default now()
);
create index if not exists products_category_idx on products(category_id);
create index if not exists products_status_idx on products(status);

-- ───────────────────────── Medios de pago ─────────────────────────
create table if not exists payment_methods (
  id             serial primary key,
  kind           text not null check (kind in ('yape','plin','transferencia','tarjeta')),
  label          text not null,
  holder         text,
  account_number text,
  cci            text,
  qr_url         text,
  logo_url       text,
  sort           int not null default 0,
  active         boolean not null default true
);

-- ───────────────────────── Pedidos ─────────────────────────
create table if not exists orders (
  id             uuid primary key default gen_random_uuid(),
  code           text unique not null default ('MB-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6))),
  customer_id    uuid references auth.users(id) on delete set null,
  customer_name  text not null,
  customer_dni   text,                              -- solo admin y dueño (RLS)
  customer_phone text,
  customer_email text,
  product_id     uuid not null references products(id),
  list_price     numeric(10,2) not null,            -- precio del catálogo al reservar
  agreed_price   numeric(10,2) not null,            -- precio acordado (puede diferir)
  payment_plan   jsonb not null default '[{"label":"Reserva","pct":30},{"label":"Saldo","pct":70}]',
  status         order_status not null default 'reservado',
  gift_delivered boolean,                           -- null = sin regalo prometido
  pickup_key     text,                              -- clave de recojo (Shalom)
  shalom_order   text,
  shalom_serial  text,
  warranty_until date,
  notes          text,                              -- nota interna
  tracking_token text unique not null default encode(gen_random_bytes(16), 'hex'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists orders_customer_idx on orders(customer_id);

create table if not exists order_payments (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  amount     numeric(10,2) not null check (amount > 0),
  method_id  int references payment_methods(id),
  reference  text,                                  -- ej. últimos dígitos de la operación
  paid_at    timestamptz not null default now()
);

-- Línea de tiempo visible para el cliente
create table if not exists order_events (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  stage      text not null,                         -- ej. 'embarcado', 'en_aduana', 'entregado_shalom'
  label      text not null,
  note       text,                                  -- visible al cliente
  attachment text,                                  -- URL de rótulo/ticket (original, alta resolución)
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);
create index if not exists order_events_order_idx on order_events(order_id, created_at);

create table if not exists price_history (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  old_price  numeric(10,2),
  new_price  numeric(10,2),
  reason     text,
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now()
);

-- ───────────────────────── En vivo y notificaciones ─────────────────────────
create table if not exists live_sessions (
  id        serial primary key,
  active    boolean not null default false,
  title     text,
  url       text,                                   -- enlace al live de TikTok
  ends_at   timestamptz,                            -- se apaga solo
  created_at timestamptz not null default now()
);

create table if not exists push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  endpoint   text unique not null,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Reglas de negocio (triggers) ─────────────────────────
create or replace function touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists orders_touch on orders;
create trigger orders_touch before update on orders
  for each row execute function touch_updated_at();

-- Al crear un pedido: congela el precio de catálogo, separa el equipo y abre la línea de tiempo
create or replace function on_order_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare p products%rowtype;
begin
  select * into p from products where id = new.product_id for update;
  if p.status <> 'disponible' then
    raise exception 'El equipo ya no está disponible';
  end if;
  update products set status = 'separado' where id = p.id;
  insert into order_events (order_id, stage, label)
  values (new.id, 'reservado', 'Equipo separado');
  return new;
end $$;

drop trigger if exists orders_after_insert on orders;
create trigger orders_after_insert after insert on orders
  for each row execute function on_order_created();

-- Historial de cambios de precio por pedido (no toca el catálogo)
create or replace function log_price_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.agreed_price is distinct from old.agreed_price then
    insert into price_history (order_id, old_price, new_price, changed_by)
    values (new.id, old.agreed_price, new.agreed_price, auth.uid());
  end if;
  return new;
end $$;

drop trigger if exists orders_price_log on orders;
create trigger orders_price_log after update on orders
  for each row execute function log_price_change();

-- Entregar regalo: descuenta stock una sola vez
create or replace function deliver_gift(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g int;
begin
  if not is_admin() then raise exception 'No autorizado'; end if;
  select gift_id into g from products where id = (select product_id from orders where id = p_order);
  if g is null then raise exception 'Este equipo no tiene regalo'; end if;
  update gifts set stock = stock - 1 where id = g and stock > 0;
  if not found then
    update orders set gift_delivered = false where id = p_order;
    raise exception 'Sin stock del regalo';
  end if;
  update orders set gift_delivered = true where id = p_order;
end $$;

-- Un regalo solo se anuncia si hay stock
create or replace view products_public as
select p.*,
       g.name as gift_name,
       (g.stock > 0) as gift_available
from products p
left join gifts g on g.id = p.gift_id
where p.status <> 'oculto';

-- ───────────────────────── Seguimiento seguro ─────────────────────────
-- El enlace lleva solo un token aleatorio; el DNI se pide en un formulario.
-- La clave de recojo solo se devuelve con el pago completo.
create or replace function get_order_tracking(p_token text, p_dni text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare o orders%rowtype; paid numeric; res jsonb;
begin
  select * into o from orders where tracking_token = p_token;
  if not found or o.customer_dni is null or o.customer_dni <> p_dni then
    return null;                                     -- misma respuesta si falla token o DNI
  end if;
  select coalesce(sum(amount), 0) into paid from order_payments where order_id = o.id;
  select jsonb_build_object(
    'code', o.code,
    'customer_name', o.customer_name,
    'status', o.status,
    'product', (select jsonb_build_object('title', title, 'condition', condition, 'modality', modality,
                                          'images', images, 'specs', specs)
                from products where id = o.product_id),
    'agreed_price', o.agreed_price,
    'paid', paid,
    'payments', coalesce((select jsonb_agg(jsonb_build_object('amount', amount, 'paid_at', paid_at, 'reference', reference)
                                           order by paid_at) from order_payments where order_id = o.id), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('stage', stage, 'label', label, 'note', note,
                                                            'attachment', attachment, 'at', created_at)
                                         order by created_at) from order_events where order_id = o.id), '[]'),
    'shalom_order', o.shalom_order,
    'shalom_serial', o.shalom_serial,
    'pickup_key', case when paid >= o.agreed_price then o.pickup_key else null end,
    'warranty_until', o.warranty_until,
    'updated_at', o.updated_at
  ) into res;
  return res;
end $$;

grant execute on function get_order_tracking(text, text) to anon, authenticated;

-- ───────────────────────── Seguridad (RLS) ─────────────────────────
alter table profiles          enable row level security;
alter table categories        enable row level security;
alter table gifts             enable row level security;
alter table products          enable row level security;
alter table payment_methods   enable row level security;
alter table orders            enable row level security;
alter table order_payments    enable row level security;
alter table order_events      enable row level security;
alter table price_history     enable row level security;
alter table live_sessions     enable row level security;
alter table push_subscriptions enable row level security;

-- Públicos de solo lectura
drop policy if exists categories_read on categories;
create policy categories_read on categories for select using (active or is_admin());
drop policy if exists products_read on products;
create policy products_read on products for select using (status <> 'oculto' or is_admin());
drop policy if exists gifts_read on gifts;
create policy gifts_read on gifts for select using (true);
drop policy if exists live_read on live_sessions;
create policy live_read on live_sessions for select using (true);

-- Medios de pago: solo usuarios con sesión (no se exponen cuentas a cualquiera)
drop policy if exists pay_read on payment_methods;
create policy pay_read on payment_methods for select to authenticated using (active or is_admin());

-- Perfil propio
drop policy if exists profiles_self on profiles;
create policy profiles_self on profiles for select using (id = auth.uid() or is_admin());
drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));

-- Pedidos: el cliente ve los suyos; el admin ve todo
drop policy if exists orders_read on orders;
create policy orders_read on orders for select using (customer_id = auth.uid() or is_admin());
drop policy if exists order_events_read on order_events;
create policy order_events_read on order_events for select
  using (is_admin() or exists (select 1 from orders o where o.id = order_id and o.customer_id = auth.uid()));
drop policy if exists order_payments_read on order_payments;
create policy order_payments_read on order_payments for select
  using (is_admin() or exists (select 1 from orders o where o.id = order_id and o.customer_id = auth.uid()));

-- Solo el admin escribe
do $$
declare t text;
begin
  foreach t in array array['categories','gifts','products','payment_methods','orders',
                           'order_payments','order_events','price_history','live_sessions']
  loop
    execute format('drop policy if exists %I on %I', t || '_admin_write', t);
    execute format('create policy %I on %I for all using (is_admin()) with check (is_admin())',
                   t || '_admin_write', t);
  end loop;
end $$;

drop policy if exists price_history_read on price_history;
create policy price_history_read on price_history for select using (is_admin());

drop policy if exists push_own on push_subscriptions;
create policy push_own on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────────────────────── Storage (originales en alta resolución) ─────────────────────────
-- Crear manualmente en Storage dos buckets:
--   "productos"  (público)   → fotos originales de los equipos
--   "pedidos"    (privado)   → rótulos y tickets de Shalom; servir con URLs firmadas

-- ───────────────────────── Datos de ejemplo ─────────────────────────
insert into categories (slug, name, sort) values
  ('macbook-pro', 'MacBook Pro', 1),
  ('macbook-air', 'MacBook Air', 2),
  ('ipad', 'iPad', 3),
  ('macbook-neo', 'MacBook Neo', 4),
  ('accesorios', 'Accesorios', 5)
on conflict (slug) do nothing;

insert into gifts (name, stock) values ('Funda + case protector', 10);

insert into live_sessions (active, title) values (false, 'Live de MacBoom');

-- ───────────────────────── Primer administrador ─────────────────────────
-- 1) Inicia sesión una vez en la app con tu Google.
-- 2) Ejecuta, con tu correo:
--    update profiles set role = 'admin' where email = 'tu-correo@gmail.com';

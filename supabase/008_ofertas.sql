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

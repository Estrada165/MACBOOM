-- MacBoom · 003 · Identidad del sitio editable desde el panel
-- Ejecutar DESPUÉS de schema.sql y 002_admin.sql. Se puede correr más de una vez.
-- Guarda el logo, las imágenes de portada e ingreso, las redes y los datos de la tienda.
-- Todo es público de lectura (es lo que se ve en la web); solo el admin puede escribir.

create table if not exists site_settings (
  key        text primary key check (key ~ '^[a-z0-9_]{2,40}$'),
  value      text,
  updated_at timestamptz not null default now()
);

alter table site_settings enable row level security;

drop policy if exists site_settings_read on site_settings;
create policy site_settings_read on site_settings for select to anon, authenticated using (true);

drop policy if exists site_settings_admin_write on site_settings;
create policy site_settings_admin_write on site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on site_settings to anon, authenticated;
grant insert, update, delete on site_settings to authenticated;

create or replace function site_settings_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_site_settings_touch on site_settings;
create trigger trg_site_settings_touch before update on site_settings
  for each row execute function site_settings_touch();

-- Claves que usa la web (todas opcionales):
--   logo_url, logo_dark_url, hero_image_url, auth_image_url,
--   instagram_url, tiktok_url, facebook_url, youtube_url, address, hours

-- MacBoom · 004 · Permisos de las tablas para la API de Supabase
-- Ejecutar si la web muestra "permission denied for table ..." (código 42501).
-- Supabase ya no entrega permisos automáticos a las tablas nuevas del esquema public:
-- hay que concederlos. La seguridad real la siguen poniendo las políticas RLS de schema.sql;
-- esto solo deja pasar la consulta hasta ellas. Se puede correr más de una vez.

grant usage on schema public to anon, authenticated;

-- Visitante sin cuenta: solo lectura de lo público (las políticas RLS filtran las filas).
grant select on categories, gifts, products, live_sessions to anon;

-- Con sesión: la RLS decide qué ve y qué puede cambiar cada rol (cliente o administrador).
grant select, insert, update, delete on
  profiles, categories, gifts, products, payment_methods, orders, order_payments,
  order_events, price_history, live_sessions, push_subscriptions
to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- Las políticas llaman a is_admin(): debe poder ejecutarse.
grant execute on function is_admin() to anon, authenticated;

-- Tablas de 003_sitio.sql (si ya la ejecutaste)
do $$
begin
  if to_regclass('public.site_settings') is not null then
    grant select on site_settings to anon, authenticated;
    grant insert, update, delete on site_settings to authenticated;
  end if;
end $$;

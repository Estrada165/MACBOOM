-- MacBoom · verificación de la base de datos
-- Pégalo completo en Supabase > SQL Editor y ejecútalo. No modifica nada:
-- devuelve una tabla con cada comprobación y su resultado (ok = true).
-- Las pruebas de seguridad simulan a un visitante anónimo y deben quedar BLOQUEADAS.

create or replace function pg_temp.mb_verify()
returns table (comprobacion text, ok boolean, detalle text)
language plpgsql as $$
declare n int; t text; r jsonb;
begin
  -- Estructura
  foreach t in array array['profiles','categories','gifts','products','payment_methods','orders',
                           'order_payments','order_events','price_history','live_sessions','push_subscriptions']
  loop
    comprobacion := 'Tabla ' || t;
    ok := to_regclass('public.' || t) is not null; detalle := null; return next;
    if ok then
      comprobacion := 'RLS activo en ' || t;
      select relrowsecurity into ok from pg_class where oid = ('public.' || t)::regclass;
      detalle := null; return next;
    end if;
  end loop;

  foreach t in array array['is_admin','get_order_tracking','get_my_order_tracking','my_orders',
                           'claim_my_orders','deliver_gift','set_agreed_price','build_tracking']
  loop
    comprobacion := 'Función ' || t;
    ok := exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
                  where s.nspname = 'public' and p.proname = t);
    detalle := case when ok then null else 'Falta: ejecuta 002_admin.sql' end; return next;
  end loop;

  comprobacion := 'Buckets de Storage (productos, pedidos)';
  select count(*) into n from storage.buckets where id in ('productos','pedidos');
  ok := n = 2; detalle := n || ' de 2'; return next;

  comprobacion := 'Datos iniciales (categorías, regalo, live)';
  ok := (select count(*) from categories) >= 5 and (select count(*) from gifts) >= 1
        and (select count(*) from live_sessions) >= 1;
  detalle := null; return next;

  comprobacion := 'Existe al menos un administrador';
  select count(*) into n from profiles where role = 'admin';
  ok := n >= 1; detalle := case when ok then n || ' admin' else 'Falta: update profiles set role=''admin'' where email=''tu@correo''' end;
  return next;

  -- Seguridad: simula a un visitante anónimo
  set local role anon;

  comprobacion := 'Anónimo NO puede leer pedidos';
  begin select count(*) into n from orders; ok := (n = 0); detalle := n || ' filas visibles';
  exception when others then ok := true; detalle := 'bloqueado'; end;
  return next;

  comprobacion := 'Anónimo NO puede leer pagos ni etapas';
  begin select (select count(*) from order_payments) + (select count(*) from order_events) into n;
        ok := (n = 0); detalle := n || ' filas visibles';
  exception when others then ok := true; detalle := 'bloqueado'; end;
  return next;

  comprobacion := 'Anónimo NO puede leer cuentas bancarias (payment_methods)';
  begin select count(*) into n from payment_methods; ok := (n = 0); detalle := n || ' filas visibles';
  exception when others then ok := true; detalle := 'bloqueado'; end;
  return next;

  comprobacion := 'Anónimo NO puede leer perfiles';
  begin select count(*) into n from profiles; ok := (n = 0); detalle := n || ' filas visibles';
  exception when others then ok := true; detalle := 'bloqueado'; end;
  return next;

  comprobacion := 'Anónimo NO puede crear pedidos';
  begin
    insert into orders (customer_name, product_id, list_price, agreed_price)
    values ('x', gen_random_uuid(), 1, 1);
    ok := false; detalle := '¡PELIGRO: se pudo insertar!';
  exception when others then ok := true; detalle := 'bloqueado'; end;
  return next;

  comprobacion := 'Anónimo SÍ puede ver catálogo y categorías';
  begin select count(*) into n from categories; ok := n >= 5; detalle := n || ' categorías';
  exception when others then ok := false; detalle := sqlerrm; end;
  return next;

  comprobacion := 'Seguimiento con token y DNI falsos devuelve vacío (sin error)';
  begin r := get_order_tracking('token-falso', '00000000'); ok := r is null; detalle := null;
  exception when others then ok := false; detalle := sqlerrm; end;
  return next;

  comprobacion := 'Anónimo NO puede ejecutar funciones de admin';
  begin perform set_agreed_price(gen_random_uuid(), 1, 'x'); ok := false; detalle := '¡PELIGRO!';
  exception when others then ok := true; detalle := 'bloqueado'; end;
  return next;

  reset role;
end $$;

select * from pg_temp.mb_verify();

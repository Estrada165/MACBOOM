-- 011 · Cancelar libera el equipo aunque esté "vendido" + subir tu cuenta a admin + limpiar el pedido de prueba
-- Pega todo en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez sin problema.

-- 1) Al cancelar un pedido, el equipo vuelve a "disponible" (antes solo si estaba "separado";
--    ahora también si lo marcaste "vendido" al crear el pedido).
create or replace function on_order_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare lbl text;
begin
  if new.status is distinct from old.status then
    lbl := case new.status
      when 'reservado'    then 'Equipo separado'
      when 'en_proceso'   then 'En proceso'
      when 'en_tienda'    then 'Equipo en tienda'
      when 'enviado'      then 'Enviado'
      when 'listo_recojo' then 'Listo para recoger'
      when 'entregado'    then 'Entregado'
      when 'cancelado'    then 'Pedido cancelado'
    end;
    insert into order_events (order_id, stage, label, created_by)
    values (new.id, new.status::text, lbl, auth.uid());

    if new.status = 'cancelado' then
      update products set status = 'disponible' where id = new.product_id and status in ('separado', 'vendido');
    elsif new.status = 'entregado' then
      update products set status = 'vendido' where id = new.product_id;
    elsif old.status = 'cancelado' then
      update products set status = 'separado' where id = new.product_id and status = 'disponible';
      if not found then
        raise exception 'El equipo ya no está disponible: no se puede reactivar este pedido';
      end if;
    end if;
  end if;
  return new;
end $$;

-- 2) Tu cuenta como administrador (entra primero una vez al sitio con ese correo para que exista el perfil)
update profiles set role = 'admin' where email = 'carlosestradamanchay@gmail.com';

-- 3) Limpiar el pedido de prueba MB-PRUEBA y devolver su equipo al catálogo
do $$
declare pid uuid;
begin
  select product_id into pid from orders where code = 'MB-PRUEBA';
  if pid is not null then
    delete from orders where code = 'MB-PRUEBA';
    update products set status = 'disponible' where id = pid and status in ('separado', 'vendido');
  end if;
end $$;

-- (Opcional) Quitar también el pedido de ejemplo entregado. Déjalo si quieres enseñarlo a la tienda:
-- delete from orders where code = 'MB-EJEMPLO';

notify pgrst, 'reload schema';

-- Comprobación: debe salir role = admin
select email, role from profiles where email = 'carlosestradamanchay@gmail.com';

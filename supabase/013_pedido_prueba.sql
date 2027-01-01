-- 013 · Pedido de PRUEBA para el panel de administración (Pedidos).
-- Crea el pedido MB-PRUEBA con el primer equipo disponible (no toca MB-EJEMPLO), con un adelanto registrado,
-- para que pruebes etapas, pagos, documentos y el seguimiento del cliente.
-- Enlace de seguimiento: /seguimiento?t=prueba-macboom  ·  DNI: 87654321
-- Se puede ejecutar todas las veces que quieras: cada vez borra el MB-PRUEBA anterior y lo crea de nuevo.
-- Para quitarlo del todo: cancela el pedido desde el panel (el equipo vuelve a "disponible") o ejecuta solo el primer bloque.

-- 1) Limpia la versión anterior y libera su equipo
do $$
declare oid uuid; pid uuid;
begin
  select id, product_id into oid, pid from orders where code = 'MB-PRUEBA';
  if oid is not null then
    delete from order_events   where order_id = oid;
    delete from order_payments where order_id = oid;
    delete from orders         where id = oid;
    update products set status = 'disponible' where id = pid and status in ('separado', 'vendido');
  end if;
end $$;

-- 2) Crea el pedido de prueba
do $$
declare pid uuid; oid uuid; pr numeric;
begin
  select id, price into pid, pr from products
   where status = 'disponible' and code is distinct from 'MB-EJ-VENDIDO'
   order by created_at desc limit 1;
  if pid is null then
    raise notice 'No hay equipos disponibles: publica o libera un equipo y vuelve a ejecutar.';
    return;
  end if;

  insert into orders (code, customer_name, customer_dni, customer_phone, product_id, agreed_price, status, notes, tracking_token)
  values ('MB-PRUEBA', 'Cliente de Prueba', '87654321', '51999999999', pid, pr, 'reservado',
          'Pedido de prueba. Bórralo o cancélalo cuando termines.', 'prueba-macboom')
  returning id into oid;

  update products set status = 'separado' where id = pid;

  insert into order_payments (order_id, amount, reference, paid_at)
  values (oid, round(pr * 0.30, 2), 'PRUEBA-001', now());
end $$;

-- 3) Resultado
select code as pedido, customer_name as cliente, agreed_price as precio, status as estado, tracking_token as enlace
from orders where code = 'MB-PRUEBA';

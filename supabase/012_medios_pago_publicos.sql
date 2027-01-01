-- 012 · Medios de pago con datos visibles para el cliente (titular, número, CCI y QR).
-- Úsalo si quieres que al tocar Yape / Plin / Transferencia en "Mi pedido" se vea el QR y el número de cuenta.
-- OJO: estos datos pasan a ser públicos (son los mismos que le darías al cliente por WhatsApp).
-- Si prefieres no exponerlos, no ejecutes este archivo: la web sigue funcionando solo con logos y nombres.

create or replace view payment_methods_public as
  select id, kind, label, logo_url, sort, holder, account_number, cci, qr_url
  from payment_methods where active;

grant select on payment_methods_public to anon, authenticated;

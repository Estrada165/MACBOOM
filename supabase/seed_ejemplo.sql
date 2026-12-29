-- MacBoom · equipos de ejemplo (OPCIONAL)
-- Sirve para que el catálogo no se vea vacío mientras cargas los equipos reales desde el panel.
-- Sin fotos: se suben desde Panel > Equipos. Para quitarlos después:
--   delete from products where code in ('JJ08-15622-66266', 'JJ06-15620-10211', 'JJ06-15619-99036', 'JJ03-15628-36309', 'JJ03-15101-20418', 'J15-15347-71002', 'J15-15346-71656');
-- Ejecutar después de schema.sql y 002_admin.sql.

insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status)
values ('JJ08-15622-66266', 'macbook-pro-m1-pro-16gb-1tb-16', (select id from categories where slug = 'macbook-pro'), 'MacBook Pro M1 Pro | 16GB | 1TB | 16 pulgadas', 'MacBook Pro de 16" con chip Apple M1 Pro, 16 GB de memoria unificada y 1 TB de SSD. Pensada para edición de video, diseño y programación. Pantalla Liquid Retina XDR de 120 Hz.', 'preventa', 'excelente', 4099, true, true, '{"Pantalla":"16.2\" Liquid Retina XDR","Resolución":"3456 x 2234","Procesador":"Apple M1 Pro, 10 núcleos","Memoria":"16 GB","Almacenamiento":"1 TB SSD","Puertos":"3 Thunderbolt 4, HDMI, lector SDXC, MagSafe 3, jack 3.5 mm","Conectividad":"Wi-Fi 6, Bluetooth 5.0","Año":"2021"}'::jsonb, 99, 54, '2027-01-15', 30, (select min(id) from gifts), 'disponible')
on conflict (code) do nothing;

insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status)
values ('JJ06-15620-10211', 'macbook-pro-m1-pro-32gb-1tb-16', (select id from categories where slug = 'macbook-pro'), 'MacBook Pro M1 Pro | 32GB | 1TB | 16.2 pulgadas', 'Configuración de 32 GB para trabajo profesional exigente: edición 4K, máquinas virtuales y desarrollo.', 'preventa', 'excelente', 4599, true, true, '{"Pantalla":"16.2\" Liquid Retina XDR","Procesador":"Apple M1 Pro","Memoria":"32 GB","Almacenamiento":"1 TB SSD","Año":"2021"}'::jsonb, 97, 88, '2027-01-08', 30, (select min(id) from gifts), 'disponible')
on conflict (code) do nothing;

insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status)
values ('JJ06-15619-99036', 'macbook-pro-m1-pro-32gb-512gb-16', (select id from categories where slug = 'macbook-pro'), 'MacBook Pro M1 Pro | 32GB | 512GB SSD | 16.2 pulgadas', 'Disponible en tienda. 32 GB de memoria y 512 GB de SSD.', 'inmediata', 'excelente', 3949, true, true, '{"Pantalla":"16.2\" Liquid Retina XDR","Procesador":"Apple M1 Pro","Memoria":"32 GB","Almacenamiento":"512 GB SSD"}'::jsonb, 96, 110, null, 30, (select min(id) from gifts), 'disponible')
on conflict (code) do nothing;

insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status)
values ('JJ03-15628-36309', 'macbook-air-m1-rose-256gb-8gb', (select id from categories where slug = 'macbook-air'), 'MacBook Air M1 Rose | 256GB | 8GB RAM', 'Diseño ultradelgado y ligero con chip Apple M1. Ideal para estudiar, trabajar y programar con fluidez.', 'preventa', 'muy_bueno', 1999, true, true, '{"Pantalla":"13.3\" Retina","Procesador":"Apple M1, 8 núcleos","Memoria":"8 GB","Almacenamiento":"256 GB SSD","Año":"2020"}'::jsonb, 91, 210, '2027-01-08', 30, (select min(id) from gifts), 'disponible')
on conflict (code) do nothing;

insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status)
values ('JJ03-15101-20418', 'macbook-air-m1-512gb-16gb-13', (select id from categories where slug = 'macbook-air'), 'MacBook Air M1 | 512GB | 16GB RAM | 13 pulgadas', 'La configuración más cómoda del Air M1: 16 GB de memoria y 512 GB de almacenamiento.', 'inmediata', 'muy_bueno', 2249, true, true, '{"Pantalla":"13.3\" Retina","Procesador":"Apple M1","Memoria":"16 GB","Almacenamiento":"512 GB SSD","Año":"2020"}'::jsonb, 93, 160, null, 30, (select min(id) from gifts), 'disponible')
on conflict (code) do nothing;

insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status)
values ('J15-15347-71002', 'ipad-air-m2-128gb', (select id from categories where slug = 'ipad'), 'iPad Air M2 | 128GB', 'iPad Air con chip M2, listo para entrega inmediata.', 'inmediata', 'excelente', 1950, true, true, '{"Procesador":"Apple M2","Almacenamiento":"128 GB","Conectividad":"Wi-Fi"}'::jsonb, null, null, null, 30, null, 'disponible')
on conflict (code) do nothing;

insert into products (code, slug, category_id, title, description, modality, condition, price, price_includes_igv, issues_receipt, specs, battery_health, battery_cycles, eta_date, reserve_pct, gift_id, status)
values ('J15-15346-71656', 'ipad-9na-256gb-wifi-celular', (select id from categories where slug = 'ipad'), 'iPad 9.ª gen | 256GB | Wi-Fi + Celular | 10.2 pulgadas', 'iPad de 10.2" con chip A13 Bionic, 256 GB y conectividad celular 4G LTE.', 'inmediata', 'bueno', 1200, false, false, '{"Pantalla":"Retina IPS 10.2\", 500 nits","Procesador":"Apple A13 Bionic, 6 núcleos","Memoria":"3 GB","Almacenamiento":"256 GB","Conectividad":"Wi-Fi + Celular (4G LTE)","Año":"2021"}'::jsonb, null, null, null, 30, null, 'disponible')
on conflict (code) do nothing;



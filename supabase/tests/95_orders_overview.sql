-- Tarefa 12: lista de pedidos para o caixa, com produto, quantidade e vendedor.
begin;
select plan(9);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'caixa@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Maria Souza', '2', 'seller', 7),
  ('00000000-0000-0000-0000-0000000000a4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Caixa', '3', 'cashier', 8),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda de sisal', 'm', 0.5, 500);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'cliente joao', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "2"}]')::jsonb);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'dia anterior', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "1.5"}, {"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "0.5"}]')::jsonb);

reset role;
update public.orders set order_date = order_date - 1 where note = 'dia anterior';
set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select is((select count(*)::int from public.orders_overview(null)), 1, 'lista do dia traz so os pedidos de hoje');
select is((select product_name from public.orders_overview(null)), 'Corda de sisal', 'traz o nome do produto');
select is((select qty from public.orders_overview(null)), 2.000, 'traz a quantidade do pedido');
select is((select seller_code || ' - ' || seller_name from public.orders_overview(null)), '7 - Maria Souza', 'traz o codigo e o nome do vendedor');
select is((select note from public.orders_overview(null)), 'cliente joao', 'traz a observacao');
select is((select qty from public.orders_overview((now() at time zone 'America/Sao_Paulo')::date - 1) where note = 'dia anterior'), 2.000, 'quantidade soma as linhas do pedido');
select throws_ok($$select * from public.orders_overview(null, true)$$, 'P0001', 'sem_permissao', 'caixa nao ve a lista de pendentes');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.orders_overview(null, true)), 1, 'gestor ve o pendente de dia anterior');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.orders_overview(null)), 0, 'outra loja nao ve nada');

select * from finish();
rollback;

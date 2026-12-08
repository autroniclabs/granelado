-- Tarefa 10: pedido com baixa imediata de saldo (R7, R8, R11, R13).
begin;
select plan(30);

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
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vendedor', '2', 'seller', 2),
  ('00000000-0000-0000-0000-0000000000a4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Caixa', '3', 'cashier', 3),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty, active) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 0.5, 500, true),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cabo', 'Cabo', 'm', 0.5, 500, true),
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'velho', 'Velho', 'm', 0.5, 500, false),
  ('44444444-4444-4444-4444-444444444444', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'fio', 'Fio', 'm', 0.5, 500, true);
-- grupos de outros produtos/lojas, criados direto para o teste (com o movimento de entrada correspondente)
insert into public.groups (id, store_id, product_id, code, initial_qty, balance) values
  ('90000000-0000-0000-0000-000000000090', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 90, 5, 5),
  ('90000000-0000-0000-0000-000000000091', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 91, 5, 5),
  ('90000000-0000-0000-0000-000000000050', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '44444444-4444-4444-4444-444444444444', 50, 8, 8);
insert into public.movements (store_id, group_id, type, qty, reason)
  select store_id, id, 'inclusion', balance, 'preparo do teste' from public.groups;

-- gestor inclui dois grupos de corda: codigo 1 (6 m) e codigo 2 (10 m)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 6, 1, 'inclusao');
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');

-- Vendedor lanca pedidos
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is((select number from public.place_order('11111111-1111-1111-1111-111111111111', 'cliente x', jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '2.000')))), 1, 'primeiro pedido do dia e o numero 1');
select is((select balance from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 4.000, 'o saldo do grupo baixou no lancamento');
select is((select number from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '1')))), 2, 'segundo pedido do dia e o numero 2');

-- Recusas
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '3.5')))$$, 'P0001', 'saldo_insuficiente', 'pedido maior que o saldo do grupo e recusado');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '0')))$$, 'P0001', 'quantidade_invalida', 'quantidade zero e recusada');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '-1')))$$, 'P0001', 'quantidade_invalida', 'quantidade negativa e recusada');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '0.3')))$$, 'P0001', 'fracao_invalida', 'quantidade fora da fracao minima e recusada');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, '[]'::jsonb)$$, 'P0001', 'pedido_vazio', 'pedido sem linhas e recusado');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, '[{"x": 1}]'::jsonb)$$, 'P0001', 'linhas_invalidas', 'linha sem grupo ou quantidade e recusada');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, '"abc"'::jsonb)$$, 'P0001', 'linhas_invalidas', 'linhas que nao formam uma lista sao recusadas');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, '[{"group_id": "90000000-0000-0000-0000-000000000090", "qty": "1"}]'::jsonb)$$, 'P0001', 'etiqueta_invalida', 'grupo de outro produto e recusado');
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, '[{"group_id": "90000000-0000-0000-0000-000000000050", "qty": "1"}]'::jsonb)$$, 'P0001', 'etiqueta_invalida', 'grupo de outra loja e recusado');

-- Complemento: duas linhas, de dois grupos (R7). O grupo 1 tem 3 e o grupo 2 tem 10
select is((select number from public.place_order('11111111-1111-1111-1111-111111111111', 'complemento', jsonb_build_array(
  jsonb_build_object('group_id', (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '3'),
  jsonb_build_object('group_id', (select id from public.groups where code = 2 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '2')))), 3, 'complemento com duas linhas gera o pedido 3');
select is((select status::text from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'exhausted', 'grupo levado por inteiro fica esgotado');
select is((select balance from public.groups where code = 2 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 8.000, 'o segundo grupo foi debitado so do complemento');

-- Grupo aberto (R7): o grupo 2 e o unico aberto (8 de 10)
select is((select code from public.open_group('11111111-1111-1111-1111-111111111111')), 2, 'grupo aberto e o que ja teve retirada');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 5, 1, 'novo grupo');  -- codigo 3
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
-- (a) tira do grupo 3 ignorando o aviso, havendo o grupo 2 aberto e nao usado: vai para o log
select lives_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 3 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '1')), true)$$, 'pedido ignorando o aviso do grupo aberto');
-- (b) tira do proprio grupo aberto: nao ha aviso ignorado
select lives_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 2 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '1')), true)$$, 'pedido do proprio grupo aberto');
-- (c) sem marcar o aviso como ignorado: nada no log
select lives_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, jsonb_build_array(jsonb_build_object('group_id', (select id from public.groups where code = 3 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'qty', '1')), false)$$, 'pedido sem aviso ignorado');

-- Quem nao pode, e acesso direto
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select throws_ok($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, '[{"group_id": "90000000-0000-0000-0000-000000000090", "qty": "1"}]'::jsonb)$$, 'P0001', 'sem_permissao', 'caixa nao lanca pedido');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$insert into public.orders (store_id, order_date, number, product_id, seller_id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', current_date, 99, '11111111-1111-1111-1111-111111111111', null)$$, '42501', null, 'insert direto em orders e negado');
select throws_ok($$select * from public.orders$$, '42501', null, 'orders nao e lido direto pelo navegador');

-- Data e numero seguem o fuso da loja (zonas 25 h distantes: as datas locais sempre diferem)
reset role;
update public.stores set timezone = 'Pacific/Kiritimati' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select * from public.place_order('22222222-2222-2222-2222-222222222222', 'tz-k', '[{"group_id": "90000000-0000-0000-0000-000000000090", "qty": "0.5"}]'::jsonb);
reset role;
update public.stores set timezone = 'Pacific/Pago_Pago' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select * from public.place_order('22222222-2222-2222-2222-222222222222', 'tz-p', '[{"group_id": "90000000-0000-0000-0000-000000000090", "qty": "0.5"}]'::jsonb);
select throws_ok($$select * from public.place_order('33333333-3333-3333-3333-333333333333', null, '[{"group_id": "90000000-0000-0000-0000-000000000091", "qty": "1"}]'::jsonb)$$, 'P0001', 'produto_inativo', 'produto inativo nao vende');

reset role;
select is((select order_date from public.orders where note = 'tz-k'), timezone('Pacific/Kiritimati', now())::date, 'data do pedido e a data local da loja (Kiritimati)');
select is((select order_date from public.orders where note = 'tz-p'), timezone('Pacific/Pago_Pago', now())::date, 'data do pedido e a data local da loja (Pago Pago)');
select isnt((select order_date from public.orders where note = 'tz-k'), (select order_date from public.orders where note = 'tz-p'), 'fusos diferentes dao dias diferentes (nao e a data UTC)');

-- Movimentos e conferencia geral
select is((select m.qty from public.movements m join public.orders o on o.id = m.order_id where o.note = 'cliente x'), -2.000, 'o pedido gerou movimento de venda negativo com o numero do pedido');
select is((select count(*)::int from public.movements m join public.orders o on o.id = m.order_id where o.note = 'complemento'), 2, 'complemento gerou dois movimentos com o mesmo pedido');
select is((select count(*)::int from public.audit_log where action = 'aviso_grupo_aberto_ignorado'), 1, 'so o aviso realmente ignorado foi para o log');
select is((select count(*)::int from public.groups g where g.balance <> coalesce((select sum(qty) from public.movements m where m.group_id = g.id), 0)), 0, 'o saldo de cada grupo continua sendo a soma dos seus movimentos');

select * from finish();
rollback;

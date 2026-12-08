-- Tarefa 11: caixa, cancelamento e estorno (R8, R13).
begin;
select plan(32);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'supervisor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'caixa@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Supervisor', '2', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vendedor', '3', 'seller', 3),
  ('00000000-0000-0000-0000-0000000000a4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Caixa', '4', 'cashier', 4),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty, reversible) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda (reversivel)', 'm', 0.5, 10, true),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cabo', 'Cabo (irreversivel)', 'm', 0.5, 500, false);

-- auxiliar do teste: acha o id do pedido pela observacao (o navegador nao le orders direto)
create function pg_temp.oid(n text) returns uuid language sql security definer as $$ select id from public.orders where note = n $$;

-- Gestor inclui: corda g1 (6 m, codigo 1) e cabo (5 m, codigo 2)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 6, 1, 'inclusao');
select * from public.include_group('22222222-2222-2222-2222-222222222222', 5, 1, 'inclusao');

-- Vendedor lanca os pedidos
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'o1', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "1"}]')::jsonb);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'o2', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "1"}]')::jsonb);
select * from public.place_order('22222222-2222-2222-2222-222222222222', 'o3', ('[{"group_id": "' || (select id from public.groups where code = 2) || '", "qty": "1"}]')::jsonb);

-- Gestor inclui o grupo 3 (2 m); vendedor leva ele inteiro (o4)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 2, 1, 'inclusao');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'o4', ('[{"group_id": "' || (select id from public.groups where code = 3) || '", "qty": "2"}]')::jsonb);

-- Caixa libera; nao cancela
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select lives_ok($$select public.release_order(pg_temp.oid('o1'))$$, 'caixa libera o pedido');
reset role;
select is((select status::text from public.orders where note = 'o1'), 'released', 'pedido ficou liberado');
set local role authenticated;
select throws_ok($$select public.release_order(pg_temp.oid('o1'))$$, 'P0001', 'pedido_nao_pendente', 'pedido ja liberado nao e liberado de novo');
select throws_ok($$select public.cancel_order(pg_temp.oid('o2'), 'x')$$, 'P0001', 'sem_permissao', 'caixa nao cancela');

-- Supervisor cancela: saldo nao muda
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.cancel_order(pg_temp.oid('o2'), ' ')$$, 'P0001', 'motivo_obrigatorio', 'cancelar exige motivo');
select lives_ok($$select public.cancel_order(pg_temp.oid('o2'), 'cliente desistiu')$$, 'supervisor cancela pedido pendente');
reset role;
select is((select status::text from public.orders where note = 'o2'), 'cancelled', 'pedido ficou cancelado');
select is((select cancel_reason from public.orders where note = 'o2'), 'cliente desistiu', 'motivo do cancelamento guardado');
select is((select balance from public.groups where code = 1), 4.000, 'cancelar nao muda o saldo');
set local role authenticated;
select throws_ok($$select public.cancel_order(pg_temp.oid('o2'), 'de novo')$$, 'P0001', 'pedido_nao_pendente', 'pedido cancelado nao e cancelado de novo');
select throws_ok($$select public.cancel_order(pg_temp.oid('o1'), 'x')$$, 'P0001', 'pedido_nao_pendente', 'pedido liberado nao se cancela (usa-se o estorno)');

-- Estorno
select throws_ok($$select public.refund_order(pg_temp.oid('o3'), 'erro')$$, 'P0001', 'produto_irreversivel', 'estorno em produto irreversivel e recusado');
select lives_ok($$select public.refund_order(pg_temp.oid('o4'), 'cliente devolveu inteiro')$$, 'estorno em produto reversivel');
reset role;
select is((select status::text from public.groups where code = 3), 'active', 'estorno reativa o grupo esgotado');
select is((select balance from public.groups where code = 3), 2.000, 'estorno devolve o saldo ao grupo original');
select is((select status::text from public.orders where note = 'o4'), 'cancelled', 'pedido estornado fica cancelado');
set local role authenticated;
select throws_ok($$select public.refund_order(pg_temp.oid('o4'), 'de novo')$$, 'P0001', 'pedido_nao_pendente', 'nao se estorna duas vezes');

-- Grupo excluido: gestor inclui o grupo 4; vendedor leva 0,5; supervisor exclui o grupo; estorno falha
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 1, 1, 'inclusao');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'o5', ('[{"group_id": "' || (select id from public.groups where code = 4) || '", "qty": "0.5"}]')::jsonb);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select public.exclude_group((select id from public.groups where code = 4), 'extravio');
select throws_ok($$select public.refund_order(pg_temp.oid('o5'), 'erro')$$, 'P0001', 'grupo_excluido', 'estorno com grupo excluido e recusado');

-- Maximo: o6 leva 2 do grupo 1; gestor inclui o grupo 5 (6 m) e a corda chega ao maximo (10); o estorno estouraria
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'o6', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "2"}]')::jsonb);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 6, 1, 'inclusao');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.refund_order(pg_temp.oid('o6'), 'erro')$$, 'P0001', 'acima_do_maximo', 'estorno que estouraria o maximo e recusado');

-- Quem nao pode / outra loja
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.cancel_order(pg_temp.oid('o6'), 'x')$$, 'P0001', 'sem_permissao', 'vendedor nao cancela');
select throws_ok($$select public.refund_order(pg_temp.oid('o6'), 'x')$$, 'P0001', 'sem_permissao', 'vendedor nao estorna');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select public.release_order(pg_temp.oid('o6'))$$, 'P0001', 'pedido_nao_encontrado', 'gestor de outra loja nao mexe no pedido');

-- Listas
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select is((select count(*)::int from public.orders_of_day(null)), 6, 'lista do dia traz os 6 pedidos da loja');
select is((select count(*)::int from public.orders_of_day(current_date - 10)), 0, 'outra data nao traz nada');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.orders_of_day(null)), 0, 'outra loja nao ve os pedidos');

reset role;
update public.orders set order_date = order_date - 1 where note = 'o6';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select count(*)::int from public.pending_orders()), 1, 'pendentes: so o pedido nao liberado de dia anterior');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select throws_ok($$select * from public.pending_orders()$$, 'P0001', 'sem_permissao', 'caixa nao ve a lista de pendentes');

-- Conferencias
reset role;
select is((select m.qty from public.movements m join public.orders o on o.id = m.order_id where o.note = 'o4' and m.type = 'refund'), 2.000, 'estorno gerou movimento positivo');
select is((select count(*)::int from public.groups g where g.balance <> coalesce((select sum(qty) from public.movements m where m.group_id = g.id), 0)), 0, 'o saldo de cada grupo continua sendo a soma dos seus movimentos');
select is((select count(*)::int from public.audit_log where action = 'pedido_liberado'), 1, 'liberacao no log');
select is((select count(*)::int from public.audit_log where action = 'pedido_cancelado'), 1, 'cancelamento no log');
select is((select count(*)::int from public.audit_log where action = 'pedido_estornado'), 1, 'estorno no log');

select * from finish();
rollback;

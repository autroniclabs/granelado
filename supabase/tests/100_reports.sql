-- Tarefa 13: relatorio de movimentacoes (R17, R20).
begin;
select plan(23);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'supervisor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedora@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Supervisor', '2', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Maria Souza', '3', 'seller', 7),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 0.5, 500),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cabo', 'Cabo', 'm', 0.5, 500);

-- a data de hoje no fuso da loja (as datas do relatorio sao do fuso da loja, nao UTC)
create function pg_temp.hoje() returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');  -- grupo 1 (corda)
select * from public.include_group('22222222-2222-2222-2222-222222222222', 10, 1, 'inclusao');  -- grupo 2 (cabo)
select * from public.include_group('11111111-1111-1111-1111-111111111111', 5, 1, 'inclusao');   -- grupo 3 (corda)

-- vendedora: pedido A (2 m do grupo 1) e pedido B (3 do grupo 1 + 2 do grupo 3: dois grupos)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'A', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "2"}]')::jsonb);
select * from public.place_order('11111111-1111-1111-1111-111111111111', 'B', ('[{"group_id": "' || (select id from public.groups where code = 1) || '", "qty": "3"}, {"group_id": "' || (select id from public.groups where code = 3) || '", "qty": "2"}]')::jsonb);
-- supervisor: pedido C (1 m do cabo) e baixa de 0,5 no grupo 2
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select * from public.place_order('22222222-2222-2222-2222-222222222222', 'C', ('[{"group_id": "' || (select id from public.groups where code = 2) || '", "qty": "1"}]')::jsonb);
select public.write_off((select id from public.groups where code = 2), 0.5, 'quebra');

-- Relatorio (supervisor)
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje())), 8, 'o relatorio traz as 8 movimentacoes do dia');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje()) where order_number = 2), 2, 'pedido que consumiu dois grupos gera duas linhas com o mesmo numero');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje()) where order_number is not null and reason is null), 4, 'venda tem pedido e motivo em branco');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje()) where order_number is null and qty > 0), 3, 'inclusao tem pedido em branco e quantidade positiva');
select is((select min(qty) from public.movement_report(pg_temp.hoje(), pg_temp.hoje())), -3.000, 'saidas vem com sinal negativo');
select is((select distinct user_label from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_user => 7)), '0007 - Maria Souza', 'usuario aparece como codigo - nome');

-- Filtros, sozinhos e combinados
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_user => 7)), 3, 'filtro por usuario');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_product => '11111111-1111-1111-1111-111111111111')), 5, 'filtro por produto');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_group => 1)), 3, 'filtro por grupo');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_type => 'inclusion')), 3, 'filtro por tipo');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_user => 7, p_type => 'sale')), 3, 'usuario e tipo combinados');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_user => 7, p_type => 'inclusion')), 0, 'combinacao sem resultado');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_product => '22222222-2222-2222-2222-222222222222', p_type => 'write_off')), 1, 'produto e tipo combinados');
select is((select count(*)::int from public.movement_report(pg_temp.hoje() - 5, pg_temp.hoje() - 3)), 0, 'periodo sem movimentacoes');

-- Periodo obrigatorio
select throws_ok($$select * from public.movement_report(null, current_date)$$, 'P0001', 'periodo_obrigatorio', 'data inicial e obrigatoria');
select throws_ok($$select * from public.movement_report(current_date, null)$$, 'P0001', 'periodo_obrigatorio', 'data final e obrigatoria');
select throws_ok($$select * from public.movement_report(current_date, current_date - 1)$$, 'P0001', 'periodo_invalido', 'periodo invertido e recusado');

-- Permissao e outra loja
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select * from public.movement_report(current_date, current_date)$$, 'P0001', 'sem_permissao', 'vendedor nao gera o relatorio');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje())), 0, 'outra loja nao ve as movimentacoes');

-- Grupo excluido e usuario inativo continuam aparecendo
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select public.exclude_group((select id from public.groups where code = 3), 'extravio');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_group => 3)), 3, 'grupo excluido continua no relatorio (inclusao, venda e exclusao)');
reset role;
update public.profiles set active = false where user_code = 7 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_user => 7)), 3, 'usuario inativo continua no historico');

-- Datas seguem o fuso da loja: uma movimentacao as 23:30 de ontem (horario da loja) so entra no relatorio de ontem
reset role;
update public.movements set created_at = ((pg_temp.hoje() - 1) + time '23:30') at time zone 'America/Sao_Paulo' where type = 'write_off';
set local role authenticated;
select is((select count(*)::int from public.movement_report(pg_temp.hoje() - 1, pg_temp.hoje() - 1)), 1, 'movimento de 23:30 entra no dia local da loja');
select is((select count(*)::int from public.movement_report(pg_temp.hoje(), pg_temp.hoje(), p_type => 'write_off')), 0, 'e nao entra no dia seguinte');

select * from finish();
rollback;

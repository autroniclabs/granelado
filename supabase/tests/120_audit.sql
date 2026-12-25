-- Tarefa 15: auditoria por leitura de etiquetas (R21) e verificacao de consistencia.
begin;
select plan(30);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'supervisor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Supervisor', '2', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vendedor', '3', 'seller', 3),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 1, 500),
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'fita', 'Fita', 'm', 1, 500),
  ('33333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cabo', 'Cabo', 'm', 1, 500);

-- grupo 50 da loja B
insert into public.groups (store_id, product_id, code, initial_qty, balance) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 50, 8, 8);
insert into public.movements (store_id, group_id, type, qty, reason)
  select store_id, id, 'inclusion', 8, 'preparo do teste' from public.groups where code = 50;

create function pg_temp.saldo(c int) returns numeric language sql security definer as $$ select balance from public.groups where code = c $$;
create function pg_temp.gid(c int) returns uuid language sql security definer as $$ select id from public.groups where code = c $$;
create function pg_temp.n_mov() returns bigint language sql security definer as $$ select count(*) from public.movements $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');  -- 1
select * from public.include_group('11111111-1111-1111-1111-111111111111', 5, 1, 'inclusao');   -- 2
select * from public.include_group('22222222-2222-2222-2222-222222222222', 20, 1, 'inclusao');  -- 3
select * from public.include_group('11111111-1111-1111-1111-111111111111', 6, 1, 'inclusao');   -- 4
select * from public.include_group('11111111-1111-1111-1111-111111111111', 7, 1, 'inclusao');   -- 5
-- venda, baixa, exclusao e substituicao antes de verificar a consistencia
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', null, ('[{"group_id": "' || pg_temp.gid(1) || '", "qty": "2"}]')::jsonb);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select public.write_off(pg_temp.gid(2), 1, 'perda');
select public.exclude_group(pg_temp.gid(4), 'erro de digitacao');
select public.replace_label(pg_temp.gid(5), 'etiqueta rasgada');   -- grupo 5 esgota, nasce o 6

-- ---------------- Verificacao de consistencia: tudo certo ----------------
select is((select count(*)::int from public.check_consistency()), 0, 'tudo bate depois de inclusao, venda, baixa, exclusao e substituicao');
select is((select count(*)::int from public.audit_log where action = 'consistencia_verificada'), 1, 'a verificacao fica registrada');
select is((select (after->>'differences')::int from public.audit_log where action = 'consistencia_verificada' limit 1), 0, 'o log informa 0 diferencas');

-- ---------------- Permissoes ----------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.open_audit(null)$$, 'P0001', 'sem_permissao', 'vendedor nao abre auditoria');
select throws_ok($$select * from public.check_consistency()$$, 'P0001', 'sem_permissao', 'vendedor nao verifica consistencia');
select throws_ok($$select * from public.list_audits()$$, 'P0001', 'sem_permissao', 'vendedor nao lista auditorias');

-- ---------------- Auditoria de todos os produtos (supervisor) ----------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
create temp table t_aud as select public.open_audit(null) as id;
grant select on t_aud to authenticated;
select ok((select id from t_aud) is not null, 'supervisor abre auditoria de todos os produtos');

create temp table t_mov as select pg_temp.n_mov() as n;
grant select on t_mov to authenticated;
select is((select difference from public.record_count((select id from t_aud), 1, 5)), -3.000::numeric, 'contagem menor que o saldo (8) mostra diferenca negativa');
select is(pg_temp.saldo(1), 8.000::numeric, 'a auditoria nao muda o saldo');
select is(pg_temp.n_mov(), (select n from t_mov), 'a auditoria nao cria movimentacao');

select is((select count(*)::int from public.record_count((select id from t_aud), 777, 1)), 0, 'etiqueta inexistente devolve vazio');
-- o supervisor não lê a tabela direto (0030): confere como superusuário
reset role;
select is((select count(*)::int from public.audit_log where action = 'etiqueta_invalida' and after->>'code' = '777'), 1, 'e registra a tentativa');
set local role authenticated;
select is((select count(*)::int from public.record_count((select id from t_aud), 4, 1)), 0, 'grupo excluido nao pode ser lido');
select is((select count(*)::int from public.record_count((select id from t_aud), 5, 1)), 0, 'grupo esgotado (substituido) nao pode ser lido');
select is((select count(*)::int from public.record_count((select id from t_aud), 50, 1)), 0, 'grupo de outra loja nao pode ser lido');
select throws_ok(format($$select * from public.record_count(%L, 2, -1)$$, (select id from t_aud)), 'P0001', 'quantidade_invalida', 'contagem negativa e recusada');

select is((select status from public.audit_report((select id from t_aud)) where group_code = 2), 'nao_conferido', 'grupo nao lido aparece como nao conferido');
select is((select count(*)::int from public.audit_report((select id from t_aud)) where status = 'nao_conferido'), 3, 'os grupos ativos nao lidos (2, 3 e 6) aparecem como nao conferidos');
select is((select difference from public.audit_report((select id from t_aud)) where group_code = 1), -3.000::numeric, 'relatorio traz a diferenca do conferido');
select is((select moved_since_read from public.audit_report((select id from t_aud)) where group_code = 1), false, 'sem movimentacao depois da leitura, sem aviso');

-- uma venda do grupo 1 depois da leitura: a leitura "envelhece" 1 hora e o pedido acontece agora
reset role;
update public.audit_items set read_at = read_at - interval '1 hour';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select * from public.place_order('11111111-1111-1111-1111-111111111111', null, ('[{"group_id": "' || pg_temp.gid(1) || '", "qty": "1"}]')::jsonb);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select moved_since_read from public.audit_report((select id from t_aud)) where group_code = 1), true, 'venda depois da leitura marca moved_since_read');
select is((select moved_since_read from public.record_count((select id from t_aud), 1, 7)), true, 'reler o grupo tambem avisa da movimentacao');

-- ---------------- Escopo por produto ----------------
create temp table t_aud2 as select public.open_audit('22222222-2222-2222-2222-222222222222') as id;
grant select on t_aud2 to authenticated;
select is((select count(*)::int from public.audit_report((select id from t_aud2))), 1, 'auditoria de um produto so lista grupos dele');
select throws_ok(format($$select * from public.record_count(%L, 2, 1)$$, (select id from t_aud2)), 'P0001', 'grupo_fora_do_escopo', 'grupo de outro produto e recusado');

-- ---------------- Encerramento e outra loja ----------------
select public.close_audit((select id from t_aud));
select throws_ok(format($$select * from public.record_count(%L, 1, 1)$$, (select id from t_aud)), 'P0001', 'auditoria_encerrada', 'auditoria encerrada nao recebe contagem');
select is((select count(*)::int from public.audit_report((select id from t_aud))), 4, 'o relatorio continua disponivel depois de encerrar');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok(format($$select * from public.audit_report(%L)$$, (select id from t_aud)), 'P0001', 'auditoria_nao_encontrada', 'outra loja nao ve a auditoria');

-- ---------------- Consistencia com saldo alterado por fora ----------------
reset role;
update public.groups set balance = balance + 3 where code = 3;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select code || '|' || difference from public.check_consistency()), '3|3.000', 'saldo alterado por fora e apontado com a diferenca');
select is(pg_temp.saldo(3), 23.000::numeric, 'a verificacao nao corrige o saldo');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.check_consistency()), 0, 'a loja B nao ve grupos da loja A');

select * from finish();
rollback;

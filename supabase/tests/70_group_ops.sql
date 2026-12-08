-- Tarefa 9: leitura de codigo, baixa, exclusao de grupo e substituicao de etiqueta (R9, R12).
begin;
select plan(34);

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
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 0.5, 500),
  ('33333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cabo', 'Cabo', 'm', 0.5, 500);
-- um grupo da loja B com codigo 50 (para provar que codigo de outra loja nao aparece)
insert into public.groups (store_id, product_id, code, initial_qty, balance) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 50, 8, 8);
insert into public.movements (store_id, group_id, type, qty, reason)
  select store_id, id, 'inclusion', 8, 'preparo do teste' from public.groups where code = 50;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 6, 1, 'inclusao');   -- codigo 1
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');  -- codigo 2
select * from public.include_group('11111111-1111-1111-1111-111111111111', 4, 1, 'inclusao');   -- codigo 3

-- Leitura de codigo (vendedor pode ler)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is((select count(*)::int from public.resolve_group(1)), 1, 'codigo valido devolve o grupo');
select is((select count(*)::int from public.resolve_group(999)), 0, 'codigo inexistente nao devolve nada');
select is((select count(*)::int from public.resolve_group(50)), 0, 'codigo de outra loja se comporta como inexistente');

-- Baixa
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.write_off((select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1, 'material quebrado')$$, 'gestor da baixa em parte do saldo');
select is((select balance from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 5.000, 'saldo do grupo diminuiu');
select throws_ok($$select public.write_off((select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 99, 'x')$$, 'P0001', 'saldo_insuficiente', 'baixa maior que o saldo e recusada');
select throws_ok($$select public.write_off((select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1, ' ')$$, 'P0001', 'motivo_obrigatorio', 'baixa sem motivo e recusada');
select throws_ok($$select public.write_off((select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0, 'x')$$, 'P0001', 'quantidade_invalida', 'baixa de zero e recusada');
select throws_ok($$select public.write_off((select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0.3, 'x')$$, 'P0001', 'fracao_invalida', 'baixa fora da fracao minima e recusada');
select lives_ok($$select public.write_off((select id from public.groups where code = 3 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 4, 'perda total')$$, 'baixa do saldo inteiro');
select is((select status::text from public.groups where code = 3 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'exhausted', 'saldo zero deixa o grupo esgotado');
select is((select count(*)::int from public.resolve_group(3)), 0, 'grupo esgotado nao e lido');

-- Exclusao de grupo
select lives_ok($$select public.exclude_group((select id from public.groups where code = 2 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'extravio')$$, 'gestor exclui um grupo');
select is((select status::text from public.groups where code = 2 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'excluded', 'grupo ficou excluido');
select is((select balance from public.groups where code = 2 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0.000, 'saldo restante saiu do estoque');
select is((select count(*)::int from public.resolve_group(2)), 0, 'grupo excluido nao e lido');
select throws_ok($$select public.exclude_group((select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), '')$$, 'P0001', 'motivo_obrigatorio', 'exclusao sem motivo e recusada');
select throws_ok($$select public.exclude_group((select id from public.groups where code = 2 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'de novo')$$, 'P0001', 'etiqueta_invalida', 'grupo ja excluido nao e excluido de novo');

-- Substituicao de etiqueta (grupo 1 tem saldo 5)
select is(public.product_balance('11111111-1111-1111-1111-111111111111'), 5.000, 'saldo do produto antes de substituir');
select is(public.replace_label((select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'etiqueta extraviada'), 4, 'substituir devolve o codigo novo (4)');
select is((select balance from public.groups where code = 4 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 5.000, 'grupo novo tem o mesmo saldo');
select is((select replaced_from from public.groups where code = 4 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'grupo novo aponta para o antigo');
select is((select entered_at from public.groups where code = 4 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), (select entered_at from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'grupo novo herda a data de entrada');
select is(public.product_balance('11111111-1111-1111-1111-111111111111'), 5.000, 'saldo do produto nao muda com a substituicao');
select is((select count(*)::int from public.resolve_group(1)), 0, 'codigo antigo passa a ser rejeitado');
select throws_ok($$select public.replace_label((select id from public.groups where code = 4 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), ' ')$$, 'P0001', 'motivo_obrigatorio', 'substituicao sem motivo e recusada');
select is((select code from public.include_group('11111111-1111-1111-1111-111111111111', 1, 1, 'nova')), 5, 'codigos nunca sao reaproveitados (proximo e 5)');

-- Quem nao pode
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.write_off((select id from public.groups where code = 4), 1, 'x')$$, 'P0001', 'sem_permissao', 'vendedor nao da baixa');
select throws_ok($$select public.exclude_group((select id from public.groups where code = 4), 'x')$$, 'P0001', 'sem_permissao', 'vendedor nao exclui grupo');
select throws_ok($$select public.replace_label((select id from public.groups where code = 4), 'x')$$, 'P0001', 'sem_permissao', 'vendedor nao substitui etiqueta');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select lives_ok($$select public.write_off((select id from public.groups where code = 4), 0.5, 'ajuste')$$, 'supervisor da baixa');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select public.write_off((select id from public.groups where code = 5 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1, 'x')$$, 'P0001', 'etiqueta_invalida', 'gestor de outra loja nao mexe no grupo');

-- Conferencias gerais
reset role;
select is((select count(*)::int from public.groups g where g.balance <> coalesce((select sum(qty) from public.movements m where m.group_id = g.id), 0)), 0, 'o saldo de cada grupo e a soma dos seus movimentos');
select is((select count(*)::int from public.audit_log where action = 'etiqueta_invalida'), 5, 'tentativas de leitura invalidas ficam no log');

select * from finish();
rollback;

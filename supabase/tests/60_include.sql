-- Tarefa 7: grupos, movimentacoes e inclusao de estoque (R4, R6, R13).
begin;
select plan(23);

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
  ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'velho', 'Produto inativo', 'm', 0.5, 500);
update public.products set active = false where sku = 'velho';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

-- Inclusao valida
select is((select code from public.include_group('11111111-1111-1111-1111-111111111111', 6, 1, 'disponibilizacao para fracionamento')), 1, 'primeira inclusao cria o grupo de codigo 1');
select is((select balance from public.groups where code = 1), 6.000, 'saldo do grupo e a quantidade incluida');

-- Supervisor tambem inclui; nunca mexe no grupo existente (R6)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select code from public.include_group('11111111-1111-1111-1111-111111111111', 10, 2, 'sobra nao registrada')), 2, 'segunda inclusao cria outro grupo (codigo 2)');
select is((select balance from public.groups where code = 1), 6.000, 'o primeiro grupo nao foi alterado');
select is(public.product_balance('11111111-1111-1111-1111-111111111111'), 16.000, 'saldo do produto e a soma dos grupos');

-- Regras de recusa
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 485, 1, 'x')$$, 'P0001', 'acima_do_maximo', 'passar do maximo e recusado');
select lives_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 484, 1, 'x')$$, 'chegar exatamente no maximo e permitido');
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 1, 1, ' ')$$, 'P0001', 'motivo_obrigatorio', 'motivo vazio e recusado');
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 0, 1, 'x')$$, 'P0001', 'quantidade_invalida', 'quantidade zero e recusada');
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', -2, 1, 'x')$$, 'P0001', 'quantidade_invalida', 'quantidade negativa e recusada');
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 0.3, 1, 'x')$$, 'P0001', 'fracao_invalida', 'quantidade fora da fracao minima e recusada');
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 1, 0, 'x')$$, 'P0001', 'copias_invalidas', 'numero de copias precisa ser pelo menos 1');
select throws_ok($$select * from public.include_group('22222222-2222-2222-2222-222222222222', 1, 1, 'x')$$, 'P0001', 'produto_inativo', 'produto inativo nao recebe inclusao');

-- Vendedor e outra loja
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 1, 1, 'x')$$, 'P0001', 'sem_permissao', 'vendedor nao inclui');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 1, 1, 'x')$$, 'P0001', 'produto_nao_encontrado', 'produto de outra loja nao existe para voce');
select is((select count(*)::int from public.groups), 0, 'outra loja nao enxerga os grupos');

-- O navegador nao altera saldo nem movimentos diretamente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$update public.groups set balance = 999 where code = 1$$, '42501', null, 'update direto em groups e negado');
select throws_ok($$insert into public.movements (store_id, group_id, user_id, type, qty) select store_id, id, null, 'sale', -1 from public.groups$$, '42501', null, 'insert direto em movements e negado');
select throws_ok($$select * from public.movements$$, '42501', null, 'movements nao e lido direto pelo navegador');

-- Registro das movimentacoes e do log
reset role;
select is((select sum(qty) from public.movements where type = 'inclusion'), 500.000, 'movimentos de inclusao somam o que entrou (6 + 10 + 484)');
select is((select count(*)::int from public.audit_log where action = 'grupo_incluido'), 3, 'cada inclusao fica no log');

-- Grupo excluido sai do saldo do produto; reduzir o maximo nao remove nada
update public.groups set status = 'excluded' where code = 2;
select is(public.product_balance('11111111-1111-1111-1111-111111111111'), 490.000, 'grupo excluido nao conta no saldo');
update public.products set max_qty = 1 where sku = 'corda';
select is((select balance from public.groups where code = 1), 6.000, 'reduzir o maximo abaixo do saldo nao remove nada');

select * from finish();
rollback;

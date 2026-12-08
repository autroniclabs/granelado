-- Tarefa 16: estado de acesso, tolerancia e bloqueio (R15).
begin;
select plan(16);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now());
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vendedor', '3', 'seller', 3),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '1', 'manager', 1);
insert into public.products (id, store_id, sku, name, sale_unit, min_fraction, max_qty) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'corda', 'Corda', 'm', 0.5, 500);

-- Regra pura
select is(public.access_state_of(null, now()), 'active', 'sem prazo: ativo');
select is(public.access_state_of('2026-01-10 12:00+00', '2026-01-10 12:00+00'), 'active', 'exatamente no fim: ainda ativo');
select is(public.access_state_of('2026-01-10 12:00+00', '2026-01-10 12:00:01+00'), 'grace', '1 segundo depois: tolerancia');
select is(public.access_state_of('2026-01-10 12:00+00', '2026-01-13 12:00+00'), 'grace', 'exatamente 3 dias depois: ainda tolerancia');
select is(public.access_state_of('2026-01-10 12:00+00', '2026-01-13 12:00:01+00'), 'blocked', '3 dias e 1 segundo: bloqueado');

-- Loja ativa trabalha normalmente
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select * from public.include_group('11111111-1111-1111-1111-111111111111', 10, 1, 'inclusao');
select is((select state from public.my_access()), 'active', 'my_access mostra ativo');

-- Entra na tolerancia: continua operando
reset role;
update public.stores set access_until = now() - interval '1 day' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select is((select state from public.my_access()), 'grace', 'my_access mostra tolerancia');
select lives_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 1, 1, 'ainda pode')$$, 'na tolerancia ainda grava');

-- Bloqueada
reset role;
update public.stores set access_until = now() - interval '4 days' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select is((select state from public.my_access()), 'blocked', 'my_access mostra bloqueado');
select throws_ok($$select * from public.include_group('11111111-1111-1111-1111-111111111111', 1, 1, 'x')$$, 'P0001', 'loja_bloqueada', 'inclusao e recusada');
select throws_ok($$select public.save_product(null, 'novo', 'Novo', 'm', 'm', 1, 0.5, 10, false)$$, 'P0001', 'loja_bloqueada', 'cadastro de produto e recusado');
select throws_ok($$select public.open_audit(null)$$, 'P0001', 'loja_bloqueada', 'auditoria nao abre');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok(format($$select * from public.place_order('11111111-1111-1111-1111-111111111111', null, '[{"group_id": "%s", "qty": "1"}]'::jsonb)$$, (select id from public.groups where code = 1 and store_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' limit 1)), 'P0001', 'loja_bloqueada', 'pedido e recusado');

-- Consultas e relatorios continuam
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.movement_report(current_date - 30, current_date + 1, null, null, null, null)), 2, 'relatorio de movimentacoes continua funcionando');
select lives_ok($$select public.end_of_day_report(null)$$, 'relatorio de fim de expediente continua funcionando');

-- Outra loja nao e afetada
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select state from public.my_access()), 'active', 'a outra loja segue ativa');

select * from finish();
rollback;

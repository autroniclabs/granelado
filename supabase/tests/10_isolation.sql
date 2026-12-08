-- Tarefa 2: isolamento entre lojas, contadores e log.
begin;
select plan(14);

-- Dados de teste (criados como administrador do banco, sem RLS)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@loja-a.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@loja-b.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'inativo@loja-a.test');

insert into public.stores (id, cnpj, name) values
  ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A'),
  ('10000000-0000-0000-0000-00000000000b', '45997418000153', 'Loja B');

insert into public.profiles (user_id, store_id, name, role, user_code, active) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 'Gestor A', 'manager', 1, true),
  ('00000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-00000000000b', 'Gestor B', 'manager', 1, true),
  ('00000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 'Inativo A', 'seller', 2, false);

insert into public.audit_log (store_id, action, entity, entity_id) values
  ('10000000-0000-0000-0000-00000000000a', 'teste', 'loja', 'a'),
  ('10000000-0000-0000-0000-00000000000b', 'teste', 'loja', 'b');

-- Contadores: 1, 2, 3 na mesma loja; outro escopo (dia) recomeça em 1; outra loja é independente
select is(public.next_counter('10000000-0000-0000-0000-00000000000a', 'order'), 1, 'contador começa em 1');
select is(public.next_counter('10000000-0000-0000-0000-00000000000a', 'order'), 2, 'contador segue em 2');
select is(public.next_counter('10000000-0000-0000-0000-00000000000a', 'order'), 3, 'contador segue em 3');
select is(public.next_counter('10000000-0000-0000-0000-00000000000a', 'order', date '2026-12-08'), 1, 'outro dia recomeça em 1');
select is(public.next_counter('10000000-0000-0000-0000-00000000000b', 'order'), 1, 'outra loja tem contador próprio');

-- Entra como o gestor da loja A
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select is(public.current_store(), '10000000-0000-0000-0000-00000000000a'::uuid, 'current_store() devolve a loja do usuário');
select is((select count(*)::int from public.stores), 1, 'só enxerga a própria loja');
select is((select count(*)::int from public.profiles), 2, 'só enxerga perfis da própria loja');
select is((select count(*)::int from public.audit_log where store_id <> public.current_store()), 0, 'log de outra loja é invisível');
select throws_ok($$select * from public.counters$$, '42501', null, 'cliente não lê contadores');
select throws_ok($$insert into public.stores (cnpj, name) values ('00000000000191', 'Invasora')$$, '42501', null, 'cliente não cria loja direto');
select throws_ok($$select public.next_counter('10000000-0000-0000-0000-00000000000a', 'order')$$, '42501', null, 'cliente não chama next_counter');

-- Usuário inativo não pertence a nenhuma loja
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is(public.current_store(), null, 'usuário inativo não tem loja');

-- Visitante sem login não lê nada
reset role;
set local role anon;
select throws_ok($$select * from public.stores$$, '42501', null, 'visitante não lê lojas');

select * from finish();
rollback;

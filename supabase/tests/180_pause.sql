-- Tarefa 21 (R23): pausa de acesso.
begin;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@a.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'super@a.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@a.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'super2@a.test'),
  ('00000000-0000-0000-0000-0000000000a5', 'caixa@a.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@b.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'vendedor@b.test');
insert into public.stores (id, cnpj, name) values
  ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A'),
  ('10000000-0000-0000-0000-00000000000b', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 'Gestor A', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 'Super A', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', 'Vendedor A', 'seller', 3),
  ('00000000-0000-0000-0000-0000000000a4', '10000000-0000-0000-0000-00000000000a', 'Super2 A', 'supervisor', 4),
  ('00000000-0000-0000-0000-0000000000a5', '10000000-0000-0000-0000-00000000000a', 'Caixa A', 'cashier', 5),
  ('00000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-00000000000b', 'Gestor B', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000b2', '10000000-0000-0000-0000-00000000000b', 'Vendedor B', 'seller', 2);

set local role authenticated;

-- Gestor pausa vendedor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a3', '  ')$$, 'P0001', 'motivo_obrigatorio', 'pausa sem motivo e recusada');
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a1', 'x')$$, 'P0001', 'nao_pode_alterar_o_proprio_acesso', 'ninguem pausa a si mesmo');
select lives_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a3', 'saiu para assunto particular')$$, 'gestor pausa o vendedor');
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a3', 'de novo')$$, 'P0001', 'usuario_ja_pausado', 'pausar quem ja esta pausado e recusado');
select is((select pause_reason from public.list_schedules() where user_id = '00000000-0000-0000-0000-0000000000a3'), 'saiu para assunto particular', 'a lista mostra o motivo da pausa');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(public.access_gate(), 'pausado', 'o vendedor pausado e barrado');
select is((select gate from public.my_access()), 'pausado', 'my_access() informa a pausa');
reset role;
select throws_ok($$insert into public.audits (store_id, opened_by) values ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3')$$,
  'P0001', 'pausado', 'o banco recusa gravar enquanto pausado');
set local role authenticated;

-- A liberacao temporaria nao levanta a pausa
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select lives_ok($$select public.grant_override('00000000-0000-0000-0000-0000000000a3', now() + interval '2 hours', 'inventario')$$, 'supervisor da liberacao temporaria');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(public.access_gate(), 'pausado', 'a liberacao temporaria nao levanta a pausa');

-- Liberar volta ao normal
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.unpause_user('00000000-0000-0000-0000-0000000000a3')$$, 'gestor libera o vendedor');
select throws_ok($$select public.unpause_user('00000000-0000-0000-0000-0000000000a3')$$, 'P0001', 'usuario_nao_pausado', 'liberar quem nao esta pausado e recusado');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(public.access_gate(), null, 'liberado, o vendedor volta ao normal');

-- Supervisor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select lives_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a5', 'foi ao banco')$$, 'supervisor pausa a caixa');
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a4', 'x')$$, 'P0001', 'sem_permissao', 'supervisor nao pausa outro supervisor');
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a1', 'x')$$, 'P0001', 'gestor_sem_escala', 'gestor nao e pausavel');
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a2', 'x')$$, 'P0001', 'nao_pode_alterar_o_proprio_acesso', 'supervisor nao se pausa');

-- Vendedor nao pausa ninguem
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a5', 'x')$$, 'P0001', 'sem_permissao', 'vendedor nao pausa');

-- Loja B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select public.pause_user('00000000-0000-0000-0000-0000000000a3', 'x')$$, 'P0001', 'usuario_nao_encontrado', 'a loja B nao pausa gente da loja A');
select is((select count(*)::int from public.audit_log where action in ('acesso_pausado','acesso_liberado')), 0, 'a loja B nao ve o log da pausa da loja A');

-- Log
reset role;
select is((select count(*)::int from public.audit_log where action = 'acesso_pausado' and user_id = '00000000-0000-0000-0000-0000000000a1' and entity_id = '00000000-0000-0000-0000-0000000000a3'), 1, 'o log registra autor e alvo da pausa');
select is((select after ->> 'reason' from public.audit_log where action = 'acesso_pausado' and entity_id = '00000000-0000-0000-0000-0000000000a3'), 'saiu para assunto particular', 'o log registra o motivo');

select * from finish();
rollback;

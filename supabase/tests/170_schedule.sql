-- Tarefa 20 (R22): expediente da loja, escala por pessoa e liberacao temporaria.
begin;
select plan(44);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'dono@plataforma.test'),
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@a.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'super@a.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@a.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'super2@a.test'),
  ('00000000-0000-0000-0000-0000000000a5', 'caixa@a.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@b.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'vendedor@b.test'),
  ('00000000-0000-0000-0000-0000000000e1', 'semloja@x.test');
insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000d1');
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

-- Hoje, no fuso da loja (0 = domingo ... 6 = sabado).
create temp table t_hoje as select extract(dow from now() at time zone 'America/Sao_Paulo')::smallint as d;
grant select on t_hoje to authenticated;

-- 1 a 5: a regra pura de horario, com instantes fixos
select ok(public.schedule_allows('2026-12-07 22:30:00-03', 'America/Sao_Paulo', array[1]::smallint[], '08:00', '23:00'),
  'segunda 22:30 em Brasilia conta como segunda (mesmo sendo terca em UTC)');
select ok(not public.schedule_allows('2026-12-07 22:30:00-03', 'America/Sao_Paulo', array[2]::smallint[], '08:00', '23:00'),
  'a terca de UTC nao vale: o dia da loja e que conta');
select ok(public.schedule_allows('2026-12-07 08:00:00-03', 'America/Sao_Paulo', array[1]::smallint[], '08:00', '18:00'),
  'o horario de inicio vale');
select ok(not public.schedule_allows('2026-12-07 18:00:00-03', 'America/Sao_Paulo', array[1]::smallint[], '08:00', '18:00'),
  'o horario de fim ja nao vale');
select ok(public.schedule_allows('2026-12-07 08:30:00-03', 'America/Sao_Paulo', array[1]::smallint[], '08:00', '18:00')
  and not public.schedule_allows('2026-12-07 08:30:00-03', 'America/Manaus', array[1]::smallint[], '08:00', '18:00'),
  'o mesmo instante muda de resultado conforme o fuso da loja');

set local role authenticated;

-- Configuracao do expediente
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.set_store_hours('07:00', '18:00', array[1,2,3,4,5]::smallint[])$$, 'P0001', 'sem_permissao', 'vendedor nao define o expediente');
select is(public.access_gate(), null, 'loja sem expediente: ninguem e barrado');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.set_store_hours('18:00', '07:00', array[1,2,3]::smallint[])$$, 'P0001', 'expediente_invalido', 'fim antes do inicio (cruzar a meia-noite) e recusado');
select throws_ok($$select public.set_store_hours('07:00', '18:00', array[1,7]::smallint[])$$, 'P0001', 'expediente_invalido', 'dia 7 nao existe');
-- a loja abre so nos outros dias: hoje esta fechada
select lives_ok($$select public.set_store_hours('00:00', '23:59:59.999999',
  (select array_agg(x::smallint) from generate_series(0,6) x where x <> (select d from t_hoje)))$$, 'gestor define o expediente');
select is(public.access_gate(), null, 'o gestor nunca tem escala: passa mesmo com a loja fechada hoje');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(public.access_gate(), 'fora_do_horario', 'vendedor com a loja fechada hoje e barrado');
select is((select gate from public.my_access()), 'fora_do_horario', 'my_access() informa o motivo');
reset role;
select throws_ok($$insert into public.audits (store_id, opened_by) values ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3')$$,
  'P0001', 'fora_do_horario', 'o banco recusa gravar fora do horario');
set local role authenticated;
select lives_ok($$select public.note_gate_denied('fora_do_horario'); select public.note_gate_denied('fora_do_horario')$$, 'a tentativa barrada fica no log');
reset role;
select is((select count(*)::int from public.audit_log where action = 'acesso_negado' and user_id = '00000000-0000-0000-0000-0000000000a3'), 1, 'no maximo 1 registro por pessoa e motivo a cada 10 minutos');
set local role authenticated;

-- Fuso da loja
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.set_store_timezone('Marte/Olympus')$$, 'P0001', 'fuso_invalido', 'fuso inexistente e recusado');
select lives_ok($$select public.set_store_timezone('America/Manaus')$$, 'gestor muda o fuso da loja');
select is((select timezone from public.stores where id = '10000000-0000-0000-0000-00000000000a'), 'America/Manaus', 'o fuso ficou gravado');
select lives_ok($$select public.set_store_timezone('America/Sao_Paulo')$$, 'gestor volta o fuso');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.set_store_timezone('America/Manaus')$$, 'P0001', 'sem_permissao', 'supervisor nao muda o fuso');

-- Liberacao temporaria
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.grant_override('00000000-0000-0000-0000-0000000000a4', now() + interval '2 hours', 'inventario')$$, 'P0001', 'sem_permissao', 'supervisor nao libera outro supervisor');
select throws_ok($$select public.grant_override('00000000-0000-0000-0000-0000000000a3', now() + interval '25 hours', 'inventario')$$, 'P0001', 'prazo_invalido', 'liberacao de mais de 24 horas e recusada');
select throws_ok($$select public.grant_override('00000000-0000-0000-0000-0000000000a3', now() + interval '2 hours', '  ')$$, 'P0001', 'motivo_obrigatorio', 'a liberacao exige motivo');
create temp table t_lib as select public.grant_override('00000000-0000-0000-0000-0000000000a3', now() + interval '2 hours', 'inventario') as id;
grant select on t_lib to authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(public.access_gate(), null, 'com a liberacao vigente o vendedor passa');
reset role;
update public.access_overrides set until = now() - interval '1 minute';
set local role authenticated;
select is(public.access_gate(), 'fora_do_horario', 'liberacao vencida: volta a barrar');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
create temp table t_lib2 as select public.grant_override('00000000-0000-0000-0000-0000000000a3', now() + interval '2 hours', 'hora extra') as id;
grant select on t_lib2 to authenticated;
select lives_ok($$select public.revoke_override((select id from t_lib2))$$, 'quem libera pode cancelar a liberacao');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(public.access_gate(), 'fora_do_horario', 'liberacao cancelada: volta a barrar');

-- Escala por pessoa
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.set_store_hours('00:00', '23:59:59.999999', array[0,1,2,3,4,5,6]::smallint[])$$, 'a loja passa a abrir todos os dias');
select throws_ok($$select public.set_user_schedule('00000000-0000-0000-0000-0000000000a1', array[1]::smallint[], '08:00', '18:00')$$, 'P0001', 'gestor_sem_escala', 'gestor nao tem escala');
select lives_ok($$select public.set_user_schedule('00000000-0000-0000-0000-0000000000a5',
  (select array_agg(x::smallint) from generate_series(0,6) x where x <> (select d from t_hoje)), '08:00', '18:00')$$, 'gestor define a escala da caixa (hoje de folga)');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
select is(public.access_gate(), 'fora_do_horario', 'na folga a caixa e barrada');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select is(public.access_gate(), null, 'quem nao tem escala propria segue o expediente da loja');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.set_user_schedule('00000000-0000-0000-0000-0000000000a5', null, null, null)$$, 'P0001', 'sem_permissao', 'supervisor nao altera escala');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.set_store_hours('09:00', '17:00', array[1,2,3,4,5]::smallint[])$$, 'gestor estreita o expediente');
select throws_ok($$select public.set_user_schedule('00000000-0000-0000-0000-0000000000a3', array[1]::smallint[], '08:00', '18:00')$$, 'P0001', 'escala_fora_do_expediente', 'a escala nao pode passar do expediente da loja');
select is((select days is not null from public.list_schedules() where user_id = '00000000-0000-0000-0000-0000000000a5'), true, 'a lista de escalas mostra a escala da caixa');
select lives_ok($$select public.set_user_schedule('00000000-0000-0000-0000-0000000000a5', null, null, null)$$, 'gestor remove a escala');

-- Fora de alcance
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
select is(public.access_gate(), null, 'o dono da plataforma nunca e barrado');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
select is(public.access_gate(), null, 'quem nao tem loja nunca e barrado');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select throws_ok($$select public.grant_override('00000000-0000-0000-0000-0000000000a3', now() + interval '1 hour', 'x')$$, 'P0001', 'usuario_nao_encontrado', 'a loja B nao libera pessoa da loja A');
select throws_ok($$select public.set_user_schedule('00000000-0000-0000-0000-0000000000a3', array[1]::smallint[], '09:00', '12:00')$$, 'P0001', 'usuario_nao_encontrado', 'a loja B nao muda escala de pessoa da loja A');
select is((select count(*)::int from public.audit_log where action in ('expediente_alterado','escala_alterada','liberacao_temporaria')), 0, 'a loja B nao ve o log da loja A');
select is((select count(*)::int from public.list_schedules() where user_id = '00000000-0000-0000-0000-0000000000a3'), 0, 'a lista de escalas da loja B nao traz gente da loja A');

select * from finish();
rollback;

-- Tarefa 22 (R24): aparelhos autorizados e sessao unica.
begin;
select plan(62);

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

create function pg_temp.dev(p_user uuid, p_code text) returns uuid
language sql security definer as $$
  select id from public.user_devices where user_id = p_user and code_hash = encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
$$;
grant execute on function pg_temp.dev(uuid, text) to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.access_gate(), null, 'quem ainda nao tem aparelho registrado passa');select is(public.register_login('Celular A'), 'ok', 'o primeiro aparelho e aprovado sozinho');select is(public.access_gate(), null, 'com o primeiro aparelho aprovado a pessoa passa');reset role;
select is((select status from public.user_devices where user_id = '00000000-0000-0000-0000-0000000000a3'), 'approved', 'o primeiro aparelho ficou aprovado');
set local role authenticated;
reset role;
select is((select session_device from public.profiles where user_id = '00000000-0000-0000-0000-0000000000a3') = (select id from public.user_devices where user_id = '00000000-0000-0000-0000-0000000000a3'), true, 'o primeiro aparelho virou a sessao');
set local role authenticated;
select ok(not exists (select 1 from public.user_devices where code_hash = '11111111-1111-4111-8111-111111111111'), 'o codigo nao e guardado puro, so o hash');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Celular B'), 'pendente', 'o segundo aparelho fica pendente');select is(public.access_gate(), 'aparelho_pendente', 'aparelho pendente e barrado');reset role;
select throws_ok($$insert into public.audits (store_id, opened_by) values ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3')$$, 'P0001', 'aparelho_pendente', 'o banco recusa gravar do aparelho pendente');
set local role authenticated;
reset role;
select is((select count(*)::int from public.access_alerts where kind = 'aparelho_novo' and user_id = '00000000-0000-0000-0000-0000000000a3'), 1, 'o aparelho novo gera um aviso');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Celular B'), 'pendente', 'entrar de novo no pendente segue pendente');reset role;
select is((select count(*)::int from public.user_devices where user_id = '00000000-0000-0000-0000-0000000000a3'), 2, 'sem duplicar o aparelho');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{}', true);
select is(public.access_gate(), 'aparelho_nao_autorizado', 'sem codigo de aparelho, quem ja tem aparelho e barrado');select throws_ok($$select public.register_login('x')$$, 'P0001', 'dispositivo_ausente', 'registrar sem codigo e recusado');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"33333333-3333-4333-8333-333333333333"}', true);
select is(public.access_gate(), 'aparelho_nao_autorizado', 'aparelho desconhecido e barrado');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a3', '22222222-2222-4222-8222-222222222222'), true)$$, 'P0001', 'sem_permissao', 'vendedor nao decide aparelho de ninguem');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select lives_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a3', '22222222-2222-4222-8222-222222222222'), true)$$, 'supervisor aprova o aparelho do vendedor');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.access_gate(), null, 'aprovado, o aparelho novo passa (e vira a sessao)');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.access_gate(), 'sessao_encerrada', 'o aparelho antigo perde a sessao');select is(public.register_login('Celular A'), 'ok', 'entrar de novo no aparelho antigo e permitido');select is(public.access_gate(), null, 'e a sessao volta para ele');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.access_gate(), 'sessao_encerrada', 'agora o outro aparelho cai');reset role;
select is((select count(*)::int from public.access_alerts where kind = 'sessao_derrubada' and user_id = '00000000-0000-0000-0000-0000000000a3'), 1, 'a sessao derrubada gera um aviso');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select lives_ok($$select public.register_login('Celular B')$$, 'vai e vem de aparelhos');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select lives_ok($$select public.register_login('Celular A')$$, 'mais um vai e vem');reset role;
select is((select count(*)::int from public.access_alerts where kind = 'sessao_derrubada' and user_id = '00000000-0000-0000-0000-0000000000a3'), 1, 'varios vai e vem em 10 minutos geram um unico aviso');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"33333333-3333-4333-8333-333333333333"}', true);
select is(public.register_login('Celular C'), 'pendente', 'terceiro aparelho fica pendente');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a3', '33333333-3333-4333-8333-333333333333'), true)$$, 'P0001', 'limite_de_aparelhos', 'o terceiro aparelho aprovado passa do limite de 2');select lives_ok($$select public.revoke_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a3', '22222222-2222-4222-8222-222222222222'))$$, 'supervisor revoga um aparelho');select lives_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a3', '33333333-3333-4333-8333-333333333333'), true)$$, 'depois de revogar, o terceiro pode ser aprovado');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.access_gate(), 'aparelho_nao_autorizado', 'aparelho revogado e nao autorizado');select throws_ok($$select public.register_login('x')$$, 'P0001', 'aparelho_nao_autorizado', 'aparelho revogado nao entra de novo');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.register_login('Caixa 1'), 'ok', 'primeiro aparelho da caixa');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Caixa 2'), 'pendente', 'segundo aparelho da caixa pendente');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select lives_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a5', '22222222-2222-4222-8222-222222222222'), false)$$, 'supervisor recusa o aparelho');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.access_gate(), 'aparelho_nao_autorizado', 'aparelho recusado e nao autorizado');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a5', '22222222-2222-4222-8222-222222222222'), true)$$, 'P0001', 'aparelho_nao_pendente', 'so se decide sobre aparelho pendente');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.register_login('Super2 A'), 'ok', 'primeiro aparelho do outro supervisor');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Super2 B'), 'pendente', 'segundo aparelho do outro supervisor pendente');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a4', '22222222-2222-4222-8222-222222222222'), true)$$, 'P0001', 'sem_permissao', 'supervisor nao aprova aparelho de supervisor');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.register_login('Gestor A'), 'ok', 'primeiro aparelho do gestor');select lives_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a4', '22222222-2222-4222-8222-222222222222'), true)$$, 'gestor aprova aparelho de supervisor');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Gestor B'), 'pendente', 'segundo aparelho do gestor pendente');select is(public.access_gate(), 'aparelho_pendente', 'o gestor tambem e barrado em aparelho pendente');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a1', '22222222-2222-4222-8222-222222222222'), true)$$, 'P0001', 'gestor_confirma_por_codigo', 'ninguem aprova aparelho de gestor, so o codigo de e-mail');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select throws_ok($$select public.confirm_device_by_code()$$, 'P0001', 'codigo_recente_necessario', 'sem codigo de e-mail confirmado nao aprova');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","amr":[{"method":"password","timestamp":1796927434}]}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select throws_ok($$select public.confirm_device_by_code()$$, 'P0001', 'codigo_recente_necessario', 'entrar com senha nao basta');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","amr":[{"method":"otp","timestamp":1}]}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select throws_ok($$select public.confirm_device_by_code()$$, 'P0001', 'codigo_recente_necessario', 'codigo de e-mail antigo nao basta');select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000a1','role','authenticated','amr',json_build_array(json_build_object('method','otp','timestamp',extract(epoch from now())::bigint - 300)))::text, true);
select lives_ok($$select public.confirm_device_by_code()$$, 'gestor com codigo de e-mail recente aprova o proprio aparelho');select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000a1','role','authenticated','amr',json_build_array(json_build_object('method','otp','timestamp',extract(epoch from now())::bigint - 1800)))::text, true);
select throws_ok($$select public.confirm_device_by_code()$$, 'P0001', 'codigo_recente_necessario', 'codigo de 30 minutos atras nao serve');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"22222222-2222-4222-8222-222222222222"}', true);
select is(public.access_gate(), null, 'gestor aprovado passa no aparelho novo');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.access_gate(), 'sessao_encerrada', 'e o aparelho antigo do gestor cai');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.register_login('Gestor B loja B'), 'ok', 'gestor da loja B registra o primeiro aparelho');select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a5', '22222222-2222-4222-8222-222222222222'), true)$$, 'P0001', 'aparelho_nao_encontrado', 'a loja B nao decide aparelho da loja A');select throws_ok($$select public.revoke_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a3', '11111111-1111-4111-8111-111111111111'))$$, 'P0001', 'aparelho_nao_encontrado', 'a loja B nao revoga aparelho da loja A');select is((select count(*)::int from public.audit_log where action like 'aparelho%'), 1, 'a loja B so ve o proprio log de aparelhos');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"11111111-1111-4111-8111-111111111111"}', true);
select is(public.register_login('Super A'), 'ok', 'primeiro aparelho do supervisor');
select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a2', '11111111-1111-4111-8111-111111111111'), true)$$, 'P0001', 'nao_pode_alterar_o_proprio_acesso', 'ninguem decide o proprio aparelho');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
select set_config('request.headers', '{}', true);
select is(public.register_login('Dono'), 'ok', 'o dono da plataforma nao registra aparelho');select is(public.access_gate(), null, 'o dono nunca e barrado');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
select is(public.access_gate(), null, 'quem nao tem loja nunca e barrado');select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"nao-e-uuid"}', true);
select is(public.access_gate(), 'aparelho_nao_autorizado', 'cabecalho que nao e UUID vale como ausente');select * from finish();
rollback;

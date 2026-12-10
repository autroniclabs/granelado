-- Tarefa 23 (R24): fila de aparelhos, lista de aparelhos por pessoa e avisos de acesso.
begin;
select plan(25);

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

-- Aparelhos e avisos plantados direto (como dono do banco); as funções é que são testadas.
insert into public.user_devices (id, store_id, user_id, code_hash, label, status) values
  ('d0000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3', 'h1', 'Celular do vendedor', 'approved'),
  ('d1000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3', 'h2', 'Tablet do vendedor', 'pending'),
  ('d1000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'h3', 'Celular do supervisor', 'pending'),
  ('d1000000-0000-0000-0000-0000000000a5', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a5', 'h4', 'Celular do caixa', 'pending'),
  ('d1000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'h5', 'Celular do gestor', 'pending'),
  ('d1000000-0000-0000-0000-0000000000b2', '10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b2', 'h6', 'Celular da loja B', 'pending');
insert into public.access_alerts (store_id, kind, user_id, device_id, created_at) values
  ('10000000-0000-0000-0000-00000000000a', 'aparelho_novo', '00000000-0000-0000-0000-0000000000a3', 'd1000000-0000-0000-0000-0000000000a3', now() - interval '1 hour'),
  ('10000000-0000-0000-0000-00000000000a', 'aparelho_novo', '00000000-0000-0000-0000-0000000000a2', 'd1000000-0000-0000-0000-0000000000a2', now() - interval '2 hours'),
  ('10000000-0000-0000-0000-00000000000a', 'sessao_derrubada', '00000000-0000-0000-0000-0000000000a5', null, now() - interval '3 hours'),
  ('10000000-0000-0000-0000-00000000000a', 'aparelho_novo', '00000000-0000-0000-0000-0000000000a3', null, now() - interval '40 days'),
  ('10000000-0000-0000-0000-00000000000b', 'aparelho_novo', '00000000-0000-0000-0000-0000000000b2', 'd1000000-0000-0000-0000-0000000000b2', now() - interval '1 hour');

create function pg_temp.como(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true)
$$;
grant execute on function pg_temp.como(uuid) to authenticated;
set local role authenticated;

-- Fila de pendências
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.list_pending_devices()), 3,
  'gestor ve a fila de vendedor, supervisor e caixa (sem o proprio aparelho e sem outra loja)');
select is((select user_name from public.list_pending_devices() where user_code = 3), 'Vendedor A', 'a fila traz o nome e o codigo da pessoa');
select pg_temp.como('00000000-0000-0000-0000-0000000000a4');
select is((select count(*)::int from public.list_pending_devices()), 2, 'supervisor ve so aparelhos de vendedor e caixa');
select is((select count(*)::int from public.list_pending_devices() where user_code = 2), 0, 'supervisor nao ve o aparelho de outro supervisor');
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.list_pending_devices()), 1, 'gestor da loja B ve so a fila da loja B');

-- Quem nao tem manage_access
select pg_temp.como('00000000-0000-0000-0000-0000000000a3');
select throws_ok($$select * from public.list_pending_devices()$$, 'P0001', 'sem_permissao', 'vendedor nao ve a fila');
select throws_ok($$select * from public.list_user_devices('00000000-0000-0000-0000-0000000000a3')$$, 'P0001', 'sem_permissao', 'vendedor nao lista aparelhos');
select throws_ok($$select * from public.list_access_alerts()$$, 'P0001', 'sem_permissao', 'vendedor nao ve avisos');
select throws_ok($$select public.mark_alerts_seen()$$, 'P0001', 'sem_permissao', 'vendedor nao marca avisos como vistos');

-- Aparelhos por pessoa
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.list_user_devices('00000000-0000-0000-0000-0000000000a3')), 2, 'gestor lista os aparelhos do vendedor');
select is((select status from public.list_user_devices('00000000-0000-0000-0000-0000000000a3') where label = 'Tablet do vendedor'), 'pending', 'a lista traz o estado do aparelho');
select pg_temp.como('00000000-0000-0000-0000-0000000000a4');
select is((select count(*)::int from public.list_user_devices('00000000-0000-0000-0000-0000000000a3')), 2, 'supervisor lista aparelhos de vendedor');
select throws_ok($$select * from public.list_user_devices('00000000-0000-0000-0000-0000000000a2')$$, 'P0001', 'sem_permissao', 'supervisor nao lista aparelhos de outro supervisor');
select throws_ok($$select * from public.list_user_devices('00000000-0000-0000-0000-0000000000a1')$$, 'P0001', 'sem_permissao', 'supervisor nao lista aparelhos do gestor');
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$select * from public.list_user_devices('00000000-0000-0000-0000-0000000000a3')$$, 'P0001', 'usuario_nao_encontrado', 'gestor da loja B nao lista aparelhos da loja A');

-- Avisos
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.list_access_alerts()), 3, 'gestor ve os avisos dos ultimos 30 dias da propria loja');
select is((select count(*)::int from public.list_access_alerts() where kind = 'sessao_derrubada'), 1, 'inclui sessao derrubada');
select pg_temp.como('00000000-0000-0000-0000-0000000000a4');
select is((select count(*)::int from public.list_access_alerts()), 2, 'supervisor ve so avisos de vendedor e caixa');
select pg_temp.como('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.list_access_alerts()), 1, 'gestor da loja B ve so o aviso da loja B');

-- Marcar como visto
select lives_ok($$select public.mark_alerts_seen()$$, 'gestor da loja B marca os avisos dele');
reset role;
select is((select count(*)::int from public.access_alerts where store_id = '10000000-0000-0000-0000-00000000000a' and seen_at is not null), 0, 'e isso nao toca nos avisos da loja A');
set local role authenticated;
select pg_temp.como('00000000-0000-0000-0000-0000000000a4');
select public.mark_alerts_seen();
reset role;
select is((select count(*)::int from public.access_alerts where store_id = '10000000-0000-0000-0000-00000000000a' and seen_at is not null), 2,
  'supervisor marca como vistos so os avisos que ele enxerga');
set local role authenticated;
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select is((select count(*)::int from public.list_access_alerts() where seen_at is null), 1, 'o aviso do supervisor segue novo para o gestor');

-- Tabelas fechadas ao navegador
select is((select count(*)::int from public.user_devices), 0, 'o navegador nao le user_devices direto');
select is((select count(*)::int from public.access_alerts), 0, 'o navegador nao le access_alerts direto');

select * from finish();
rollback;

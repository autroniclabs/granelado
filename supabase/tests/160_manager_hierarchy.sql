-- Hierarquia de gestores: principal, nomeados, exclusao, saida voluntaria e exclusao pelo dono.
begin;
select plan(20);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000d1', 'dono@plataforma.test', now()),
  ('00000000-0000-0000-0000-0000000000a1', 'g1@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 's2@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'v3@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'v4@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a5', 'v5@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a6', 'v6@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a7', 'v7@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gb@outra.test', now());
insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000d1');
insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'G1', '1', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'S2', '2', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'V3', '3', 'seller', 3),
  ('00000000-0000-0000-0000-0000000000a4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'V4', '4', 'seller', 4),
  ('00000000-0000-0000-0000-0000000000a5', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'V5', '5', 'seller', 5),
  ('00000000-0000-0000-0000-0000000000a6', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'V6', '6', 'seller', 6),
  ('00000000-0000-0000-0000-0000000000a7', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'V7', '7', 'seller', 7),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'GB', '1', 'manager', 1);

create function pg_temp.eu(n text) returns void language sql as $$
  select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || n || '","role":"authenticated"}', true) $$;
create function pg_temp.ativo(n text) returns boolean language sql security definer as $$
  select active from public.profiles where user_id = ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;
create function pg_temp.nom(n text) returns text language sql security definer as $$
  select coalesce(nominated_by::text, 'principal') from public.profiles where user_id = ('00000000-0000-0000-0000-0000000000' || n)::uuid $$;

set local role authenticated;
select pg_temp.eu('a1');
select public.set_role('00000000-0000-0000-0000-0000000000a3', 'manager');
select public.set_role('00000000-0000-0000-0000-0000000000a2', 'manager');
select is(pg_temp.nom('a3'), '00000000-0000-0000-0000-0000000000a1', 'o gestor nomeado guarda quem o nomeou');
select pg_temp.eu('a3');
select public.set_role('00000000-0000-0000-0000-0000000000a4', 'manager');

-- Exclusao entre gestores
select throws_ok($$select public.remove_manager('00000000-0000-0000-0000-0000000000a1')$$, 'P0001', 'gestor_principal_so_sai_por_conta_propria', 'gestor nomeado nao exclui o principal');
select throws_ok($$select public.remove_manager('00000000-0000-0000-0000-0000000000a2')$$, 'P0001', 'sem_permissao', 'nem exclui gestor que outro nomeou');
select lives_ok($$select public.remove_manager('00000000-0000-0000-0000-0000000000a4')$$, 'gestor exclui quem ele mesmo nomeou');
select is(pg_temp.ativo('a4'), false, 'o excluido fica inativo (exclusao logica)');
select throws_ok($$select public.remove_manager('00000000-0000-0000-0000-0000000000a3')$$, 'P0001', 'use_o_pedido_de_saida', 'ninguem se exclui por aqui');
select pg_temp.eu('a5');
select throws_ok($$select public.remove_manager('00000000-0000-0000-0000-0000000000a2')$$, 'P0001', 'sem_permissao', 'quem nao e gestor nao exclui gestor');
select pg_temp.eu('a1');
select lives_ok($$select public.remove_manager('00000000-0000-0000-0000-0000000000a2')$$, 'o gestor principal exclui qualquer gestor');
select is((select count(*)::int from public.audit_log where action = 'gestor_excluido'), 2, 'as exclusoes ficam no log');

-- Saida voluntaria do gestor principal
select throws_ok($$select public.leave_management(null)$$, 'P0001', 'indique_o_novo_gestor', 'o principal precisa indicar o sucessor');
select throws_ok($$select public.leave_management('00000000-0000-0000-0000-0000000000b1')$$, 'P0001', 'usuario_nao_encontrado', 'o sucessor precisa ser da loja');
select throws_ok($$select public.leave_management('00000000-0000-0000-0000-0000000000a1')$$, 'P0001', 'usuario_nao_encontrado', 'nao indica a si mesmo');
select lives_ok($$select public.leave_management('00000000-0000-0000-0000-0000000000a5')$$, 'o principal sai indicando o sucessor');
select is(pg_temp.nom('a5') || '|' || pg_temp.ativo('a1')::text, 'principal|false', 'o sucessor vira o gestor principal e o antigo sai');
select pg_temp.eu('a3');
select throws_ok($$select public.remove_manager('00000000-0000-0000-0000-0000000000a5')$$, 'P0001', 'gestor_principal_so_sai_por_conta_propria', 'o novo principal tambem so sai por conta propria');

-- Gestor comum sai sem indicar ninguem
select pg_temp.eu('a5');
select public.set_role('00000000-0000-0000-0000-0000000000a6', 'manager');
select pg_temp.eu('a6');
select lives_ok($$select public.leave_management(null)$$, 'gestor nao principal sai sem indicar sucessor');
select is(pg_temp.ativo('a6')::text || '|' || pg_temp.ativo('a5')::text, 'false|true', 'o principal continua');

-- Dono
select pg_temp.eu('d1');
select throws_ok($$select public.owner_remove_manager('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-0000000000a5', null)$$, 'P0001', 'indique_o_novo_gestor', 'dono tambem indica o sucessor ao excluir o principal');
select public.owner_remove_manager('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-0000000000a7');
select is(pg_temp.nom('a7') || '|' || pg_temp.ativo('a5')::text, 'principal|false', 'dono exclui o principal; o indicado assume');
select pg_temp.eu('b1');
select throws_ok($$select public.owner_remove_manager('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-0000000000b1', null)$$, 'P0001', 'sem_permissao', 'gestor comum nao usa a funcao do dono');

select * from finish();
rollback;

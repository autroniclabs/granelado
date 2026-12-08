-- Ajustes pos-Tarefa 17: gestor nomeia gestor (sem troca), presenca e convites repetidos.
begin;
select plan(14);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000d1', 'dono@plataforma.test', now()),
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'supervisor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'inativo@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000c1', 'parceiro@x.test', now());
insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000d1');
insert into public.stores (id, cnpj, name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A');
insert into public.profiles (user_id, store_id, name, phone, role, user_code, active) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager', 1, true),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Supervisor', '2', 'supervisor', 2, true),
  ('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Vendedor', '3', 'seller', 3, true),
  ('00000000-0000-0000-0000-0000000000a4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Inativo', '4', 'seller', 4, false);
-- o supervisor recebe "gerenciar usuarios" (so isso nao basta para nomear gestor)
update public.profiles set permissions = '{"manage_users": true}'::jsonb where user_id = '00000000-0000-0000-0000-0000000000a2';

set local role authenticated;
-- Nomear gestor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a3', 'manager')$$, 'P0001', 'ninguem_vira_gestor', 'supervisor com gerenciar usuarios nao nomeia gestor');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a4', 'manager')$$, 'P0001', 'usuario_inativo', 'nao nomeia pessoa inativa');
select throws_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a1', 'manager')$$, 'P0001', 'nao_pode_alterar_o_proprio_nivel', 'nao muda o proprio nivel');
select lives_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a3', 'manager')$$, 'gestor nomeia outro gestor');
select is((select string_agg(name || ':' || role, ',' order by user_code) from public.profiles where user_code <= 3), 'Gestor A:manager,Supervisor:supervisor,Vendedor:manager', 'o gestor original continua gestor (sem troca)');
select is((select count(*)::int from public.audit_log where action = 'gestor_nomeado'), 1, 'a nomeacao fica no log');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select ok(public.has_permission('manage_users'), 'o gestor nomeado tem os poderes de gestor');
select throws_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a1', 'supervisor')$$, 'P0001', 'gestor_nao_editavel', 'um gestor nao rebaixa outro');

-- Presenca
select public.touch_presence();
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
select is((select (u->>'online')::boolean from jsonb_array_elements(public.owner_store_detail('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')->'users') u where u->>'user_code' = '3'), true, 'quem acabou de usar o sistema aparece online');
select is((select (u->>'online')::boolean from jsonb_array_elements(public.owner_store_detail('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')->'users') u where u->>'user_code' = '2'), false, 'quem nunca entrou aparece offline');
reset role;
update public.profiles set last_seen_at = now() - interval '10 minutes' where user_code = 3;
set local role authenticated;
select is((select (u->>'online')::boolean from jsonb_array_elements(public.owner_store_detail('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')->'users') u where u->>'user_code' = '3'), false, 'ha 10 minutos sem usar: offline');

-- Convites repetidos para o mesmo e-mail
create temp table t_c as select
  public.owner_invite_partner('parceiro@x.test', null, 'a') as c1,
  public.owner_invite_partner('parceiro@x.test', null, 'b') as c2,
  public.owner_invite_partner('PARCEIRO@x.test', null, 'c') as c3;
grant select on t_c to authenticated;
select is((select count(*)::int from public.owner_list_invites() where email = 'parceiro@x.test'), 3, 'o mesmo e-mail pode ser convidado varias vezes');
select is((select count(distinct c)::int from (select c1 as c from t_c union select c2 from t_c union select c3 from t_c) x), 3, 'cada convite tem o seu proprio codigo');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select public.accept_invite((select c2 from t_c), '12ABC34501DE35', 'Parceira', 'Fulano', '1', true);
select throws_ok(format($$select public.accept_invite(%L, '11444777000161', 'Outra', 'Fulano', '1', true)$$, (select c1 from t_c)), 'P0001', 'usuario_ja_tem_loja', 'depois de cadastrada, a mesma pessoa nao cria uma segunda loja pelos outros convites');

select * from finish();
rollback;

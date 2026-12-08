-- Tarefa 5: usuarios da loja, ativar/inativar, dono da plataforma (R18).
begin;
select plan(25);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'gestor2@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedora@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'caixa@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000a5', 'novo@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@outra.test', now()),
  ('00000000-0000-0000-0000-0000000000d0', 'dono@plataforma.test', now());

insert into public.stores (id, cnpj, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11222333000181', 'Loja A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '45997418000153', 'Loja B');

insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A', '1', 'manager',
   public.next_counter('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'user')),
  ('00000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gestor A2', '2', 'manager',
   public.next_counter('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'user')),
  ('00000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Gestor B', '3', 'manager',
   public.next_counter('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'user'));

insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000d0');

-- create_profile: so a chave de servico executa
set local role service_role;
select is(public.create_profile('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Maria Souza', 'seller', '11999990003'), 3, 'primeiro convidado recebe o proximo codigo (3)');
select is(public.create_profile('00000000-0000-0000-0000-0000000000a4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Joao Lima', 'cashier', '11999990004'), 4, 'segundo convidado recebe o 4');
select throws_ok($$select public.create_profile('00000000-0000-0000-0000-0000000000a5', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Fulano', 'manager', '1')$$, 'P0001', 'ninguem_vira_gestor', 'convite nao cria gestor');
select throws_ok($$select public.create_profile('00000000-0000-0000-0000-0000000000a5', '99999999-9999-9999-9999-999999999999', 'Fulano', 'seller', '1')$$, 'P0001', 'loja_nao_encontrada', 'loja inexistente e recusada');
select throws_ok($$select public.create_profile('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Maria', 'seller', '1')$$, 'P0001', 'usuario_ja_tem_loja', 'pessoa nao entra em duas lojas');
select is((select role::text from public.profiles where user_id = '00000000-0000-0000-0000-0000000000a3'), 'seller', 'perfil criado com o nivel pedido');

-- Gestor logado
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.create_profile('00000000-0000-0000-0000-0000000000a5', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Fulano', 'seller', '1')$$, '42501', null, 'usuario logado nao chama create_profile direto');
select lives_ok($$select public.set_user_active('00000000-0000-0000-0000-0000000000a4', false)$$, 'gestor inativa o caixa');
select is((select active from public.profiles where user_id = '00000000-0000-0000-0000-0000000000a4'), false, 'caixa ficou inativo');
select throws_ok($$select public.set_user_active('00000000-0000-0000-0000-0000000000a1', false)$$, 'P0001', 'nao_pode_desativar_a_si_mesmo', 'ninguem inativa a si mesmo');
select throws_ok($$select public.set_user_active('00000000-0000-0000-0000-0000000000b1', false)$$, 'P0001', 'usuario_nao_encontrado', 'nao enxerga usuario de outra loja');
select throws_ok($$select public.set_user_active('00000000-0000-0000-0000-0000000000a2', false)$$, 'P0001', 'gestor_nao_editavel', 'gestor nao e inativado por outro');

-- Usuario inativo perde tudo
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select is(public.current_store(), null, 'inativo nao tem loja ativa');
select is(public.has_permission('release_order'), false, 'inativo nao tem permissao nenhuma');

-- Vendedora nao gerencia usuarios
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.set_user_active('00000000-0000-0000-0000-0000000000a4', true)$$, 'P0001', 'sem_permissao', 'vendedora nao ativa ninguem');

-- Gestor reativa e inativa de novo; o codigo nunca e reaproveitado
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.set_user_active('00000000-0000-0000-0000-0000000000a4', true)$$, 'gestor reativa o caixa');
select is((select active from public.profiles where user_id = '00000000-0000-0000-0000-0000000000a4'), true, 'caixa voltou a ativo');
select lives_ok($$select public.set_user_active('00000000-0000-0000-0000-0000000000a4', false)$$, 'gestor inativa o caixa de novo');
reset role;
set local role service_role;
select is(public.create_profile('00000000-0000-0000-0000-0000000000a5', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Novo Usuario', 'seller', '11999990005'), 5, 'inativar nao libera o codigo (proximo e 5)');

-- Registro no log
reset role;
select is((select count(*)::int from public.audit_log where action = 'usuario_criado'), 3, 'criacoes ficam no log');
select is((select count(*)::int from public.audit_log where action = 'usuario_inativado'), 2, 'inativacoes ficam no log');

-- Dono da plataforma
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d0","role":"authenticated"}', true);
select is(public.is_owner(), true, 'dono e reconhecido');
select is(public.current_store(), null, 'dono nao tem loja');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is(public.is_owner(), false, 'usuario de loja nao e dono');
select throws_ok($$insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000a1')$$, '42501', null, 'usuario de loja nao vira dono');

select * from finish();
rollback;

-- Tarefa 3: permissões por pessoa, com padrões por nível e travas.
begin;
select plan(23);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@a.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'super@a.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@a.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'caixa@a.test'),
  ('00000000-0000-0000-0000-0000000000a5', 'super2@a.test'),
  ('00000000-0000-0000-0000-0000000000a6', 'vend2@a.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@b.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'vendedor@b.test');

insert into public.stores (id, cnpj, name) values
  ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A'),
  ('10000000-0000-0000-0000-00000000000b', '45997418000153', 'Loja B');

insert into public.profiles (user_id, store_id, name, role, user_code, permissions) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 'Gestor A', 'manager', 1, '{}'),
  ('00000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 'Super A', 'supervisor', 2, '{}'),
  ('00000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', 'Vendedor A', 'seller', 3, '{}'),
  ('00000000-0000-0000-0000-0000000000a4', '10000000-0000-0000-0000-00000000000a', 'Caixa A', 'cashier', 4, '{}'),
  ('00000000-0000-0000-0000-0000000000a5', '10000000-0000-0000-0000-00000000000a', 'Super2 A', 'supervisor', 5, '{"manage_users": true}'),
  ('00000000-0000-0000-0000-0000000000a6', '10000000-0000-0000-0000-00000000000a', 'Vendedor2 A', 'seller', 6, '{"manage_users": true}'),
  ('00000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-00000000000b', 'Gestor B', 'manager', 1, '{}'),
  ('00000000-0000-0000-0000-0000000000b2', '10000000-0000-0000-0000-00000000000b', 'Vendedor B', 'seller', 2, '{}');

set local role authenticated;

-- Padrões por nível
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select ok(public.has_permission('store_settings'), 'gestor tem configurações da loja');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select ok(public.has_permission('include_stock'), 'supervisor inclui estoque');
select ok(not public.has_permission('manage_products'), 'supervisor não cadastra produtos por padrão');
select ok(public.has_permission('manage_access'), 'supervisor gerencia o acesso (pausa, liberação, aparelhos) por padrão');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select ok(public.has_permission('place_order'), 'vendedor lança pedido');
select ok(not public.has_permission('release_order'), 'vendedor não libera pedido');
select ok(not public.has_permission('manage_access'), 'vendedor não gerencia o acesso');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select ok(public.has_permission('release_order'), 'caixa libera pedido');
select ok(not public.has_permission('place_order'), 'caixa não lança pedido');
select throws_ok($$select public.has_permission('voar')$$, 'P0001', 'permissao_invalida', 'chave desconhecida é erro');

-- Ajuste pelo gestor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.set_permission('00000000-0000-0000-0000-0000000000a2', 'manage_products', true)$$, 'gestor concede permissão ao supervisor');
select is((select count(*)::int from public.audit_log where action = 'permissao_alterada'), 1, 'a mudança fica no log');
select throws_ok($$select public.set_permission('00000000-0000-0000-0000-0000000000a1', 'reports', false)$$, 'P0001', 'nao_pode_alterar_a_propria_permissao', 'ninguém altera as próprias permissões');
select throws_ok($$select public.set_permission('00000000-0000-0000-0000-0000000000b2', 'place_order', false)$$, 'P0001', 'usuario_nao_encontrado', 'não alcança usuário de outra loja');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select ok(public.has_permission('manage_products'), 'supervisor passa a cadastrar produtos');
select throws_ok($$select public.set_permission('00000000-0000-0000-0000-0000000000a3', 'place_order', false)$$, 'P0001', 'sem_permissao', 'supervisor sem gerenciar usuários não altera permissões');

-- Travas do supervisor que recebeu "gerenciar usuários"
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
select throws_ok($$select public.set_permission('00000000-0000-0000-0000-0000000000a3', 'store_settings', true)$$, 'P0001', 'nao_pode_conceder_o_que_nao_tem', 'ninguém concede o que não tem');
select throws_ok($$select public.set_permission('00000000-0000-0000-0000-0000000000a1', 'reports', false)$$, 'P0001', 'gestor_nao_editavel', 'permissões do gestor não se alteram');
select throws_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a3', 'manager')$$, 'P0001', 'ninguem_vira_gestor', 'ninguém promove a gestor');

-- Vendedor com "gerenciar usuários" não promove ninguém a um nível mais forte que o dele
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a6","role":"authenticated"}', true);
select throws_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a4', 'supervisor')$$, 'P0001', 'nao_pode_conceder_o_que_nao_tem', 'não promove a nível com poderes que não tem');

-- Gestor muda o nível de um usuário e retira uma permissão
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.set_role('00000000-0000-0000-0000-0000000000a3', 'supervisor')$$, 'gestor muda vendedor para supervisor');

select lives_ok($$select public.set_permission('00000000-0000-0000-0000-0000000000a2', 'include_stock', false)$$, 'gestor retira permissão do supervisor');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select ok(not public.has_permission('include_stock'), 'supervisor perde a permissão retirada');

select * from finish();
rollback;

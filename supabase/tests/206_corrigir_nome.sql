-- Corrigir o nome de uma pessoa da loja (migracao 0032): so o gestor, com registro.
begin;
select plan(16);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@a.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'super@a.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@a.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'gestor2@a.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'vendedor@b.test');
insert into public.stores (id, cnpj, name) values
  ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A'),
  ('10000000-0000-0000-0000-00000000000b', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, phone, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', '11 90000-0000', '11 90000-0000', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 'Super A', '', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', 'Vendedor A', '', 'seller', 3),
  ('00000000-0000-0000-0000-0000000000a4', '10000000-0000-0000-0000-00000000000a', 'Gestor2 A', '', 'manager', 4),
  ('00000000-0000-0000-0000-0000000000b2', '10000000-0000-0000-0000-00000000000b', 'Vendedor B', '', 'seller', 2);

set local role anon;
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', 'X')$$, '42501', null, 'sem login nao chama a funcao');
reset role;
set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', 'Outro')$$, 'P0001', 'sem_permissao', 'supervisor nao corrige nome');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', 'Outro')$$, 'P0001', 'sem_permissao', 'vendedor nao corrige nem o proprio nome');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000b2', 'Invasor')$$, 'P0001', 'usuario_nao_encontrado', 'nao alcanca pessoa de outra loja');
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', '   ')$$, 'P0001', 'nome_invalido', 'nome vazio e recusado');
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', null)$$, 'P0001', 'nome_invalido', 'nome nulo e recusado');
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', '(11) 90000-0000')$$, 'P0001', 'nome_invalido', 'telefone no lugar do nome e recusado');
select throws_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', repeat('a', 81))$$, 'P0001', 'nome_invalido', 'nome com mais de 80 letras e recusado');
select lives_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a1', '  Ana Lima ')$$, 'gestor corrige o proprio nome');
select lives_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a3', 'Élio Sá')$$, 'gestor corrige o nome do vendedor');
select lives_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a4', 'Bia Reis')$$, 'gestor corrige o nome de outro gestor');
select lives_ok($$select public.rename_user('00000000-0000-0000-0000-0000000000a4', 'Bia Reis')$$, 'salvar o mesmo nome nao da erro');

reset role;
select is((select name || '|' || phone || '|' || role from public.profiles where user_id = '00000000-0000-0000-0000-0000000000a1'), 'Ana Lima|11 90000-0000|manager', 'muda so o nome, sem espacos nas pontas');
select is((select before ->> 'name' || '|' || (after ->> 'name') from public.audit_log where action = 'nome_alterado' and entity_id = '00000000-0000-0000-0000-0000000000a3' and user_id = '00000000-0000-0000-0000-0000000000a1'), 'Vendedor A|Élio Sá', 'o registro guarda antes, depois e autor');
select is((select count(*)::int from public.audit_log where action = 'nome_alterado'), 3, 'salvar o mesmo nome nao cria registro');
select is((select category || '|' || weight from public.log_action_info('nome_alterado')), 'pessoas|attention', 'entra em Pessoas e permissoes');

select * from finish();
rollback;

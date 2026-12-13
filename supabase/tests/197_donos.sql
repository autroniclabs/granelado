-- Dono pode adicionar e remover outros donos (R16). Só dono mexe nisso.
begin;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'dono1@plataforma.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'dono2@plataforma.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'gestor@loja.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'novo@plataforma.test');
insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000a1');
insert into public.stores (id, cnpj, name) values ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A');
insert into public.profiles (user_id, store_id, name, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', 'Gestor A', 'manager', 1);

set local role authenticated;

-- Quem não é dono não vê nem mexe
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select * from public.owner_list_owners()$$, 'P0001', 'sem_permissao', 'gestor não lista donos');
select throws_ok($$select public.owner_add_owner('novo@plataforma.test')$$, 'P0001', 'sem_permissao', 'gestor não adiciona dono');
select throws_ok($$select public.owner_remove_owner('00000000-0000-0000-0000-0000000000a1')$$, 'P0001', 'sem_permissao', 'gestor não remove dono');

-- Dono
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.owner_list_owners()), 1, 'a lista começa com 1 dono');
select throws_ok($$select public.owner_add_owner('naoexiste@x.test')$$, 'P0001', 'usuario_nao_encontrado', 'e-mail sem conta não vira dono');
select throws_ok($$select public.owner_add_owner('  ')$$, 'P0001', 'campos_obrigatorios', 'e-mail vazio é recusado');
select lives_ok($$select public.owner_add_owner('  NOVO@Plataforma.test ')$$, 'dono adiciona outro dono (e-mail normalizado)');
select throws_ok($$select public.owner_add_owner('novo@plataforma.test')$$, 'P0001', 'ja_e_dono', 'não duplica dono');
select is((select count(*)::int from public.owner_list_owners()), 2, 'agora são 2 donos');
select throws_ok($$select public.owner_remove_owner('00000000-0000-0000-0000-0000000000a1')$$, 'P0001', 'dono_nao_remove_a_si_mesmo', 'dono não remove a si mesmo');

-- O novo dono já funciona como dono
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
select is(public.is_owner(), true, 'o novo dono é reconhecido como dono');
select lives_ok($$select public.owner_remove_owner('00000000-0000-0000-0000-0000000000a1')$$, 'o novo dono remove o primeiro');

reset role;
select is((select count(*)::int from public.audit_log where action in ('dono_adicionado', 'dono_removido')), 2, 'adição e remoção ficam no log');

select * from finish();
rollback;

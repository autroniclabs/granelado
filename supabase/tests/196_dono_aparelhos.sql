-- Dono da plataforma e gestor: sem limite de aparelhos (desde a migração 0027, o gestor comum também não tem).
begin;
select plan(4);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'dono-gestor@x.test'),
  ('00000000-0000-0000-0000-0000000000f2', 'gestor@x.test');
insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000f1');
insert into public.stores (id, cnpj, name) values ('10000000-0000-0000-0000-0000000000f1', '11222333000181', 'Loja F');
insert into public.profiles (user_id, store_id, name, role, user_code) values
  ('00000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-0000000000f1', 'Dono Gestor', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000f2', '10000000-0000-0000-0000-0000000000f1', 'Gestor Comum', 'manager', 2);

-- Cada um com 2 aparelhos aprovados e o terceiro (código 33333333-...) pendente.
insert into public.user_devices (store_id, user_id, code_hash, label, status)
select '10000000-0000-0000-0000-0000000000f1', u, public.device_hash(c), 'aparelho', st
from (values
  ('00000000-0000-0000-0000-0000000000f1'::uuid, '11111111-1111-4111-8111-111111111111', 'approved'),
  ('00000000-0000-0000-0000-0000000000f1'::uuid, '22222222-2222-4222-8222-222222222222', 'approved'),
  ('00000000-0000-0000-0000-0000000000f1'::uuid, '33333333-3333-4333-8333-333333333333', 'pending'),
  ('00000000-0000-0000-0000-0000000000f2'::uuid, 'aaaaaaaa-1111-4111-8111-111111111111', 'approved'),
  ('00000000-0000-0000-0000-0000000000f2'::uuid, 'aaaaaaaa-2222-4222-8222-222222222222', 'approved'),
  ('00000000-0000-0000-0000-0000000000f2'::uuid, 'aaaaaaaa-3333-4333-8333-333333333333', 'pending')
) t(u, c, st);

set local role authenticated;

-- Gestor comum: também aprova o terceiro aparelho
select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000f2','role','authenticated','amr',json_build_array(json_build_object('method','otp','timestamp',extract(epoch from now())::bigint - 60)))::text, true);
select set_config('request.headers', '{"x-dispositivo":"aaaaaaaa-3333-4333-8333-333333333333"}', true);
select lives_ok($$select public.confirm_device_by_code()$$, 'gestor comum também aprova o terceiro aparelho');

-- Dono (também gestor): aprova o terceiro
select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000f1','role','authenticated','amr',json_build_array(json_build_object('method','otp','timestamp',extract(epoch from now())::bigint - 60)))::text, true);
select set_config('request.headers', '{"x-dispositivo":"33333333-3333-4333-8333-333333333333"}', true);
select lives_ok($$select public.confirm_device_by_code()$$, 'o dono aprova o terceiro aparelho');

-- Limite de pendentes: nenhum dos dois gestores tem
reset role;
insert into public.user_devices (store_id, user_id, code_hash, label, status)
select '10000000-0000-0000-0000-0000000000f1', u, public.device_hash(u::text || n), 'pendente', 'pending'
from (values ('00000000-0000-0000-0000-0000000000f1'::uuid), ('00000000-0000-0000-0000-0000000000f2'::uuid)) v(u), generate_series(1, 5) n;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-1111-4111-8111-111111111111"}', true);
select is(public.register_login('Novo'), 'pendente', 'gestor comum também registra aparelhos sem limite de pendentes');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Novo'), 'pendente', 'o dono registra mais aparelhos sem limite de pendentes');

select * from finish();
rollback;

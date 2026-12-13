-- Dono da plataforma: sem limite de aparelhos. Demais gestores: continuam com 2 aprovados.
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

-- Gestor comum: o terceiro aparelho continua barrado
select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000f2','role','authenticated','amr',json_build_array(json_build_object('method','otp','timestamp',extract(epoch from now())::bigint - 60)))::text, true);
select set_config('request.headers', '{"x-dispositivo":"aaaaaaaa-3333-4333-8333-333333333333"}', true);
select throws_ok($$select public.confirm_device_by_code()$$, 'P0001', 'limite_de_aparelhos', 'gestor comum continua com limite de 2 aparelhos');

-- Dono (também gestor): aprova o terceiro
select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000f1','role','authenticated','amr',json_build_array(json_build_object('method','otp','timestamp',extract(epoch from now())::bigint - 60)))::text, true);
select set_config('request.headers', '{"x-dispositivo":"33333333-3333-4333-8333-333333333333"}', true);
select lives_ok($$select public.confirm_device_by_code()$$, 'o dono aprova o terceiro aparelho');

-- Limite de pendentes: gestor comum para em 5; dono não
reset role;
insert into public.user_devices (store_id, user_id, code_hash, label, status)
select '10000000-0000-0000-0000-0000000000f1', u, public.device_hash(u::text || n), 'pendente', 'pending'
from (values ('00000000-0000-0000-0000-0000000000f1'::uuid), ('00000000-0000-0000-0000-0000000000f2'::uuid)) v(u), generate_series(1, 5) n;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.register_login('Novo')$$, 'P0001', 'muitos_aparelhos_pendentes', 'gestor comum para em 5 pendentes');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Novo'), 'pendente', 'o dono registra mais aparelhos sem limite de pendentes');

select * from finish();
rollback;

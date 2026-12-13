-- Gestor: sem limite de aparelhos (aprova os próprios por código de e-mail). Vendedor continua limitado.
begin;
select plan(4);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@x.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@x.test');
insert into public.stores (id, cnpj, name) values ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A');
insert into public.profiles (user_id, store_id, name, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 'Gestor', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', 'Vendedor', 'seller', 3);

insert into public.user_devices (store_id, user_id, code_hash, label, status)
select '10000000-0000-0000-0000-00000000000a', u, public.device_hash(c), 'aparelho', st
from (values
  ('00000000-0000-0000-0000-0000000000a1'::uuid, '11111111-1111-4111-8111-111111111111', 'approved'),
  ('00000000-0000-0000-0000-0000000000a1'::uuid, '22222222-2222-4222-8222-222222222222', 'approved'),
  ('00000000-0000-0000-0000-0000000000a1'::uuid, '33333333-3333-4333-8333-333333333333', 'pending')
) t(u, c, st);

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-0000000000a1','role','authenticated','amr',json_build_array(json_build_object('method','otp','timestamp',extract(epoch from now())::bigint - 60)))::text, true);
select set_config('request.headers', '{"x-dispositivo":"33333333-3333-4333-8333-333333333333"}', true);
select lives_ok($$select public.confirm_device_by_code()$$, 'o gestor aprova o terceiro aparelho por código de e-mail');

reset role;
insert into public.user_devices (store_id, user_id, code_hash, label, status)
select '10000000-0000-0000-0000-00000000000a', u, public.device_hash(u::text || n), 'pendente', 'pending'
from (values ('00000000-0000-0000-0000-0000000000a1'::uuid), ('00000000-0000-0000-0000-0000000000a3'::uuid)) v(u), generate_series(1, 5) n;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.register_login('Novo')$$, 'P0001', 'muitos_aparelhos_pendentes', 'vendedor para em 5 pendentes');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Novo'), 'pendente', 'o gestor registra mais aparelhos sem limite de pendentes');

reset role;
select is((select count(*)::int from public.user_devices where user_id = '00000000-0000-0000-0000-0000000000a1' and status = 'approved'), 3, 'o gestor ficou com 3 aparelhos aprovados');

select * from finish();
rollback;

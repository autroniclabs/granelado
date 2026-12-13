-- Supervisor: sem limite de aparelhos. Vendedor e caixa continuam com 2 aprovados e 5 pendentes.
begin;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@x.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'super@x.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@x.test');
insert into public.stores (id, cnpj, name) values ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A');
insert into public.profiles (user_id, store_id, name, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 'Gestor', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 'Super', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', 'Vendedor', 'seller', 3);

-- Supervisor e vendedor: 2 aprovados e o terceiro pendente
insert into public.user_devices (store_id, user_id, code_hash, label, status)
select '10000000-0000-0000-0000-00000000000a', u, public.device_hash(c), 'aparelho', st
from (values
  ('00000000-0000-0000-0000-0000000000a2'::uuid, '11111111-1111-4111-8111-111111111111', 'approved'),
  ('00000000-0000-0000-0000-0000000000a2'::uuid, '22222222-2222-4222-8222-222222222222', 'approved'),
  ('00000000-0000-0000-0000-0000000000a2'::uuid, '33333333-3333-4333-8333-333333333333', 'pending'),
  ('00000000-0000-0000-0000-0000000000a3'::uuid, 'aaaaaaaa-1111-4111-8111-111111111111', 'approved'),
  ('00000000-0000-0000-0000-0000000000a3'::uuid, 'aaaaaaaa-2222-4222-8222-222222222222', 'approved'),
  ('00000000-0000-0000-0000-0000000000a3'::uuid, 'aaaaaaaa-3333-4333-8333-333333333333', 'pending')
) t(u, c, st);

create function pg_temp.dev(p_user uuid, p_code text) returns uuid
language sql security definer as $$
  select id from public.user_devices where user_id = p_user and code_hash = public.device_hash(p_code)
$$;
grant execute on function pg_temp.dev(uuid, text) to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select throws_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a3', 'aaaaaaaa-3333-4333-8333-333333333333'), true)$$, 'P0001', 'limite_de_aparelhos', 'vendedor continua com limite de 2 aprovados');
select lives_ok($$select public.decide_device(pg_temp.dev('00000000-0000-0000-0000-0000000000a2', '33333333-3333-4333-8333-333333333333'), true)$$, 'o terceiro aparelho do supervisor é aprovado');

-- Limite de pendentes
reset role;
insert into public.user_devices (store_id, user_id, code_hash, label, status)
select '10000000-0000-0000-0000-00000000000a', u, public.device_hash(u::text || n), 'pendente', 'pending'
from (values ('00000000-0000-0000-0000-0000000000a2'::uuid), ('00000000-0000-0000-0000-0000000000a3'::uuid)) v(u), generate_series(1, 5) n;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-1111-4111-8111-111111111111"}', true);
select throws_ok($$select public.register_login('Novo')$$, 'P0001', 'muitos_aparelhos_pendentes', 'vendedor para em 5 pendentes');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_config('request.headers', '{"x-dispositivo":"bbbbbbbb-2222-4222-8222-222222222222"}', true);
select is(public.register_login('Novo'), 'pendente', 'o supervisor registra mais aparelhos sem limite de pendentes');

reset role;
select is((select count(*)::int from public.user_devices where user_id = '00000000-0000-0000-0000-0000000000a2' and status = 'approved'), 3, 'o supervisor ficou com 3 aparelhos aprovados');
select is((select count(*)::int from public.user_devices where user_id = '00000000-0000-0000-0000-0000000000a3' and status = 'approved'), 2, 'o vendedor continua com 2 aprovados');

select * from finish();
rollback;

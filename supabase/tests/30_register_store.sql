-- Tarefa 4: validação de CNPJ no banco e cadastro da loja (R5, R14).
begin;
select plan(25);

-- Validação do CNPJ (mesma regra do TypeScript)
select ok(public.is_valid_cnpj('11.222.333/0001-81'), 'CNPJ numérico com pontuação é válido');
select ok(public.is_valid_cnpj('45997418000153'), 'CNPJ numérico sem pontuação é válido');
select ok(public.is_valid_cnpj('12.abc.345/01de-35'), 'CNPJ alfanumérico (exemplo da Receita) é válido');
select ok(not public.is_valid_cnpj('11222333000182'), 'verificador errado é inválido');
select ok(not public.is_valid_cnpj('11111111111111'), 'todos iguais é inválido');
select ok(not public.is_valid_cnpj('1122233300018'), 'tamanho errado é inválido');
select ok(not public.is_valid_cnpj(null), 'nulo é inválido');

-- Usuários que acabaram de validar (ou não) o e-mail por código
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000c1', 'novo1@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000c2', 'novo2@loja.test', now()),
  ('00000000-0000-0000-0000-0000000000c3', 'sem-codigo@loja.test', null),
  ('00000000-0000-0000-0000-0000000000c4', 'novo4@loja.test', now());

-- Cadastro fechado (padrão): quem tem e-mail confirmado ainda assim não cria loja
select is(public.signup_open(), false, 'o cadastro público vem fechado');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select throws_ok($$select public.register_store('11222333000181','Loja Um','Maria','11999990001',true)$$, 'P0001', 'cadastro_fechado', 'com o cadastro fechado ninguém cria loja');
reset role;
update public.platform_settings set value = 'true'::jsonb where key = 'signup_open';
set local role authenticated;

-- Sem código de e-mail confirmado não cadastra
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
select throws_ok($$select public.register_store('11222333000181','Loja Um','Maria','11999990001',true)$$, 'P0001', 'email_nao_confirmado', 'exige e-mail confirmado');

-- Cadastro válido
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select throws_ok($$select public.register_store('11222333000181','Loja Um','Maria','11999990001',false)$$, 'P0001', 'aceite_dos_termos_obrigatorio', 'exige aceite dos termos');
select throws_ok($$select public.register_store('11222333000182','Loja Um','Maria','11999990001',true)$$, 'P0001', 'cnpj_invalido', 'recusa CNPJ inválido');
select throws_ok($$select public.register_store('11222333000181',' ','Maria','11999990001',true)$$, 'P0001', 'campos_obrigatorios', 'recusa nome da empresa vazio');
select lives_ok($$select public.register_store('11.222.333/0001-81','Loja Um','Maria Souza','11999990001',true)$$, 'cadastra loja com CNPJ válido');
select is((select cnpj from public.stores), '11222333000181', 'CNPJ fica guardado sem pontuação');
select is((select user_code from public.profiles where user_id = '00000000-0000-0000-0000-0000000000c1'), 1, 'o responsável é o usuário 1');
select is((select role::text from public.profiles where user_id = '00000000-0000-0000-0000-0000000000c1'), 'manager', 'o responsável vira gestor');
select ok((select access_until from public.stores) between now() + interval '20 days 23 hours' and now() + interval '21 days', 'o teste dura 21 dias');
select throws_ok($$select public.register_store('11222333000181','Outra','Joana','11999990002',true)$$, 'P0001', 'usuario_ja_tem_loja', 'quem já tem loja não cadastra outra');

-- Outro usuário tentando o mesmo CNPJ, e um CNPJ alfanumérico em minúsculas
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', true);
select throws_ok($$select public.register_store('11.222.333/0001-81','Outra','Joana','11999990002',true)$$, 'P0001', 'cnpj_ja_cadastrado', 'não aceita CNPJ repetido');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c4","role":"authenticated"}', true);
select lives_ok($$select public.register_store('12.abc.345/01de-35','Loja Alfa','Carlos','11999990004',true)$$, 'cadastra loja com CNPJ alfanumérico em minúsculas');
select is((select cnpj from public.stores where name = 'Loja Alfa'), '12ABC34501DE35', 'letras ficam em maiúsculas');

reset role;
select is((select count(*)::int from public.audit_log where action = 'loja_criada'), 2, 'cada cadastro fica no log');
set local role anon;
select throws_ok($$select public.register_store('45997418000153','X','Y','1',true)$$, '42501', null, 'visitante sem login não cadastra');
reset role;
set local role authenticated;
select throws_ok($$select public.create_store_for_user('45997418000153','X','Y','1',true)$$, '42501', null, 'o miolo do cadastro não é chamável de fora');

select * from finish();
rollback;

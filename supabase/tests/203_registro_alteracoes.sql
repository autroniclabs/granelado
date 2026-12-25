-- Registro de alterações: change_log e change_log_summary (permissão, nível, categorias e filtros).
begin;
select plan(38);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'gestor@a.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'super@a.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'vendedor@a.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'caixa@a.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'gestor@b.test');
insert into public.stores (id, cnpj, name) values
  ('10000000-0000-0000-0000-00000000000a', '11222333000181', 'Loja A'),
  ('10000000-0000-0000-0000-00000000000b', '45997418000153', 'Loja B');
insert into public.profiles (user_id, store_id, name, role, user_code) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 'Gestor A', 'manager', 1),
  ('00000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 'Super A', 'supervisor', 2),
  ('00000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', 'Vendedor A', 'seller', 3),
  ('00000000-0000-0000-0000-0000000000a4', '10000000-0000-0000-0000-00000000000a', 'Caixa A', 'cashier', 4),
  ('00000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-00000000000b', 'Gestor B', 'manager', 1);
insert into public.user_devices (id, store_id, user_id, code_hash, status) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3', 'h1', 'approved'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'h2', 'approved');

-- Cópia da tabela do design: ação, categoria e peso.
create temp table esperado (action text, category text, weight text);
insert into esperado
select a, 'estoque', 'attention' from unnest(array['baixa','grupo_excluido','etiqueta_substituida','reimpressao','etiqueta_invalida','aviso_grupo_aberto_ignorado']) a
union all select 'grupo_incluido', 'estoque', 'routine'
union all select a, 'pedidos', 'attention' from unnest(array['pedido_cancelado','pedido_estornado']) a
union all select a, 'pedidos', 'routine' from unnest(array['pedido_lancado','pedido_liberado']) a
union all select a, 'acessos', 'attention' from unnest(array['aparelho_novo','aparelho_aprovado','aparelho_recusado','aparelho_revogado','sessao_derrubada','acesso_negado','acesso_pausado','acesso_liberado','liberacao_temporaria','liberacao_cancelada']) a
union all select 'aparelho_registrado', 'acessos', 'routine'
union all select a, 'pessoas', 'attention' from unnest(array['usuario_criado','permissao_alterada','nivel_alterado','convite_aceito','usuario_ativado','usuario_inativado','gestor_nomeado','gestor_excluido','gestor_saiu']) a
union all select a, 'configuracao', 'attention' from unnest(array['produto_criado','produto_alterado','sku_alterado','expediente_alterado','escala_alterada','fuso_alterado']) a
union all select a, 'auditoria', 'routine' from unnest(array['auditoria_aberta','auditoria_encerrada','consistencia_verificada']) a
union all select 'acao_nova', 'outras', 'attention';
grant select on esperado to authenticated;

-- Uma linha de cada ação, hoje, na loja A, feita pelo gestor. Nas de acesso, a pessoa afetada é o vendedor.
insert into public.audit_log (store_id, user_id, action, entity, entity_id)
select '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', action,
       case when category <> 'acessos' then null
            when action like 'aparelho%' or action = 'sessao_derrubada' then 'user_devices'
            else 'profiles' end,
       case when category <> 'acessos' then null
            when action like 'aparelho%' or action = 'sessao_derrubada' then '20000000-0000-0000-0000-000000000001'
            else '00000000-0000-0000-0000-0000000000a3' end
  from esperado;

insert into public.audit_log (store_id, user_id, action, entity, entity_id, after) values
  -- acesso de gente que o supervisor não pode ver, ou que não dá para identificar
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'aparelho_aprovado', 'user_devices', '20000000-0000-0000-0000-000000000002', '{"t":"aparelho_gestor"}'),
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'acesso_pausado', 'profiles', '00000000-0000-0000-0000-0000000000a2', '{"t":"pausa_supervisor"}'),
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'acesso_liberado', null, null, '{"t":"sem_pessoa"}'),
  -- caixa afetada: o supervisor vê
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'acesso_pausado', 'profiles', '00000000-0000-0000-0000-0000000000a4', '{"t":"pausa_caixa","reason":"foi ao banco"}');
insert into public.audit_log (store_id, user_id, action, entity, entity_id, after, created_at) values
  -- 10/01 às 23h no fuso da loja (já é 11/01 em UTC)
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3', 'baixa', 'groups', 'antiga-1', '{"reason":"sobra"}', '2026-01-11 02:00+00'),
  ('10000000-0000-0000-0000-00000000000a', null, 'acesso_negado', 'profiles', '00000000-0000-0000-0000-0000000000a3', '{"motivo":"fora_do_horario"}', '2026-01-11 02:00+00'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'baixa', 'groups', 'loja-b', null, now()),
  (null, null, 'dono_adicionado', 'platform_owners', 'plataforma', null, now());

create function pg_temp.hoje() returns date language sql stable as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

set local role authenticated;

-- Gestor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_eq(
  $$select action, category, weight from public.change_log('2026-01-01', pg_temp.hoje(), null, null, true)$$,
  $$select action, category, weight from esperado$$,
  'cada acao tem a categoria e o peso do design');
select is((select count(*)::int from public.change_log('2026-01-01', pg_temp.hoje(), null, null, true)),
  (select count(*)::int from esperado) + 6, 'gestor ve tudo da loja A, nada da loja B nem da plataforma');
select is((select count(*)::int from public.change_log('2026-01-01', pg_temp.hoje(), null, null, true)
            where entity_id in ('loja-b', 'plataforma')), 0, 'loja B e linhas sem loja nunca aparecem');
select is((select count(*)::int from public.change_log('2026-01-01', pg_temp.hoje()) where action = 'grupo_incluido'),
  0, 'sem rotina, grupo_incluido nao aparece');
select is((select count(*)::int from public.change_log('2026-01-01', pg_temp.hoje(), null, null, true) where action = 'grupo_incluido'),
  1, 'com rotina, grupo_incluido aparece');
select set_eq(
  $$select distinct category from public.change_log('2026-01-01', pg_temp.hoje(), null, 'estoque', true)$$,
  $$values ('estoque')$$, 'filtro de categoria');
select is((select count(*)::int from public.change_log('2026-01-01', pg_temp.hoje(), 3, null, true)), 1, 'filtro por codigo de usuario');
select is((select user_label from public.change_log('2026-01-01', pg_temp.hoje(), 3)), '0003 - Vendedor A', 'usuario no formato codigo - nome');
select is((select count(*)::int from public.change_log('2026-01-01', pg_temp.hoje(), 999, null, true)), 0, 'usuario inexistente nao traz nada');
select is((select reason from public.change_log('2026-01-10', '2026-01-10') where action = 'baixa'), 'sobra', 'motivo vem de reason');
select is((select reason from public.change_log('2026-01-10', '2026-01-10') where action = 'acesso_negado'), 'fora_do_horario', 'motivo vem de motivo');
select is((select reason from public.change_log(pg_temp.hoje(), pg_temp.hoje()) where action = 'reimpressao'), null, 'sem motivo fica nulo');
select is((select count(*)::int from public.change_log('2026-01-10', '2026-01-10', null, null, true)), 2, 'datas no fuso da loja, inclusivas');
select is((select count(*)::int from public.change_log('2026-01-11', '2026-01-11', null, null, true)), 0, 'o dia em UTC nao conta');
select results_eq(
  $$select id from public.change_log('2026-01-01', pg_temp.hoje(), null, null, true)$$,
  $$select id from public.change_log('2026-01-01', pg_temp.hoje(), null, null, true) order by created_at desc, id desc$$,
  'mais recente primeiro, desempate por id');
select throws_ok($$select * from public.change_log(null, pg_temp.hoje())$$, 'P0001', 'periodo_obrigatorio', 'periodo vazio e recusado');
select throws_ok($$select * from public.change_log('2026-02-01', '2026-01-01')$$, 'P0001', 'periodo_invalido', 'periodo invertido e recusado');
select lives_ok($$select * from public.change_log('0001-01-01', '9999-12-31', null, null, true)$$, 'periodo gigante nao quebra');
select set_eq(
  $$select action, total from public.change_log_summary()$$,
  $$select action, count(*) from public.change_log(pg_temp.hoje(), pg_temp.hoje()) group by action$$,
  'resumo de hoje: so atencao, mesma visibilidade');
select is((select total::int from public.change_log_summary() where action = 'baixa'), 1, 'o resumo nao conta outro dia nem outra loja');
select is((select total::int from public.change_log_summary('2026-01-10') where action = 'baixa'), 1, 'resumo de um dia escolhido');

-- Supervisor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select set_eq(
  $$select action from public.change_log(pg_temp.hoje(), pg_temp.hoje(), null, null, true)$$,
  $$select action from esperado where category in ('estoque', 'pedidos', 'acessos', 'auditoria')$$,
  'supervisor nao ve pessoas, configuracao nem outras');
select is((select count(*)::int from public.change_log(pg_temp.hoje(), pg_temp.hoje(), null, null, true)
            where after ->> 't' in ('aparelho_gestor', 'pausa_supervisor', 'sem_pessoa')), 0,
  'supervisor nao ve acesso de gestor, de supervisor nem sem pessoa');
select is((select count(*)::int from public.change_log(pg_temp.hoje(), pg_temp.hoje(), null, 'acessos', true)
            where action = 'aparelho_aprovado' or after ->> 't' = 'pausa_caixa'), 2,
  'supervisor ve o aparelho do vendedor e a pausa da caixa');
select is((select count(*)::int from public.change_log_summary()
            where action in ('permissao_alterada', 'fuso_alterado', 'acao_nova')), 0, 'o resumo do supervisor tambem filtra');
select is((select total::int from public.change_log_summary() where action = 'aparelho_aprovado'), 1, 'o resumo do supervisor nao conta o aparelho do gestor');

-- Vendedor (sem a permissão audit)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select throws_ok($$select * from public.change_log(pg_temp.hoje(), pg_temp.hoje())$$, 'P0001', 'sem_permissao', 'vendedor nao le o registro');
select throws_ok($$select * from public.change_log_summary()$$, 'P0001', 'sem_permissao', 'vendedor nao le o resumo');

-- Vendedor que recebeu a permissão audit: mesma visão restrita do supervisor
reset role;
update public.profiles set permissions = '{"audit": true}' where user_id = '00000000-0000-0000-0000-0000000000a3';
set local role authenticated;
select set_eq(
  $$select action from public.change_log(pg_temp.hoje(), pg_temp.hoje(), null, null, true)$$,
  $$select action from esperado where category in ('estoque', 'pedidos', 'acessos', 'auditoria')$$,
  'vendedor com audit ve so o que o supervisor ve');
select is((select count(*)::int from public.change_log(pg_temp.hoje(), pg_temp.hoje(), null, null, true)
            where after ->> 't' in ('aparelho_gestor', 'pausa_supervisor', 'sem_pessoa')), 0,
  'vendedor com audit nao ve acesso de gestor, de supervisor nem sem pessoa');

-- Leitura direta da tabela (por fora das telas): só o gestor da loja e o dono da plataforma
select is((select count(*)::int from public.audit_log), 0, 'vendedor com audit nao le a tabela direto');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select count(*)::int from public.audit_log), 0, 'supervisor nao le a tabela direto');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select set_eq($$select distinct store_id from public.audit_log$$,
  $$values ('10000000-0000-0000-0000-00000000000a'::uuid)$$, 'gestor le direto so a propria loja');
reset role;
update public.profiles set active = false where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select is((select count(*)::int from public.audit_log), 0, 'gestor inativo nao le direto');
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'dono@plataforma.test');
insert into public.platform_owners (user_id) values ('00000000-0000-0000-0000-0000000000c1');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select is((select count(*)::int from public.audit_log where entity_id in ('loja-b', 'plataforma')), 2,
  'dono da plataforma le todas as lojas');

-- O registro não se altera nem se apaga
select throws_ok($$update public.audit_log set action = 'x'$$, '42501', null, 'UPDATE negado');
select throws_ok($$delete from public.audit_log$$, '42501', null, 'DELETE negado');
select throws_ok($$select * from public.log_action_info('baixa')$$, '42501', null, 'o mapa de acoes e interno');

select * from finish();
rollback;

-- Teste de fumaça do banco: confirma que o pgTAP funciona.
begin;
select plan(1);
select ok(true, 'pgTAP está funcionando');
select * from finish();
rollback;

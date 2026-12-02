begin;
create extension if not exists pgtap with schema extensions;
select plan(3);
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');
select is((select count(*)::int from public.categories where user_id = '00000000-0000-0000-0000-00000000000a'), 29, 'seed crea 29 categorías');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
select is((select count(*)::int from public.wallets), 1, 'A solo ve su cartera');
select throws_ok($$ insert into public.wallets (user_id, name) values ('00000000-0000-0000-0000-00000000000b', 'hack') $$, '42501');
select * from finish();
rollback;

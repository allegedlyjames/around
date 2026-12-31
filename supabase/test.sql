/* Security tests. Run on a throwaway database only: it creates and deletes accounts. */
\set ON_ERROR_STOP 1
begin;
create schema t;
create function t.ok(what text, yes boolean) returns void language plpgsql as $$ begin if yes is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok  %', what; end $$;
create function t.fails(what text, stmt text) returns void language plpgsql as $$ begin
  begin execute stmt; exception when others then raise notice 'ok  % (%)', what, sqlerrm; return; end;
  raise exception 'FAILED, was allowed: %', what; end $$;
create function t.be(who text) returns void language sql as $$ select set_config('request.jwt.claim.sub', who, true) $$;
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','a@test','{"adult":"true"}'),('00000000-0000-0000-0000-00000000000b','b@test','{"adult":true}'),('00000000-0000-0000-0000-00000000000c','c@test','{}');
select t.ok('a profile is made for each new login', (select count(*) = 3 from public.profiles));
grant usage on schema t to anon, authenticated; grant execute on all functions in schema t to anon, authenticated;

set local role anon;
select t.ok('visitors can read places', (select count(*) > 30 from public.places));
select t.fails('visitor reads profiles', 'select * from public.profiles');
select t.fails('visitor reads check-ins', 'select * from public.checkins');
select t.fails('visitor calls my_state', 'select public.my_state()');
select t.fails('visitor checks in', $$select public.check_in('kerris','private','')$$);
select t.fails('visitor edits places', $$update public.places set name = 'x'$$);

set local role authenticated;
select t.be('');
select t.fails('signed-in role without a user', 'select public.my_state()');
select t.be('00000000-0000-0000-0000-00000000000c');
select t.fails('profile without confirming age', $$select public.save_profile('cara','Cara','',1)$$);
select public.save_profile('cara','Cara','',1,true);
select t.be('00000000-0000-0000-0000-00000000000b');
select public.save_profile('bobby','Bo','secret bio',2);
select t.be('00000000-0000-0000-0000-00000000000a');
select t.fails('check in before a profile exists', $$select public.check_in('kerris','private','')$$);
select t.fails('taken username', $$select public.save_profile('BOBBY','A','',1)$$);
select t.fails('bad username', $$select public.save_profile('a b; drop table','A','',1)$$);
select public.save_profile('ann','Ann','',1);
select t.ok('onboarding starts unfinished', not (public.my_state() -> 'profile' ->> 'onboarded')::boolean);
select public.finish_onboarding();
select t.ok('onboarding is saved', (public.my_state() -> 'profile' ->> 'onboarded')::boolean);

select t.fails('insert own points', $$insert into public.point_transactions (user_id, action, points) values (auth.uid(), 'x', 9999)$$);
select t.fails('insert own badge', $$insert into public.user_badges (user_id, badge_id) values (auth.uid(), 'legend')$$);
select t.fails('insert check-in directly', $$insert into public.checkins (user_id, place_id) values (auth.uid(), 'kerris')$$);
select t.fails('befriend without consent', $$insert into public.friendships values (auth.uid(), '00000000-0000-0000-0000-00000000000b')$$);
select t.fails('change point values', 'update public.point_rules set points = 1000');
select t.fails('edit own profile row', $$update public.profiles set onboarded_at = null$$);
select t.fails('read reports', 'select * from public.reports');
select t.fails('read the visit log', 'select * from private.visits');
select t.fails('call an internal helper', $$select private.card('00000000-0000-0000-0000-00000000000b')$$);
select t.ok('only own profile is readable', (select count(*) = 1 from public.profiles));

create temp table r as select public.check_in('kerris','private','my secret') as v;
select t.ok('first check-in earns 25', (select (v ->> 'points')::int = 25 from r));
select t.ok('first badge awarded', (select v -> 'badges' ? 'first' from r));
select t.fails('repeat within the hour', $$select public.check_in('kerris','private','')$$);
select t.fails('unknown place', $$select public.check_in('nowhere','private','')$$);
select t.fails('unknown audience', $$select public.check_in('bloom','public','')$$);
select t.fails('long caption', $$select public.check_in('bloom','private', repeat('x', 141))$$);
select public.check_in('bloom','friends','hello friends');
select public.delete_check_in((select id from public.checkins where place_id = 'kerris'));
select t.fails('deleting does not reset the cooldown', $$select public.check_in('kerris','private','')$$);
select public.check_in('lions','private','only me');

select public.send_friend_request('bobby');
select public.send_friend_request('nobody_here');
select t.fails('accepting a request I sent', $$select public.answer_friend_request('00000000-0000-0000-0000-00000000000b', true)$$);
select t.be('00000000-0000-0000-0000-00000000000b');
select t.ok('no check-ins visible before friendship', (select count(*) = 0 from public.checkins) and jsonb_array_length(public.my_state() -> 'theirs') = 0);
select t.ok('request arrives', jsonb_array_length(public.my_state() -> 'incoming') = 1);
select public.answer_friend_request('00000000-0000-0000-0000-00000000000a', true);
select t.ok('friend sees the shared check-in only', (select array_agg(place_id) = '{bloom}' from public.checkins) and jsonb_array_length(public.my_state() -> 'theirs') = 1);
select t.ok('private words never reach a friend', public.my_state()::text not like '%only me%');
select public.delete_check_in((select id from public.checkins limit 1));
select t.ok('cannot delete a friend''s check-in', (select count(*) = 1 from public.checkins));
select t.be('00000000-0000-0000-0000-00000000000c');
select t.ok('a stranger sees nothing', (select count(*) = 0 from public.checkins) and (select count(*) = 0 from public.friendships) and jsonb_array_length(public.my_state() -> 'theirs') = 0);
select t.ok('saves are private', (select count(*) = 0 from public.saved_places));

select t.be('00000000-0000-0000-0000-00000000000b');
select public.report_person('00000000-0000-0000-0000-00000000000a', 'test report');
select public.set_blocked('00000000-0000-0000-0000-00000000000a', true);
select t.ok('blocking ends the friendship', (select count(*) = 0 from public.checkins) and jsonb_array_length(public.my_state() -> 'friends') = 0);
select t.be('00000000-0000-0000-0000-00000000000a');
select public.send_friend_request('bobby');
select t.ok('a blocked person''s request goes nowhere', (select count(*) = 0 from public.friend_requests));
select t.ok('and they are not told they are blocked', public.my_state()::text not like '%00000000000b%');
select t.ok('export holds my data only', public.export_my_data()::text like '%a@test%' and public.export_my_data()::text not like '%b@test%');

do $$ begin for i in 1..30 loop begin perform public.check_in((select id from public.places order by id offset i limit 1), 'private', ''); exception when others then null; end; end loop; end $$;
select t.ok('daily limits hold', (select count(*) <= 20 from public.checkins) and (select count(*) = 10 from public.point_transactions));
select public.delete_my_account();
reset role;
select t.ok('deleting the account removes everything', not exists (select 1 from auth.users where email = 'a@test') and not exists (select 1 from public.checkins where user_id = '00000000-0000-0000-0000-00000000000a') and not exists (select 1 from private.visits where user_id = '00000000-0000-0000-0000-00000000000a') and (select count(*) = 2 from auth.users));
select t.ok('the report about them is kept without their name', (select count(*) = 1 from public.reports where reported is null));
select t.ok('row security is on everywhere', not exists (select 1 from pg_tables where schemaname in ('public','private') and not rowsecurity));
rollback;

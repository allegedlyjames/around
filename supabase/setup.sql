/*
  around: database, version 1. Paste into Supabase > SQL Editor > Run.
  Safe to run again: it does not remove anyone's data.

  Rule of the house: the app can only READ tables, and only the rows the policies allow.
  Every change goes through a function below that checks who is asking.
*/
create schema if not exists private;
revoke all on schema private from public;

-- People ------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text check (char_length(display_name) between 1 and 24),
  bio text not null default '' check (char_length(bio) <= 80),
  look smallint not null default 6 check (look between 0 and 7),
  adult_confirmed_at timestamptz,
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

-- Places --------------------------------------------------------------------
create table if not exists public.places (
  id text primary key,
  name text not null,
  category text not null check (category in ('food', 'outdoors', 'shopping', 'recreation', 'culture', 'stay')),
  lat double precision not null check (lat between 53.9 and 54.5),
  lon double precision not null check (lon between -114.5 and -113.2),
  check_ins_allowed boolean not null default true,
  source text not null,
  status text not null check (status in ('official', 'mapped', 'listed')),
  checked_on date not null
);

create table if not exists public.saved_places (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null references public.places (id),
  audience text not null default 'private' check (audience in ('friends', 'private')),
  caption text not null default '' check (char_length(caption) <= 140),
  created_at timestamptz not null default now()
);
create index if not exists checkins_user on public.checkins (user_id, created_at desc);
create index if not exists checkins_place on public.checkins (place_id, created_at desc);

-- Friends and safety ---------------------------------------------------------
create table if not exists public.friendships (
  a uuid not null references public.profiles (id) on delete cascade,
  b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists friendships_b on public.friendships (b);

create table if not exists public.friend_requests (
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
create index if not exists friend_requests_to on public.friend_requests (to_id);

create table if not exists public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid references public.profiles (id) on delete set null,
  reported uuid references public.profiles (id) on delete set null,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'reviewing', 'closed')),
  created_at timestamptz not null default now()
);

-- Points and badges ------------------------------------------------------------
create table if not exists public.point_rules (action text primary key, points int not null);
insert into public.point_rules values ('first_check_in', 25), ('repeat_check_in', 5) on conflict do nothing;

create table if not exists public.point_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  place_id text,
  points int not null,
  created_at timestamptz not null default now()
);
create index if not exists points_user on public.point_transactions (user_id, created_at desc);

create table if not exists public.badges (id text primary key, rule jsonb not null, target int not null check (target > 0));
create table if not exists public.user_badges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id text not null references public.badges (id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

-- A visit log for cooldowns. Unlike check-ins it is never shown, and it outlives a removed check-in.
create table if not exists private.visits (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null,
  at timestamptz not null default now()
);
create index if not exists visits_user on private.visits (user_id, at desc);

-- Helpers ------------------------------------------------------------------------
create or replace function private.me() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  return auth.uid();
end $$;

create or replace function private.are_friends(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships where a = least(x, y) and b = greatest(x, y));
$$;

create or replace function private.is_blocked(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker = x and blocked = y) or (blocker = y and blocked = x));
$$;

create or replace function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, adult_confirmed_at)
  values (new.id, case when new.raw_user_meta_data ->> 'adult' = 'true' then now() end)
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists around_new_user on auth.users;
create trigger around_new_user after insert on auth.users for each row execute function private.new_user();

-- Row security: who can read what ------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.places enable row level security;
alter table public.saved_places enable row level security;
alter table public.checkins enable row level security;
alter table public.friendships enable row level security;
alter table public.friend_requests enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.point_rules enable row level security;
alter table public.point_transactions enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table private.visits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.places, public.badges, public.point_rules to anon, authenticated;
grant select on public.profiles, public.saved_places, public.checkins, public.friendships, public.friend_requests, public.blocks, public.point_transactions, public.user_badges to authenticated;

do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and policyname like 'around: %' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;
create policy "around: places are public" on public.places for select using (true);
create policy "around: badges are public" on public.badges for select using (true);
create policy "around: point rules are public" on public.point_rules for select using (true);
create policy "around: own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "around: own saved places" on public.saved_places for select to authenticated using (user_id = (select auth.uid()));
create policy "around: own or friends' shared check-ins" on public.checkins for select to authenticated
  using (user_id = (select auth.uid()) or (audience = 'friends' and private.are_friends((select auth.uid()), user_id)));
create policy "around: own friendships" on public.friendships for select to authenticated using ((select auth.uid()) in (a, b));
create policy "around: own requests" on public.friend_requests for select to authenticated using ((select auth.uid()) in (from_id, to_id));
create policy "around: own blocks" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
create policy "around: own points" on public.point_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy "around: own badges" on public.user_badges for select to authenticated using (user_id = (select auth.uid()));

-- What the app can ask for --------------------------------------------------------------
create or replace function private.card(who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'username', username, 'name', display_name, 'bio', bio, 'look', look) from public.profiles where id = who;
$$;

/** Everything one person needs to use the app, and nothing about anyone else that they may not see. */
create or replace function public.my_state() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  insert into public.profiles (id) values (me) on conflict do nothing;
  return jsonb_build_object(
    'profile', (select private.card(me) || jsonb_build_object('onboarded', onboarded_at is not null, 'adult', adult_confirmed_at is not null, 'joined', created_at) from public.profiles where id = me),
    'saved', (select coalesce(jsonb_agg(place_id order by created_at desc), '[]') from public.saved_places where user_id = me),
    'friends', (select coalesce(jsonb_agg(private.card(case when a = me then b else a end)), '[]') from public.friendships where me in (a, b)),
    'incoming', (select coalesce(jsonb_agg(private.card(from_id) order by created_at desc), '[]') from public.friend_requests where to_id = me),
    'blocked', (select coalesce(jsonb_agg(private.card(blocked)), '[]') from public.blocks where blocker = me),
    'points', (select coalesce(sum(points), 0) from public.point_transactions where user_id = me),
    'badges', (select coalesce(jsonb_object_agg(badge_id, earned_at), '{}') from public.user_badges where user_id = me),
    'mine', (select coalesce(jsonb_agg(to_jsonb(c) order by c.created_at desc), '[]') from (select id, user_id, place_id, audience, caption, created_at from public.checkins where user_id = me order by created_at desc limit 500) c),
    'theirs', (select coalesce(jsonb_agg(to_jsonb(c) order by c.created_at desc), '[]') from (select id, user_id, place_id, audience, caption, created_at from public.checkins where user_id <> me and audience = 'friends' and private.are_friends(me, user_id) and created_at > now() - interval '30 days' order by created_at desc limit 200) c)
  );
end $$;

create or replace function public.save_profile(new_username text, new_name text, new_bio text, new_look int, adult boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); u text := lower(trim(new_username)); n text := trim(new_name);
begin
  if u !~ '^[a-z0-9_]{3,20}$' then raise exception 'Usernames are 3 to 20 letters, numbers or underscores.' using errcode = 'P0001'; end if;
  if char_length(n) not between 1 and 24 then raise exception 'Enter a name of up to 24 characters.' using errcode = 'P0001'; end if;
  if char_length(trim(new_bio)) > 80 then raise exception 'Keep your bio to 80 characters.' using errcode = 'P0001'; end if;
  if not adult and not exists (select 1 from public.profiles where id = me and adult_confirmed_at is not null) then
    raise exception 'You need to be 18 or older to use around.' using errcode = 'P0001';
  end if;
  insert into public.profiles (id) values (me) on conflict do nothing;
  update public.profiles set username = u, display_name = n, bio = trim(new_bio), look = greatest(0, least(7, new_look)), adult_confirmed_at = coalesce(adult_confirmed_at, now()) where id = me;
exception when unique_violation then raise exception 'That username is taken.' using errcode = 'P0001';
end $$;

create or replace function public.finish_onboarding() returns void language sql security definer set search_path = '' as $$
  update public.profiles set onboarded_at = coalesce(onboarded_at, now()) where id = private.me();
$$;

create or replace function public.set_saved(place text, keep boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if keep then insert into public.saved_places (user_id, place_id) values (private.me(), place) on conflict do nothing;
  else delete from public.saved_places where user_id = private.me() and place_id = place; end if;
end $$;

/** How far someone is towards a badge, counted only from check-ins the server accepted. */
create or replace function private.badge_value(who uuid, rule jsonb) returns int language sql stable security definer set search_path = '' as $$
  with v as (select c.id, c.place_id, p.category, c.created_at at time zone 'America/Edmonton' as t, c.created_at from public.checkins c join public.places p on p.id = c.place_id where c.user_id = who)
  select coalesce(case rule ->> 'kind'
    when 'checkins' then (select count(*) from v)
    when 'places' then (select count(distinct place_id) from v where category = rule ->> 'category')
    when 'same_place' then (select max(n) from (select count(*) n from v where category = rule ->> 'category' group by place_id) s)
    when 'days' then (select count(distinct t::date) from v)
    when 'categories' then (select count(distinct category) from v)
    when 'hours' then (select count(*) from v where extract(hour from t) >= (rule ->> 'from')::int and extract(hour from t) < (rule ->> 'to')::int)
    when 'company' then (select count(*) from v where exists (select 1 from public.checkins o where o.place_id = v.place_id and o.user_id <> who and o.audience = 'friends' and private.are_friends(who, o.user_id) and o.created_at between v.created_at - interval '3 hours' and v.created_at))
  end, 0)::int;
$$;

create or replace function public.check_in(place text, audience text, caption text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); rule text; pts int := 0; won jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if not exists (select 1 from public.profiles where id = me and username is not null) then raise exception 'Finish your profile first.' using errcode = 'P0001'; end if;
  if audience not in ('friends', 'private') then raise exception 'Choose who can see this.' using errcode = 'P0001'; end if;
  if char_length(trim(caption)) > 140 then raise exception 'Keep it to 140 characters.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.places p where p.id = place and p.check_ins_allowed) then raise exception 'You can''t check in here.' using errcode = 'P0001'; end if;
  if exists (select 1 from private.visits v where v.user_id = me and v.place_id = place and v.at > now() - interval '1 hour') then raise exception 'You already checked in here within the last hour.' using errcode = 'P0001'; end if;
  if (select count(*) from private.visits v where v.user_id = me and v.at > now() - interval '24 hours') >= 20 then raise exception 'That''s a lot of check-ins for one day. Try again tomorrow.' using errcode = 'P0001'; end if;

  -- First visit ever, or one repeat a day, and at most ten paid visits a day.
  if (select count(*) from public.point_transactions t where t.user_id = me and t.points > 0 and t.created_at > now() - interval '24 hours') < 10 then
    if not exists (select 1 from private.visits v where v.user_id = me and v.place_id = place) then rule := 'first_check_in';
    elsif not exists (select 1 from private.visits v where v.user_id = me and v.place_id = place and v.at > now() - interval '20 hours') then rule := 'repeat_check_in'; end if;
  end if;
  insert into private.visits (user_id, place_id) values (me, place);
  insert into public.checkins (user_id, place_id, audience, caption) values (me, place, check_in.audience, trim(check_in.caption));
  if rule is not null then
    select r.points into pts from public.point_rules r where r.action = rule;
    insert into public.point_transactions (user_id, action, place_id, points) values (me, rule, place, pts);
  end if;
  with fresh as (
    insert into public.user_badges (user_id, badge_id)
    select me, b.id from public.badges b where not exists (select 1 from public.user_badges u where u.user_id = me and u.badge_id = b.id) and private.badge_value(me, b.rule) >= b.target
    on conflict do nothing returning badge_id
  ) select coalesce(jsonb_agg(badge_id), '[]') into won from fresh;
  return jsonb_build_object('points', pts, 'badges', won);
end $$;

create or replace function public.delete_check_in(check_in uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.checkins where id = check_in and user_id = private.me();
$$;

create or replace function public.badge_progress() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_object_agg(id, least(target, private.badge_value(private.me(), rule))) from public.badges;
$$;

/** Always answers the same way, so it can't be used to find out who has an account. */
create or replace function public.send_friend_request(to_username text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); them uuid;
begin
  if not exists (select 1 from public.profiles where id = me and username is not null) then raise exception 'Finish your profile first.' using errcode = 'P0001'; end if;
  if (select count(*) from public.friend_requests where from_id = me and created_at > now() - interval '24 hours') >= 20 then raise exception 'You''ve sent a lot of requests today. Try again tomorrow.' using errcode = 'P0001'; end if;
  select id into them from public.profiles where username = lower(trim(leading '@' from trim(to_username)));
  if them is null or them = me or private.is_blocked(me, them) or private.are_friends(me, them) then return; end if;
  if exists (select 1 from public.friend_requests where from_id = them and to_id = me) then
    perform public.answer_friend_request(them, true);
    return;
  end if;
  insert into public.friend_requests (from_id, to_id) values (me, them) on conflict do nothing;
end $$;

create or replace function public.answer_friend_request(sender uuid, accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  delete from public.friend_requests where from_id = sender and to_id = me;
  if not found then raise exception 'That request is no longer there.' using errcode = 'P0001'; end if;
  if accept and not private.is_blocked(me, sender) then
    insert into public.friendships (a, b) values (least(me, sender), greatest(me, sender)) on conflict do nothing;
  end if;
end $$;

create or replace function public.remove_friend(friend uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.friendships where a = least(private.me(), friend) and b = greatest(private.me(), friend);
$$;

create or replace function public.set_blocked(person uuid, block boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if block then
    insert into public.blocks (blocker, blocked) values (me, person) on conflict do nothing;
    delete from public.friendships where a = least(me, person) and b = greatest(me, person);
    delete from public.friend_requests where (from_id = me and to_id = person) or (from_id = person and to_id = me);
  else delete from public.blocks where blocker = me and blocked = person; end if;
end $$;

create or replace function public.report_person(person uuid, reason text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if (select count(*) from public.reports where reporter = me and created_at > now() - interval '24 hours') >= 10 then raise exception 'You''ve sent a lot of reports today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if char_length(trim(reason)) not between 3 and 500 then raise exception 'Tell us what happened, in up to 500 characters.' using errcode = 'P0001'; end if;
  insert into public.reports (reporter, reported, reason) values (me, person, trim(report_person.reason));
end $$;

create or replace function public.export_my_data() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('exported_at', now(),
    'email', (select email from auth.users where id = private.me()),
    'profile', (select to_jsonb(p) from public.profiles p where id = private.me()),
    'check_ins', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.checkins c where user_id = private.me()),
    'visits', (select coalesce(jsonb_agg(to_jsonb(v)), '[]') from private.visits v where user_id = private.me()),
    'saved_places', (select coalesce(jsonb_agg(place_id), '[]') from public.saved_places where user_id = private.me()),
    'points', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.point_transactions t where user_id = private.me()),
    'badges', (select coalesce(jsonb_agg(to_jsonb(b)), '[]') from public.user_badges b where user_id = private.me()),
    'reports_you_sent', (select coalesce(jsonb_agg(to_jsonb(r) - 'reported'), '[]') from public.reports r where reporter = private.me()));
$$;

/** Removes the login and, through it, every row that belongs to this person. */
create or replace function public.delete_my_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = private.me();
$$;

-- Only signed-in people may call these, and nobody may call the helpers directly.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' or (n.nspname = 'public' and p.proname in ('my_state','save_profile','finish_onboarding','set_saved','check_in','delete_check_in','badge_progress','send_friend_request','answer_friend_request','remove_friend','set_blocked','report_person','export_my_data','delete_my_account')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
-- The check-in policy needs this one helper.
grant usage on schema private to authenticated;
grant execute on function private.are_friends(uuid, uuid) to authenticated;

-- Westlock places -----------------------------------------------------------------------
insert into public.places (id, name, category, lat, lon, source, status, checked_on) values
  ('kerris','Kerri''s Cafe and Bakery','food', 54.154216, -113.860685, 'https://kerriscafeandbakery.com','official','2026-12-31'),
  ('bloom','Bloom Bake Shop','food', 54.155212, -113.861655, 'https://www.westlock.ca/business-development/shop-local/bloom-bake-shop/','official','2026-12-31'),
  ('basiles','Basile''s 2 for 1 Pizza & Pasta','food', 54.158598, -113.850564, 'https://www.westlock.ca/business-development/shop-local/basiles-2for1-pizza-pasta/','official','2026-12-31'),
  ('ramzis','Ramzi''s Burger & Pizza','food', 54.154358, -113.850687, 'https://www.bbb.org/ca/ab/barrhead/category/restaurants','listed','2026-12-31'),
  ('apollo','Apollo Pizza','food', 54.163539, -113.849613, 'https://www.restaurantji.com/ab/westlock/','listed','2026-12-31'),
  ('alberta-cafe','Alberta Cafe','food', 54.154376, -113.860719, 'https://www.restaurantji.com/ab/westlock/','listed','2026-12-31'),
  ('boston-pizza','Boston Pizza','food', 54.151861, -113.829565, 'https://bostonpizza.com/westlock','listed','2026-12-31'),
  ('subway','Subway','food', 54.15222, -113.853494, 'https://restaurants.subway.com/canada/ab/westlock/10211-100-st','official','2026-12-31'),
  ('aw','A&W','food', 54.154908, -113.851368, 'https://www.openstreetmap.org/way/1304360317','mapped','2026-12-31'),
  ('mcdonalds','McDonald''s','food', 54.152579, -113.842746, 'https://www.openstreetmap.org/way/700519369','mapped','2026-12-31'),
  ('sobeys','Sobeys','shopping', 54.151681, -113.859753, 'https://www.openstreetmap.org/way/444066697','mapped','2026-12-31'),
  ('independent','Your Independent Grocer','shopping', 54.149957, -113.831044, 'https://www.openstreetmap.org/way/541437640','mapped','2026-12-31'),
  ('butcher','Westlock Butcher Shop','shopping', 54.154215, -113.863142, 'https://www.westlock.ca/business-development/shop-local/westlock-butcher-shop/','official','2026-12-31'),
  ('am-clothing','A&M Clothing & Shoes','shopping', 54.155239, -113.861685, 'https://amclothingshoes.ca/pages/hours-location','official','2026-12-31'),
  ('lous','Lou''s Pastimes & Treasures','shopping', 54.155778, -113.862053, 'https://www.westlock.ca/business-development/shop-local/lous-pastimes-treasures/','official','2026-12-31'),
  ('red-apple','Red Apple','shopping', 54.156214, -113.862797, 'https://www.openstreetmap.org/way/444066696','mapped','2026-12-31'),
  ('belvedere','Belvedere Park','outdoors', 54.158365, -113.833138, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('eastglen','Eastglen Park','outdoors', 54.157282, -113.841945, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('lions','Lions Park','outdoors', 54.158206, -113.86516, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('southview','Southview Park','outdoors', 54.146965, -113.858249, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('whissell','Whissell Park','outdoors', 54.155746, -113.862823, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('whissellville','Whissellville Pond','outdoors', 54.161344, -113.866387, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('polymanth','Polymanth Playground','outdoors', 54.161032, -113.836939, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('dog-park','Off-Leash Dog Park','outdoors', 54.156622, -113.86009, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('campground','Mountie Park Campground','outdoors', 54.151861, -113.875429, 'https://www.westlock.ca/visit-explore/mountie-park-campground/','official','2026-12-31'),
  ('spirit-centre','Westlock Rotary Spirit Centre','recreation', 54.150539, -113.870904, 'https://www.westlock.ca/visit-explore/sports-facilities/','official','2026-12-31'),
  ('aquatic-centre','Westlock Aquatic Centre','recreation', 54.158877, -113.850549, 'https://www.westlock.ca/p/westlock-aquatic-centre','official','2026-12-31'),
  ('curling','Westlock Curling Rink','recreation', 54.150693, -113.871901, 'https://www.westlock.ca/p/sports-facilities','official','2026-12-31'),
  ('altador','Altador Athletics Field','recreation', 54.158958, -113.849199, 'https://www.westlock.ca/visit-explore/sports-facilities/','official','2026-12-31'),
  ('skate-park','Westlock Skateboard Park','recreation', 54.159542, -113.850534, 'https://www.westlock.ca/visit-explore/sports-facilities/','official','2026-12-31'),
  ('tractor-museum','Canadian Tractor Museum','culture', 54.150054, -113.877021, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('pioneer-museum','Westlock Pioneer Museum','culture', 54.152077, -113.853371, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('theatre','Westlock Cultural Arts Theatre','culture', 54.153173, -113.855868, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('art-club','Westlock Community Art Club','culture', 54.152822, -113.863817, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('library','Westlock Municipal Library','culture', 54.152328, -113.858341, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('westlock-inn','Westlock Inn & Conference Centre','stay', 54.151996, -113.850196, 'https://www.travelalberta.com/listings/westlock-inn-conference-center-4976','official','2026-12-31'),
  ('all-stay','All Stay Suites','stay', 54.152789, -113.847219, 'https://www.openstreetmap.org/way/1304360310','mapped','2026-12-31')
on conflict (id) do update set name = excluded.name, category = excluded.category, lat = excluded.lat, lon = excluded.lon, source = excluded.source, status = excluded.status, checked_on = excluded.checked_on;

-- Badge rules ----------------------------------------------------------------------------
insert into public.badges (id, rule, target) values
  ('first', '{"kind":"checkins","target":1}', 1),
  ('company', '{"kind":"company","target":1}', 1),
  ('refill', '{"kind":"same_place","category":"food","target":3}', 3),
  ('fresh', '{"kind":"places","category":"outdoors","target":2}', 2),
  ('slurp', '{"kind":"places","category":"food","target":2}', 2),
  ('curator', '{"kind":"places","category":"culture","target":1}', 1),
  ('basket', '{"kind":"places","category":"shopping","target":2}', 2),
  ('homeice', '{"kind":"places","category":"recreation","target":1}', 1),
  ('margin', '{"kind":"same_place","category":"shopping","target":2}', 2),
  ('rainorshine', '{"kind":"days","target":7}', 7),
  ('dawn', '{"kind":"hours","from":5,"to":8,"target":1}', 1),
  ('inside', '{"kind":"server","target":5}', 5),
  ('circle', '{"kind":"categories","target":5}', 5),
  ('owl', '{"kind":"hours","from":0,"to":4,"target":1}', 1),
  ('legend', '{"kind":"days","target":100}', 100)
on conflict (id) do update set rule = excluded.rule, target = excluded.target;

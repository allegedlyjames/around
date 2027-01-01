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
  mayor_opt_in boolean not null default false,
  muted text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Towns -----------------------------------------------------------------------
-- One row per community. A place belongs to one, and a person is in one at a time.
create table if not exists private.towns (id text primary key, name text not null, county text not null, lat double precision not null, lon double precision not null);
insert into private.towns values ('westlock', 'Westlock', 'Westlock County', 54.1524, -113.8515), ('barrhead', 'Barrhead', 'County of Barrhead', 54.1225, -114.4022)
  on conflict (id) do update set name = excluded.name, county = excluded.county, lat = excluded.lat, lon = excluded.lon;

-- Places --------------------------------------------------------------------
create table if not exists public.places (
  id text primary key,
  name text not null,
  category text not null check (category in ('food', 'outdoors', 'shopping', 'recreation', 'culture', 'stay')),
  lat double precision not null check (lat between 53.9 and 54.5),
  lon double precision not null check (lon between -114.5 and -113.2),
  check_ins_allowed boolean not null default true,
  source text not null,
  status text not null check (status in ('official', 'mapped', 'listed', 'local')),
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
  photo text,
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
  kind text not null default 'person' check (kind in ('person', 'review', 'tip', 'comment', 'check_in')),
  target uuid,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'reviewing', 'closed')),
  created_at timestamptz not null default now()
);

-- Points and badges ------------------------------------------------------------
create table if not exists public.point_rules (action text primary key, points int not null);
insert into public.point_rules values ('first_check_in', 25), ('repeat_check_in', 5), ('review', 10), ('tip', 10), ('helpful', 2), ('correction', 10), ('collection', 25) on conflict do nothing;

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

-- Community ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null references public.places (id),
  stars smallint not null check (stars between 1 and 5),
  body text not null check (char_length(body) between 10 and 600),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, place_id)
);
create index if not exists reviews_place on public.reviews (place_id, created_at desc);
create table if not exists public.tips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null references public.places (id),
  body text not null check (char_length(body) between 5 and 200),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists tips_place on public.tips (place_id, created_at desc);
create index if not exists tips_user on public.tips (user_id);
create table if not exists public.helpful_votes (
  tip_id uuid not null references public.tips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (tip_id, user_id)
);
create index if not exists helpful_user on public.helpful_votes (user_id);
create table if not exists public.likes (
  checkin_id uuid not null references public.checkins (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (checkin_id, user_id)
);
create index if not exists likes_user on public.likes (user_id);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  checkin_id uuid not null references public.checkins (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_checkin on public.comments (checkin_id, created_at);
create index if not exists comments_user on public.comments (user_id);
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('request', 'accepted', 'like', 'comment', 'helpful', 'mayor', 'correction')),
  actor uuid references public.profiles (id) on delete cascade,
  place_id text references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_user on public.notifications (user_id, created_at desc);
create index if not exists notifications_actor on public.notifications (actor);
create table if not exists public.place_corrections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  place_id text not null references public.places (id) on delete cascade,
  body text not null check (char_length(body) between 5 and 500),
  status text not null default 'open' check (status in ('open', 'approved', 'declined')),
  created_at timestamptz not null default now()
);
-- One row per term. The current mayor is the row with no end.
create table if not exists public.mayorships (
  id bigint generated always as identity primary key,
  place_id text not null references public.places (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  days int not null,
  since timestamptz not null default now(),
  ended_at timestamptz
);
create unique index if not exists one_mayor on public.mayorships (place_id) where ended_at is null;
create index if not exists mayorships_user on public.mayorships (user_id);
-- One rounded position per person, only while they choose to share it. Deleted when it ends.
create table if not exists private.location_shares (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  lat double precision not null check (lat between 53.9 and 54.5),
  lon double precision not null check (lon between -114.5 and -113.2),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table if not exists private.collections (id text primary key, place_ids text[] not null);
create table if not exists private.moderators (user_id uuid primary key references public.profiles (id) on delete cascade);

-- Columns added later. Safe on a database that already has people in it.
alter table public.profiles add column if not exists avatar text, add column if not exists suspended_at timestamptz;
alter table public.places add column if not exists kind text, add column if not exists about text, add column if not exists address text, add column if not exists phone text,
  add column if not exists website text, add column if not exists hours text[], add column if not exists hidden boolean not null default false, add column if not exists edited_at timestamptz;
alter table public.badges add column if not exists name text, add column if not exists description text, add column if not exists unlock text,
  add column if not exists paused boolean not null default false, add column if not exists edited_at timestamptz;

create table if not exists public.place_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  category text not null check (category in ('food', 'outdoors', 'shopping', 'recreation', 'culture', 'stay')),
  address text not null check (char_length(address) between 3 and 80),
  note text not null default '' check (char_length(note) <= 400),
  owner boolean not null default false,
  status text not null default 'open' check (status in ('open', 'approved', 'declined')),
  created_at timestamptz not null default now()
);
create index if not exists suggestions_user on public.place_suggestions (user_id);
create table if not exists public.place_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null references public.places (id) on delete cascade,
  path text not null unique,
  credit text not null check (char_length(credit) between 2 and 40),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);
create index if not exists place_photos_place on public.place_photos (place_id) where status = 'approved';
create index if not exists place_photos_user on public.place_photos (user_id);

-- Towns, people search, covers and fuller profiles.
alter table public.places add column if not exists town text not null default 'westlock' references private.towns (id), add column if not exists locality text not null default 'Westlock';
alter table public.place_suggestions add column if not exists town text not null default 'westlock' references private.towns (id);
alter table public.places drop constraint if exists places_lat_check, drop constraint if exists places_lon_check;
alter table private.location_shares drop constraint if exists location_shares_lat_check, drop constraint if exists location_shares_lon_check;
alter table public.checkins drop constraint if exists checkins_audience_check;
alter table public.checkins add constraint checkins_audience_check check (audience in ('members', 'friends', 'private'));
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind in ('person', 'review', 'tip', 'comment', 'check_in', 'list'));
alter table public.profiles drop constraint if exists profiles_bio_check;
alter table public.profiles add constraint profiles_bio_check check (char_length(bio) <= 160);
-- shows: who sees each part of a profile: private, friends or members. Anything missing counts as friends, or private where that's the safer guess.
alter table public.profiles add column if not exists town text not null default 'westlock' references private.towns (id), add column if not exists cover text,
  add column if not exists discoverable boolean not null default false, add column if not exists shows jsonb not null default '{}',
  add column if not exists interests text[] not null default '{}', add column if not exists favourite_kinds text[] not null default '{}',
  add column if not exists favourite_places text[] not null default '{}', add column if not exists links jsonb not null default '{}';
create index if not exists profiles_findable on public.profiles (town, created_at desc) where discoverable;
create table if not exists public.picks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
create index if not exists picks_place on public.picks (place_id);
create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 40),
  audience text not null default 'private' check (audience in ('members', 'friends', 'private')),
  place_ids text[] not null check (cardinality(place_ids) between 1 and 30),
  created_at timestamptz not null default now()
);
create index if not exists lists_user on public.lists (user_id, created_at desc);
-- What someone typed to ask for a friend, whether or not that account exists, so the list of waiting requests gives nothing away.
create table if not exists private.asked (
  from_id uuid not null references public.profiles (id) on delete cascade,
  username text not null,
  to_id uuid references public.profiles (id) on delete set null,
  at timestamptz not null default now(),
  cancelled_at timestamptz,
  primary key (from_id, username)
);
create index if not exists asked_to on private.asked (to_id);
insert into private.asked (from_id, username, to_id, at) select r.from_id, p.username, r.to_id, r.created_at from public.friend_requests r join public.profiles p on p.id = r.to_id where p.username is not null on conflict do nothing;
-- Counts searches and opened profiles for a day, so nobody can copy the member list. It never holds what was searched.
create table if not exists private.lookups (user_id uuid not null references public.profiles (id) on delete cascade, at timestamptz not null default now());
create index if not exists lookups_user on private.lookups (user_id, at desc);

-- The owner of around. One row at most. The email is typed in by hand on the live database and is never in this repository.
create table if not exists private.founder (
  one boolean primary key default true check (one),
  email text not null,
  user_id uuid unique references public.profiles (id) on delete set null,
  granted_at timestamptz
);
create table if not exists private.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  action text not null,
  target text,
  detail jsonb not null default '{}'
);
create table if not exists private.app_config (key text primary key, value jsonb not null);
insert into private.app_config values ('announcement', '""'), ('uploads_on', 'true'), ('suggestions_on', 'true') on conflict do nothing;
create table if not exists private.uploads (
  path text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('avatar', 'place', 'check_in')),
  place_id text,
  credit text,
  at timestamptz not null default now(),
  done boolean not null default false
);
alter table private.uploads drop constraint if exists uploads_kind_check;
alter table private.uploads add constraint uploads_kind_check check (kind in ('avatar', 'cover', 'place', 'check_in'));
create index if not exists uploads_user on private.uploads (user_id, at desc);
create table if not exists private.app_errors (id bigint generated always as identity primary key, at timestamptz not null default now(), user_id uuid references public.profiles (id) on delete cascade, screen text not null, message text not null);
create index if not exists app_errors_user on private.app_errors (user_id, at desc);

-- A visit log for cooldowns. Unlike check-ins it is never shown, and it outlives a removed check-in.
create table if not exists private.visits (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null,
  at timestamptz not null default now()
);
create index if not exists visits_user on private.visits (user_id, at desc);

-- Helpers ------------------------------------------------------------------------
create or replace function private.myself() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  return auth.uid();
end $$;

/** Whoever is asking, unless their account is paused. Paused people can still download or delete their data. */
create or replace function private.me() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.profiles where id = private.myself() and suspended_at is not null) then raise exception 'This account is paused by the around team.' using errcode = 'P0001'; end if;
  return auth.uid();
end $$;

create or replace function private.is_founder(who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.founder f where f.user_id = who and who is not null);
$$;

/** Founder only. Every admin function starts here, so hiding a button is never the protection. */
create or replace function private.boss() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_founder(private.me()) then raise exception 'Founder only' using errcode = '42501'; end if;
  return auth.uid();
end $$;

create or replace function private.log(what text, target text, detail jsonb default '{}') returns void language sql security definer set search_path = '' as $$
  insert into private.audit_log (actor, action, target, detail) values (auth.uid(), what, target, detail);
$$;
create or replace function private.keep_log() returns trigger language plpgsql set search_path = '' as $$ begin raise exception 'The log can only be added to'; end $$;
drop trigger if exists keep_log on private.audit_log;
create trigger keep_log before update or delete on private.audit_log for each row execute function private.keep_log();

/** Links the founder role to the account that has proved it owns the founder's email address. It then stays with that account for good. */
create or replace function private.link_founder(who uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update private.founder f set user_id = who, granted_at = now()
    from auth.users u where f.user_id is null and u.id = who and u.email_confirmed_at is not null and lower(u.email) = lower(f.email);
  if not found then return false; end if;
  insert into public.user_badges (user_id, badge_id) select who, 'founder' where exists (select 1 from public.badges where id = 'founder') on conflict do nothing;
  perform private.log('founder linked', who::text);
  return true;
end $$;
create or replace function private.on_verified() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null then perform private.link_founder(new.id); end if;
  return new;
end $$;
drop trigger if exists around_verified on auth.users;
create trigger around_verified after insert or update of email, email_confirmed_at on auth.users for each row execute function private.on_verified();

/** Run once, by hand, in the SQL editor. Refuses to replace a founder who is already set. */
create or replace function private.provision_founder(address text) returns text language plpgsql security definer set search_path = '' as $$
begin
  insert into private.founder (email) values (lower(trim(address))) on conflict do nothing;
  if exists (select 1 from auth.users u where lower(u.email) = lower(trim(address)) and private.link_founder(u.id)) then return 'linked'; end if;
  return case when exists (select 1 from private.founder where user_id is not null) then 'a founder is already linked' else 'waiting for a verified account' end;
end $$;

create or replace function private.are_friends(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships where a = least(x, y) and b = greatest(x, y));
$$;

create or replace function private.is_blocked(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker = x and blocked = y) or (blocker = y and blocked = x));
$$;

create or replace function private.card(who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'username', username, 'name', display_name, 'bio', bio, 'look', look, 'avatar', avatar, 'founder', private.is_founder(id)) from public.profiles where id = who;
$$;

/** Every part of a profile and who sees it, with the starting point filled in. */
create or replace function private.shows_of(who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select '{"about": "friends", "town": "friends", "friends": "private", "saved": "private", "picks": "friends", "badges": "friends", "words": "friends"}'::jsonb || shows from public.profiles where id = who;
$$;

/** May this viewer open this profile at all? Only yourself, friends, someone who asked you, or anyone who chose to be found. */
create or replace function private.may_open(viewer uuid, who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select viewer is not null and who is not null and exists (select 1 from public.profiles p where p.id = who and (p.id = viewer or (
    p.username is not null and p.suspended_at is null and not private.is_blocked(viewer, p.id)
    and ((p.discoverable and p.adult_confirmed_at is not null) or private.are_friends(viewer, p.id) or exists (select 1 from public.friend_requests r where r.from_id = p.id and r.to_id = viewer)))));
$$;

/** May this viewer see one part of it? */
create or replace function private.lets(who uuid, viewer uuid, part text) returns boolean language sql stable security definer set search_path = '' as $$
  select case when who = viewer then true when not private.may_open(viewer, who) then false
    else case private.shows_of(who) ->> part when 'members' then private.are_friends(viewer, who) or (select discoverable from public.profiles where id = who) when 'friends' then private.are_friends(viewer, who) else false end end;
$$;

create or replace function private.friends_of(who uuid) returns setof uuid language sql stable security definer set search_path = '' as $$
  select case when a = who then b else a end from public.friendships where who in (a, b);
$$;
create or replace function private.mutual(x uuid, y uuid) returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from private.friends_of(x) f where f in (select private.friends_of(y));
$$;

/** A person in a list, as one viewer may see them. */
create or replace function private.found(who uuid, viewer uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select private.card(who) || jsonb_build_object('town', case when private.lets(who, viewer, 'town') then (select town from public.profiles where id = who) end, 'mutual', private.mutual(who, viewer),
    'status', case when who = viewer then 'self' when private.are_friends(viewer, who) then 'friend' when exists (select 1 from public.friend_requests r where r.from_id = who and r.to_id = viewer) then 'incoming'
      when exists (select 1 from private.asked k where k.from_id = viewer and k.to_id = who and k.cancelled_at is null and k.at > now() - interval '30 days') then 'sent' else 'none' end);
$$;

/** Enough for a person, too slow for a program that wants to copy everyone. */
create or replace function private.pace(who uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('pace' || who::text, 0));
  delete from private.lookups where user_id = who and at < now() - interval '24 hours';
  if (select count(*) from private.lookups where user_id = who and at > now() - interval '1 minute') >= 40 or (select count(*) from private.lookups where user_id = who) >= 500 then
    raise exception 'That''s a lot of looking around. Take a short break, then try again.' using errcode = 'P0001';
  end if;
  insert into private.lookups (user_id) values (who);
end $$;

create or replace function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, adult_confirmed_at, town)
  values (new.id, case when new.raw_user_meta_data ->> 'adult' = 'true' then now() end, coalesce((select id from private.towns where id = new.raw_user_meta_data ->> 'town'), 'westlock'))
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
alter table public.place_suggestions enable row level security;
alter table public.place_photos enable row level security;
alter table private.founder enable row level security;
alter table private.audit_log enable row level security;
alter table private.app_config enable row level security;
alter table private.uploads enable row level security;
alter table private.app_errors enable row level security;
alter table private.visits enable row level security;
alter table private.location_shares enable row level security;
alter table private.collections enable row level security;
alter table private.moderators enable row level security;
alter table public.picks enable row level security;
alter table public.lists enable row level security;
alter table private.towns enable row level security;
alter table private.asked enable row level security;
alter table private.lookups enable row level security;
alter table public.reviews enable row level security;
alter table public.tips enable row level security;
alter table public.helpful_votes enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.place_corrections enable row level security;
alter table public.mayorships enable row level security;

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
  using (user_id = (select auth.uid()) or (audience <> 'private' and private.are_friends((select auth.uid()), user_id)));
create policy "around: own friendships" on public.friendships for select to authenticated using ((select auth.uid()) in (a, b));
create policy "around: own requests" on public.friend_requests for select to authenticated using ((select auth.uid()) in (from_id, to_id));
create policy "around: own blocks" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
create policy "around: own points" on public.point_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy "around: own badges" on public.user_badges for select to authenticated using (user_id = (select auth.uid()));

-- What the app can ask for --------------------------------------------------------------
/** A check-in with its likes and comments, as one viewer may see it. */
create or replace function private.post(which uuid, viewer uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'user_id', c.user_id, 'place_id', c.place_id, 'audience', c.audience, 'caption', c.caption, 'photo', c.photo, 'created_at', c.created_at,
    'likes', (select count(*) from public.likes l where l.checkin_id = c.id), 'liked', exists (select 1 from public.likes l where l.checkin_id = c.id and l.user_id = viewer),
    'comments', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'mine', m.user_id = viewer, 'by', private.card(m.user_id) - 'username' - 'bio' - 'id', 'text', m.body, 'at', m.created_at) order by m.created_at), '[]') from public.comments m where m.checkin_id = c.id and not m.hidden and not private.is_blocked(viewer, m.user_id)))
  from public.checkins c where c.id = which;
$$;

create or replace function private.may_see(who uuid, which uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.checkins c where c.id = which and (c.user_id = who or (c.audience <> 'private' and private.are_friends(who, c.user_id))));
$$;

create or replace function private.notify(who uuid, what text, by_whom uuid, place text default null) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, actor, place_id)
  select who, what, by_whom, place where who is distinct from by_whom
    and not exists (select 1 from public.profiles p where p.id = who and what = any (p.muted))
    and not exists (select 1 from public.notifications n where n.user_id = who and n.kind = what and n.actor is not distinct from by_whom and n.place_id is not distinct from place and n.created_at > now() - interval '1 hour');
$$;

create or replace function private.pay(who uuid, what text, place text) returns int language plpgsql security definer set search_path = '' as $$
declare pts int;
begin
  if (select count(*) from public.point_transactions t where t.user_id = who and t.points > 0 and t.created_at > now() - interval '24 hours') >= 30 then return 0; end if;
  select points into pts from public.point_rules where action = what;
  insert into public.point_transactions (user_id, action, place_id, points) values (who, what, place, pts);
  return pts;
end $$;

/** Everything one person needs to use the app, and nothing about anyone else that they may not see. */
create or replace function public.my_state() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  insert into public.profiles (id) values (me) on conflict do nothing;
  return jsonb_build_object(
    'profile', (select private.card(me) || jsonb_build_object('onboarded', onboarded_at is not null, 'mayor_opt_in', mayor_opt_in, 'muted', to_jsonb(muted), 'cover', cover, 'town', town, 'discoverable', discoverable, 'shows', private.shows_of(id), 'interests', to_jsonb(interests), 'favourite_kinds', to_jsonb(favourite_kinds), 'favourite_places', to_jsonb(favourite_places), 'links', links, 'moderator', exists (select 1 from private.moderators m where m.user_id = me) or private.is_founder(me), 'adult', adult_confirmed_at is not null, 'joined', created_at) from public.profiles where id = me),
    'saved', (select coalesce(jsonb_agg(place_id order by created_at desc), '[]') from public.saved_places where user_id = me),
    'friends', (select coalesce(jsonb_agg(private.card(case when a = me then b else a end)), '[]') from public.friendships where me in (a, b)),
    'incoming', (select coalesce(jsonb_agg(private.card(from_id) order by created_at desc), '[]') from public.friend_requests where to_id = me),
    'outgoing', (select coalesce(jsonb_agg(jsonb_build_object('username', k.username, 'at', k.at, 'person', case when private.may_open(me, k.to_id) then private.card(k.to_id) end) order by k.at desc), '[]') from private.asked k where k.from_id = me and k.cancelled_at is null and k.at > now() - interval '30 days'),
    'picks', (select coalesce(jsonb_agg(place_id order by created_at desc), '[]') from public.picks where user_id = me),
    'lists', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'audience', audience, 'places', to_jsonb(place_ids)) order by created_at desc), '[]') from public.lists where user_id = me),
    'blocked', (select coalesce(jsonb_agg(private.card(blocked)), '[]') from public.blocks where blocker = me),
    'points', (select coalesce(sum(points), 0) from public.point_transactions where user_id = me),
    'badges', (select coalesce(jsonb_object_agg(badge_id, earned_at), '{}') from public.user_badges where user_id = me),
    'mine', (select coalesce(jsonb_agg(private.post(c.id, me) order by c.created_at desc), '[]') from (select id, created_at from public.checkins where user_id = me order by created_at desc limit 500) c),
    'theirs', (select coalesce(jsonb_agg(private.post(c.id, me) order by c.created_at desc), '[]') from (select id, created_at from public.checkins where user_id <> me and audience <> 'private' and private.are_friends(me, user_id) and created_at > now() - interval '30 days' order by created_at desc limit 200) c),
    'notifications', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'actor', private.card(n.actor), 'place', n.place_id, 'at', n.created_at, 'read', n.read_at is not null) order by n.id desc), '[]') from (select * from public.notifications where user_id = me and (actor is null or not private.is_blocked(me, actor)) order by id desc limit 60) n),
    'sharing', (select expires_at from private.location_shares where user_id = me and expires_at > now()),
    'nearby', (select coalesce(jsonb_agg(jsonb_build_object('id', l.user_id, 'lat', l.lat, 'lon', l.lon, 'at', l.updated_at)), '[]') from private.location_shares l where l.user_id <> me and l.expires_at > now() and private.are_friends(me, l.user_id))
  );
end $$;

drop function if exists public.save_profile(text, text, text, int, boolean);
create or replace function public.save_profile(new_username text, new_name text, new_bio text, new_look int, adult boolean default false, new_town text default null) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); u text := lower(trim(new_username)); n text := trim(new_name);
begin
  if u !~ '^[a-z0-9_]{3,20}$' then raise exception 'Usernames are 3 to 20 letters, numbers or underscores.' using errcode = 'P0001'; end if;
  if char_length(n) not between 1 and 24 then raise exception 'Enter a name of up to 24 characters.' using errcode = 'P0001'; end if;
  if char_length(trim(new_bio)) > 160 then raise exception 'Keep your bio to 160 characters.' using errcode = 'P0001'; end if;
  if new_town is not null and not exists (select 1 from private.towns where id = new_town) then raise exception 'around isn''t in that town yet.' using errcode = 'P0001'; end if;
  if not adult and not exists (select 1 from public.profiles where id = me and adult_confirmed_at is not null) then
    raise exception 'You need to be 18 or older to use around.' using errcode = 'P0001';
  end if;
  insert into public.profiles (id) values (me) on conflict do nothing;
  update public.profiles set username = u, display_name = n, bio = trim(new_bio), look = greatest(0, least(7, new_look)), town = coalesce(new_town, town), adult_confirmed_at = coalesce(adult_confirmed_at, now()) where id = me;
exception when unique_violation then raise exception 'That username is taken.' using errcode = 'P0001';
end $$;

create or replace function public.finish_onboarding() returns void language sql security definer set search_path = '' as $$
  update public.profiles set onboarded_at = coalesce(onboarded_at, now()) where id = private.me();
$$;

create or replace function public.set_saved(place text, keep boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if keep then
    insert into public.saved_places (user_id, place_id) values (private.me(), place) on conflict do nothing;
    perform private.award(private.me());
  else delete from public.saved_places where user_id = private.me() and place_id = place; end if;
end $$;

/** How far someone is towards a badge, counted only from things the server accepted. */
create or replace function private.badge_value(who uuid, rule jsonb) returns int language sql stable security definer set search_path = '' as $$
  with v as (select c.id, c.place_id, c.photo, p.category, c.created_at at time zone 'America/Edmonton' as t, c.created_at from public.checkins c join public.places p on p.id = c.place_id where c.user_id = who)
  select coalesce(case rule ->> 'kind'
    when 'checkins' then (select count(*) from v)
    when 'distinct' then (select count(distinct place_id) from v)
    when 'places' then (select count(distinct place_id) from v where category = rule ->> 'category')
    when 'same_place' then (select max(n) from (select count(*) n from v where category = rule ->> 'category' group by place_id) x)
    when 'place' then (select count(*) from v where place_id = rule ->> 'place' or rule -> 'also' ? place_id)
    when 'any_of' then (select count(distinct place_id) from v where rule -> 'places' ? place_id)
    when 'days' then (select count(distinct t::date) from v)
    when 'categories' then (select count(distinct category) from v)
    when 'hours' then (select count(*) from v where extract(hour from t) >= (rule ->> 'from')::int and extract(hour from t) < (rule ->> 'to')::int)
    when 'weekday' then (select count(distinct t::date) from v where rule -> 'days' @> to_jsonb(extract(isodow from t)::int))
    when 'months' then (select count(distinct t::date) from v where rule -> 'months' @> to_jsonb(extract(month from t)::int))
    when 'seasons' then (select count(distinct (extract(month from t)::int % 12) / 3) from v)
    when 'date' then (select count(*) from v where to_char(t, 'MM-DD') = rule ->> 'date')
    when 'weeks' then (select max(n) from (select count(*) n from (select w, w - 7 * (row_number() over (order by w))::int g from (select distinct date_trunc('week', t)::date w from v) d) x group by g) y)
    when 'company' then (select count(*) from v where exists (select 1 from public.checkins o where o.place_id = v.place_id and o.user_id <> who and o.audience <> 'private' and private.are_friends(who, o.user_id) and o.created_at between v.created_at - interval '3 hours' and v.created_at))
    when 'photos' then (select count(*) from v where photo is not null)
    when 'friends' then (select count(*) from public.friendships where who in (a, b))
    when 'saves' then (select count(*) from public.saved_places where user_id = who)
    when 'reviews' then (select count(*) from public.reviews where user_id = who and not hidden)
    when 'tips' then (select count(*) from public.tips where user_id = who and not hidden)
    when 'helpful' then (select count(*) from public.helpful_votes h join public.tips t on t.id = h.tip_id where t.user_id = who and not t.hidden)
    when 'comments' then (select count(*) from public.comments m join public.checkins c on c.id = m.checkin_id where m.user_id = who and c.user_id <> who and not m.hidden)
    when 'likes' then (select count(*) from public.likes l join public.checkins c on c.id = l.checkin_id where l.user_id = who and c.user_id <> who)
    when 'corrections' then (select count(*) from public.place_corrections where user_id = who and status = 'approved')
    when 'founder' then (select count(*) from private.founder where user_id = who)
    when 'mayor' then (select count(distinct place_id) from public.mayorships where user_id = who)
  end, 0)::int;
$$;

create or replace function private.award(who uuid) returns jsonb language sql security definer set search_path = '' as $$
  with fresh as (
    insert into public.user_badges (user_id, badge_id)
    select who, b.id from public.badges b where not b.paused and not exists (select 1 from public.user_badges u where u.user_id = who and u.badge_id = b.id) and private.badge_value(who, b.rule) >= b.target
    on conflict do nothing returning badge_id
  ) select coalesce(jsonb_agg(badge_id), '[]') from fresh;
$$;

/** Pays once for each collection where every place has been visited. */
create or replace function private.finish_collections(who uuid) returns int language plpgsql security definer set search_path = '' as $$
declare c record; total int := 0;
begin
  for c in select id from private.collections k where not exists (select 1 from public.point_transactions t where t.user_id = who and t.action = 'collection' and t.place_id = k.id)
    and not exists (select 1 from unnest(k.place_ids) p where not exists (select 1 from public.checkins v where v.user_id = who and v.place_id = p)) loop
    total := total + private.pay(who, 'collection', c.id);
  end loop;
  return total;
end $$;

/** Most days checked in over the last 30, at least 3, shared with friends, by people who opted in. Ties stay with the current mayor. */
create or replace function private.elect(place text) returns void language plpgsql security definer set search_path = '' as $$
declare best record; now_mayor record;
begin
  if not exists (select 1 from public.places p where p.id = place and p.category <> 'stay') then return; end if;
  select * into now_mayor from public.mayorships m where m.place_id = place and m.ended_at is null;
  select c.user_id, count(distinct (c.created_at at time zone 'America/Edmonton')::date)::int as days into best
    from public.checkins c join public.profiles p on p.id = c.user_id
    where c.place_id = place and c.audience <> 'private' and p.mayor_opt_in and c.created_at > now() - interval '30 days'
    group by c.user_id having count(distinct (c.created_at at time zone 'America/Edmonton')::date) >= 3
    order by days desc, (c.user_id is not distinct from now_mayor.user_id) desc, min(c.created_at) limit 1;
  if best.user_id is not distinct from now_mayor.user_id then
    update public.mayorships set days = best.days where id = now_mayor.id;
    return;
  end if;
  update public.mayorships set ended_at = now() where id = now_mayor.id;
  if best.user_id is not null then
    insert into public.mayorships (place_id, user_id, days) values (place, best.user_id, best.days);
    perform private.notify(best.user_id, 'mayor', null, place);
  end if;
end $$;

create or replace function public.check_in(place text, audience text default 'private', caption text default '', photo text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); rule text; pts int := 0; won jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if not exists (select 1 from public.profiles where id = me and username is not null) then raise exception 'Finish your profile first.' using errcode = 'P0001'; end if;
  if audience is null or audience not in ('members', 'friends', 'private') then raise exception 'Choose who can see this.' using errcode = 'P0001'; end if;
  if audience = 'members' and not exists (select 1 from public.profiles where id = me and discoverable) then raise exception 'Turn on "Let people find me" in Profile first.' using errcode = 'P0001'; end if;
  if audience = 'members' and exists (select 1 from public.places p where p.id = place and p.category = 'stay') then raise exception 'For your safety, a place to stay can only be shared with friends.' using errcode = 'P0001'; end if;
  if char_length(trim(caption)) > 140 then raise exception 'Keep it to 140 characters.' using errcode = 'P0001'; end if;
  if photo is not null and not exists (select 1 from private.uploads u where u.path = check_in.photo and u.user_id = me and u.kind = 'check_in' and u.done) then raise exception 'That photo could not be used.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.places p where p.id = place and p.check_ins_allowed and not p.hidden) then raise exception 'You can''t check in here.' using errcode = 'P0001'; end if;
  if exists (select 1 from private.visits v where v.user_id = me and v.place_id = place and v.at > now() - interval '1 hour') then raise exception 'You already checked in here within the last hour.' using errcode = 'P0001'; end if;
  if (select count(*) from private.visits v where v.user_id = me and v.at > now() - interval '24 hours') >= 20 then raise exception 'That''s a lot of check-ins for one day. Try again tomorrow.' using errcode = 'P0001'; end if;

  -- First visit ever, or one repeat a day, and at most ten paid visits a day.
  if (select count(*) from public.point_transactions t where t.user_id = me and t.points > 0 and t.created_at > now() - interval '24 hours') < 10 then
    if not exists (select 1 from private.visits v where v.user_id = me and v.place_id = place) then rule := 'first_check_in';
    elsif not exists (select 1 from private.visits v where v.user_id = me and v.place_id = place and v.at > now() - interval '20 hours') then rule := 'repeat_check_in'; end if;
  end if;
  insert into private.visits (user_id, place_id) values (me, place);
  insert into public.checkins (user_id, place_id, audience, caption, photo) values (me, place, check_in.audience, trim(check_in.caption), check_in.photo);
  if rule is not null then
    select r.points into pts from public.point_rules r where r.action = rule;
    insert into public.point_transactions (user_id, action, place_id, points) values (me, rule, place, pts);
  end if;
  pts := pts + private.finish_collections(me);
  perform private.elect(place);
  won := private.award(me);
  return jsonb_build_object('points', pts, 'badges', won);
end $$;

create or replace function public.delete_check_in(check_in uuid) returns void language plpgsql security definer set search_path = '' as $$
declare at_place text;
begin
  delete from public.checkins where id = check_in and user_id = private.me() returning place_id into at_place;
  if at_place is not null then perform private.elect(at_place); end if;
end $$;

/** Takes back everything shared so far: check-ins and lists become Only me, a shared location stops, and search no longer finds them. */
create or replace function public.make_all_private() returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); p text;
begin
  update public.checkins set audience = 'private' where user_id = me and audience <> 'private';
  update public.lists set audience = 'private' where user_id = me and audience <> 'private';
  update public.profiles set discoverable = false where id = me;
  delete from private.location_shares where user_id = me;
  for p in select place_id from public.mayorships where user_id = me and ended_at is null loop perform private.elect(p); end loop;
end $$;

-- Reviews and tips: you have to have been there. ------------------------------------------------
create or replace function private.been(who uuid, place text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.visits v where v.user_id = who and v.place_id = place);
$$;

create or replace function public.save_review(place text, stars int, body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); pts int := 0;
begin
  if not private.been(me, place) then raise exception 'Check in here first, then review it.' using errcode = 'P0001'; end if;
  if stars not between 1 and 5 then raise exception 'Choose from 1 to 5 stars.' using errcode = 'P0001'; end if;
  if char_length(trim(body)) not between 10 and 600 then raise exception 'Write between 10 and 600 characters.' using errcode = 'P0001'; end if;
  insert into public.reviews (user_id, place_id, stars, body) values (me, place, save_review.stars, trim(save_review.body))
    on conflict (user_id, place_id) do update set stars = excluded.stars, body = excluded.body, created_at = now();
  if not exists (select 1 from public.point_transactions t where t.user_id = me and t.action = 'review' and t.place_id = place) then pts := private.pay(me, 'review', place); end if;
  return jsonb_build_object('points', pts, 'badges', private.award(me));
end $$;

create or replace function public.delete_review(place text) returns void language sql security definer set search_path = '' as $$
  delete from public.reviews where user_id = private.me() and place_id = place and not hidden;
$$;

create or replace function public.add_tip(place text, body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); pts int := 0;
begin
  if not private.been(me, place) then raise exception 'Check in here first, then leave a tip.' using errcode = 'P0001'; end if;
  if char_length(trim(body)) not between 5 and 200 then raise exception 'Write between 5 and 200 characters.' using errcode = 'P0001'; end if;
  if (select count(*) from public.tips t where t.user_id = me and t.place_id = place) >= 3 then raise exception 'Three tips per place is the limit. Remove one first.' using errcode = 'P0001'; end if;
  insert into public.tips (user_id, place_id, body) values (me, place, trim(add_tip.body));
  if not exists (select 1 from public.point_transactions t where t.user_id = me and t.action = 'tip' and t.place_id = place) then pts := private.pay(me, 'tip', place); end if;
  return jsonb_build_object('points', pts, 'badges', private.award(me));
end $$;

create or replace function public.delete_tip(tip uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.tips where id = tip and user_id = private.me() and not hidden;
$$;

create or replace function public.set_helpful(tip uuid, helpful boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); t record;
begin
  select * into t from public.tips where id = tip and not hidden;
  if t.id is null or t.user_id = me or private.is_blocked(me, t.user_id) then return; end if;
  if not helpful then delete from public.helpful_votes where tip_id = tip and user_id = me; return; end if;
  insert into public.helpful_votes (tip_id, user_id) values (tip, me) on conflict do nothing;
  /* Paid once per voter and tip, even if the vote is taken back and given again. */
  if found and not exists (select 1 from public.point_transactions x where x.user_id = t.user_id and x.action = 'helpful' and x.place_id = tip || ':' || me) then
    perform private.pay(t.user_id, 'helpful', tip || ':' || me);
    perform private.notify(t.user_id, 'helpful', me, t.place_id);
    perform private.award(t.user_id);
  end if;
end $$;

/** Other people get the day something was written, never the time, so a review can't show when someone was there. */
create or replace function private.day_only(at timestamptz, author uuid) returns timestamptz language sql stable set search_path = '' as $$
  select case when author is not distinct from auth.uid() then at else date_trunc('day', at, 'America/Edmonton') + interval '12 hours' end;
$$;

/** Public page for one place. Visitors may read it. People who blocked each other don't see each other's words. */
create or replace function public.place_page(place text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reviews', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'mine', r.user_id is not distinct from auth.uid(), 'by', private.card(r.user_id) - 'username' - 'bio' - 'id', 'stars', r.stars, 'text', r.body, 'at', private.day_only(r.created_at, r.user_id)) order by r.created_at desc), '[]') from (select * from public.reviews where place_id = place and not hidden and (auth.uid() is null or not private.is_blocked(auth.uid(), user_id)) order by created_at desc limit 100) r),
    'tips', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'mine', t.user_id is not distinct from auth.uid(), 'by', private.card(t.user_id) - 'username' - 'bio' - 'id', 'text', t.body, 'at', private.day_only(t.created_at, t.user_id), 'helpful', (select count(*) from public.helpful_votes h where h.tip_id = t.id), 'voted', exists (select 1 from public.helpful_votes h where h.tip_id = t.id and h.user_id = auth.uid())) order by (select count(*) from public.helpful_votes h where h.tip_id = t.id) desc, t.created_at desc), '[]') from (select * from public.tips where place_id = place and not hidden and (auth.uid() is null or not private.is_blocked(auth.uid(), user_id)) order by created_at desc limit 100) t),
    'mayor', (select jsonb_build_object('mine', m.user_id is not distinct from auth.uid(), 'by', private.card(m.user_id) - 'username' - 'bio' - 'id', 'days', case when m.user_id = auth.uid() then m.days end) from public.mayorships m join public.profiles p on p.id = m.user_id where m.place_id = place and m.ended_at is null and p.mayor_opt_in and (auth.uid() is null or not private.is_blocked(auth.uid(), m.user_id))),
    'been', auth.uid() is not null and private.been(auth.uid(), place),
    'my_days', (select count(distinct (c.created_at at time zone 'America/Edmonton')::date) from public.checkins c where c.place_id = place and c.user_id = auth.uid() and c.audience <> 'private' and c.created_at > now() - interval '30 days'),
    'picks', (select count(*) from public.picks k where k.place_id = place),
    'pickers', (select coalesce(jsonb_agg(private.card(k.user_id) order by k.created_at desc), '[]') from public.picks k where auth.uid() is not null and k.place_id = place and private.are_friends(auth.uid(), k.user_id) and private.lets(k.user_id, auth.uid(), 'picks')));
$$;

create or replace function public.ratings() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(place_id, jsonb_build_object('stars', stars, 'count', n)), '{}') from (select place_id, round(avg(stars), 1) stars, count(*) n from public.reviews where not hidden group by place_id) r;
$$;

-- Likes and comments: only on check-ins you may see. ------------------------------------------------
create or replace function public.set_liked(check_in uuid, liked boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); c record;
begin
  if not private.may_see(me, check_in) then return; end if;
  if not liked then delete from public.likes where checkin_id = check_in and user_id = me; return; end if;
  insert into public.likes (checkin_id, user_id) values (check_in, me) on conflict do nothing;
  if found then
    select * into c from public.checkins where id = check_in;
    perform private.notify(c.user_id, 'like', me, c.place_id);
    perform private.award(me);
  end if;
end $$;

create or replace function public.add_comment(check_in uuid, body text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); c record;
begin
  if not private.may_see(me, check_in) then raise exception 'That check-in is no longer there.' using errcode = 'P0001'; end if;
  if char_length(trim(body)) not between 1 and 200 then raise exception 'Write up to 200 characters.' using errcode = 'P0001'; end if;
  if (select count(*) from public.comments m where m.user_id = me and m.created_at > now() - interval '1 hour') >= 30 then raise exception 'Slow down a little. Try again soon.' using errcode = 'P0001'; end if;
  insert into public.comments (checkin_id, user_id, body) values (check_in, me, trim(add_comment.body));
  select * into c from public.checkins where id = check_in;
  perform private.notify(c.user_id, 'comment', me, c.place_id);
  perform private.award(me);
end $$;

/** Yours, or anyone's on your own check-in. */
create or replace function public.delete_comment(comment uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.comments m where m.id = comment and (m.user_id = private.me() or exists (select 1 from public.checkins c where c.id = m.checkin_id and c.user_id = private.me()));
$$;

-- Settings, notifications, location ------------------------------------------------
create or replace function public.mark_read() returns void language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now() where user_id = private.me() and read_at is null;
$$;

create or replace function public.save_settings(mayor boolean, mute text[]) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); m record;
begin
  update public.profiles set mayor_opt_in = mayor, muted = array(select unnest(mute) intersect select unnest('{request,accepted,like,comment,helpful,mayor,correction}'::text[])) where id = me;
  if not mayor then for m in select place_id from public.mayorships where user_id = me and ended_at is null loop perform private.elect(m.place_id); end loop; end if;
end $$;

/** Friends only, rounded to about 100 metres, for 15 minutes to 4 hours. */
create or replace function public.share_location(lat double precision, lon double precision, minutes int) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if minutes not in (15, 60, 240) then raise exception 'Choose how long to share.' using errcode = 'P0001'; end if;
  if not exists (select 1 from private.towns t where abs(t.lat - share_location.lat) < 0.4 and abs(t.lon - share_location.lon) < 0.7) then raise exception 'You can only share from around Westlock or Barrhead.' using errcode = 'P0001'; end if;
  delete from private.location_shares where expires_at < now();
  insert into private.location_shares (user_id, lat, lon, expires_at) values (me, round(share_location.lat::numeric, 3), round(share_location.lon::numeric, 3), now() + make_interval(mins => minutes))
    on conflict (user_id) do update set lat = excluded.lat, lon = excluded.lon, updated_at = now(), expires_at = excluded.expires_at;
end $$;
create or replace function public.stop_sharing() returns void language sql security definer set search_path = '' as $$
  delete from private.location_shares where user_id = private.me() or expires_at < now();
$$;

-- Corrections, reports and moderation ------------------------------------------------
create or replace function public.suggest_correction(place text, body text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if (select count(*) from public.place_corrections c where c.user_id = me and c.created_at > now() - interval '24 hours') >= 10 then raise exception 'You''ve sent a lot today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if char_length(trim(body)) not between 5 and 500 then raise exception 'Tell us what''s wrong, in up to 500 characters.' using errcode = 'P0001'; end if;
  insert into public.place_corrections (user_id, place_id, body) values (me, place, trim(suggest_correction.body));
end $$;

/** Anything reported by three different people is hidden until a moderator looks. */
create or replace function public.report_content(kind text, target uuid, reason text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); owner uuid;
begin
  if (select count(*) from public.reports where reporter = me and created_at > now() - interval '24 hours') >= 10 then raise exception 'You''ve sent a lot of reports today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if char_length(trim(reason)) not between 3 and 500 then raise exception 'Tell us what happened, in up to 500 characters.' using errcode = 'P0001'; end if;
  owner := case kind when 'review' then (select user_id from public.reviews where id = target) when 'tip' then (select user_id from public.tips where id = target)
    when 'comment' then (select m.user_id from public.comments m where m.id = target and private.may_see(me, m.checkin_id)) when 'check_in' then (select c.user_id from public.checkins c where c.id = target and private.may_see(me, c.id))
    when 'list' then (select l.user_id from public.lists l where l.id = target and l.user_id <> me and private.may_open(me, l.user_id) and (l.audience = 'members' or (l.audience = 'friends' and private.are_friends(me, l.user_id)))) end;
  if owner is null then return; end if;
  if exists (select 1 from public.reports r where r.reporter = me and r.target = report_content.target) then return; end if;
  insert into public.reports (reporter, reported, kind, target, reason) values (me, owner, report_content.kind, report_content.target, trim(report_content.reason));
  if (select count(distinct r.reporter) from public.reports r where r.target = report_content.target and r.status = 'open') >= 3 then perform private.hide(kind, target); end if;
end $$;

create or replace function private.hide(kind text, target uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if kind = 'review' then update public.reviews set hidden = true where id = target;
  elsif kind = 'tip' then update public.tips set hidden = true where id = target;
  elsif kind = 'comment' then update public.comments set hidden = true where id = target;
  elsif kind = 'check_in' then update public.checkins set audience = 'private' where id = target;
  elsif kind = 'list' then update public.lists set audience = 'private' where id = target; end if;
end $$;

create or replace function private.moderator() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.moderators where user_id = private.me()) and not private.is_founder(auth.uid()) then raise exception 'Moderators only' using errcode = '42501'; end if;
  return auth.uid();
end $$;

create or replace function public.mod_queue() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.moderator();
  return jsonb_build_object(
    'reports', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'reason', r.reason, 'at', r.created_at, 'about', private.card(r.reported), 'text', case r.kind when 'review' then (select body from public.reviews where id = r.target) when 'tip' then (select body from public.tips where id = r.target) when 'comment' then (select body from public.comments where id = r.target) when 'check_in' then (select caption from public.checkins where id = r.target) when 'list' then (select title from public.lists where id = r.target) end) order by r.created_at), '[]') from public.reports r where r.status = 'open'),
    'corrections', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'place', c.place_id, 'text', c.body, 'at', c.created_at) order by c.created_at), '[]') from public.place_corrections c where c.status = 'open'),
    'suggestions', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'category', g.category, 'address', g.address, 'town', g.town, 'note', g.note, 'owner', g.owner, 'at', g.created_at) order by g.created_at), '[]') from public.place_suggestions g where g.status = 'open'),
    'photos', (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'place', h.place_id, 'path', h.path, 'credit', h.credit, 'status', h.status, 'at', h.created_at) order by h.status desc, h.created_at desc), '[]') from public.place_photos h where h.status in ('pending', 'approved')));
end $$;

create or replace function public.mod_resolve(kind text, item uuid, accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r record; c record;
begin
  perform private.moderator();
  if kind = 'report' then
    update public.reports set status = 'closed' where id = item and status = 'open' returning * into r;
    if r.id is null then return; end if;
    perform private.log(case when accept then 'hid reported ' || r.kind else 'closed report on ' || r.kind end, coalesce(r.target, r.reported)::text, jsonb_build_object('reason', r.reason));
    if accept then perform private.hide(r.kind, r.target); update public.reports set status = 'closed' where target = r.target; end if;
  elsif kind = 'correction' then
    update public.place_corrections set status = case when accept then 'approved' else 'declined' end where id = item and status = 'open' returning * into c;
    if c.id is not null then perform private.log(case when accept then 'approved correction' else 'declined correction' end, c.place_id, jsonb_build_object('text', c.body)); end if;
    if c.id is not null and accept and c.user_id is not null then
      perform private.pay(c.user_id, 'correction', c.place_id);
      perform private.notify(c.user_id, 'correction', null, c.place_id);
      perform private.award(c.user_id);
    end if;
  elsif kind = 'suggestion' and not accept then
    update public.place_suggestions set status = 'declined' where id = item and status = 'open' returning name into r;
    if found then perform private.log('declined suggestion', r.name); end if;
  elsif kind = 'photo' then
    update public.place_photos set status = case when accept then 'approved' else 'declined' end where id = item returning * into c;
    if found then perform private.log(case when accept then 'approved photo' else 'removed photo' end, c.place_id, jsonb_build_object('photo', c.id)); end if;
  end if;
end $$;

-- Suggesting places, and pictures ------------------------------------------------
create or replace function private.switched_on(what text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select value = 'true' from private.app_config where key = what), true);
$$;

drop function if exists public.suggest_place(text, text, text, text, boolean);
create or replace function public.suggest_place(name text, category text, address text, note text default '', owner boolean default false, in_town text default null) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if not private.switched_on('suggestions_on') then raise exception 'Suggestions are closed for now.' using errcode = 'P0001'; end if;
  if (select count(*) from public.place_suggestions g where g.user_id = me and g.created_at > now() - interval '24 hours') >= 5 then raise exception 'That''s five today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if char_length(trim(name)) not between 2 and 60 or char_length(trim(address)) not between 3 and 80 or char_length(note) > 400 then raise exception 'Add a name and a street address.' using errcode = 'P0001'; end if;
  insert into public.place_suggestions (user_id, town, name, category, address, note, owner) values (me, coalesce((select id from private.towns where id = in_town), (select town from public.profiles where id = me)), trim(suggest_place.name), suggest_place.category, trim(suggest_place.address), trim(suggest_place.note), suggest_place.owner);
exception when check_violation then raise exception 'Choose what kind of place it is.' using errcode = 'P0001';
end $$;

/** Step 1 of an upload, asked as the person: may they, and under which random name? */
create or replace function public.upload_slot(kind text, place text default null, credit text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); path text; cap int;
begin
  if not private.switched_on('uploads_on') then raise exception 'Pictures are switched off for now.' using errcode = 'P0001'; end if;
  cap := case kind when 'avatar' then 10 when 'cover' then 10 when 'place' then 10 when 'check_in' then 20 end;
  if cap is null then raise exception 'Unknown kind of picture' using errcode = '42501'; end if;
  if (select count(*) from private.uploads u where u.user_id = me and u.kind = upload_slot.kind and u.at > now() - interval '24 hours') >= cap then raise exception 'You''ve added a lot of pictures today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if kind = 'place' then
    if not exists (select 1 from public.places p where p.id = place and not p.hidden) then raise exception 'That place isn''t here any more.' using errcode = 'P0001'; end if;
    if char_length(trim(coalesce(credit, ''))) not between 2 and 40 then raise exception 'Add who took the photo.' using errcode = 'P0001'; end if;
  end if;
  path := case when kind = 'check_in' then me || '/' else '' end || gen_random_uuid() || '.jpg';
  insert into private.uploads (path, user_id, kind, place_id, credit) values (path, me, upload_slot.kind, case when kind = 'place' then place end, case when kind = 'place' then trim(credit) end);
  return jsonb_build_object('path', path, 'bucket', case kind when 'avatar' then 'avatars' when 'cover' then 'covers' when 'place' then 'place-photos' else 'photos' end);
end $$;

/** Step 2, asked only by the upload function, once it has checked, redrawn and stored the picture. Returns the picture it replaced, from the same bucket. */
create or replace function public.finish_upload(file text) returns text language plpgsql security definer set search_path = '' as $$
declare u record; old text;
begin
  update private.uploads set done = true where path = file and not done and at > now() - interval '10 minutes' returning * into u;
  if u.path is null then raise exception 'No such upload' using errcode = '42501'; end if;
  if u.kind = 'avatar' then
    select avatar into old from public.profiles where id = u.user_id for update;
    update public.profiles set avatar = file where id = u.user_id;
  elsif u.kind = 'cover' then
    select cover into old from public.profiles where id = u.user_id for update;
    update public.profiles set cover = file where id = u.user_id;
  elsif u.kind = 'place' then insert into public.place_photos (user_id, place_id, path, credit) values (u.user_id, u.place_id, file, u.credit); end if;
  return old;
end $$;

/** Forgets a person's pictures and says which files to delete. Also only for the upload function. */
drop function if exists public.forget_files(uuid, boolean);
create or replace function public.forget_files(who uuid, everything boolean, what text default 'avatar') returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('bucket', x.bucket, 'path', x.path)), '[]') into out from (
    select 'avatars' as bucket, avatar as path from public.profiles where id = who and avatar is not null and (everything or what = 'avatar')
    union all select 'covers', cover from public.profiles where id = who and cover is not null and (everything or what = 'cover')
    union all select 'photos', u.path from private.uploads u where everything and u.user_id = who and u.kind = 'check_in' and u.done
    union all select 'place-photos', h.path from public.place_photos h where everything and h.user_id = who) x;
  update public.profiles set avatar = case when everything or what = 'avatar' then null else avatar end, cover = case when everything or what = 'cover' then null else cover end where id = who;
  if everything then delete from public.place_photos where user_id = who; update public.checkins set photo = null where user_id = who; end if;
  return out;
end $$;

/** What the founder has changed since the app was built, plus approved photos. Public. */
create or replace function public.content() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'places', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'category', p.category, 'kind', p.kind, 'about', p.about, 'address', p.address, 'phone', p.phone, 'website', p.website, 'hours', p.hours, 'lat', p.lat, 'lon', p.lon, 'hidden', p.hidden, 'town', p.town, 'locality', p.locality, 'checked', p.checked_on)), '[]') from public.places p where p.edited_at is not null),
    'photos', (select coalesce(jsonb_object_agg(h.place_id, h.list), '{}') from (select place_id, jsonb_agg(jsonb_build_object('path', path, 'credit', credit) order by created_at desc) as list from public.place_photos where status = 'approved' group by place_id) h),
    'badges', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'description', description, 'unlock', unlock, 'target', target, 'paused', paused)), '[]') from public.badges where edited_at is not null),
    'announcement', (select value from private.app_config where key = 'announcement'));
$$;

create or replace function public.report_error(screen text, message text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.myself();
begin
  delete from private.app_errors where at < now() - interval '30 days';
  if (select count(*) from private.app_errors e where e.user_id = me and e.at > now() - interval '24 hours') < 20 then
    insert into private.app_errors (user_id, screen, message) values (me, left(report_error.screen, 40), left(report_error.message, 300));
  end if;
end $$;

-- Founder administration ------------------------------------------------
create or replace function public.admin_home() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.boss();
  if not exists (select 1 from private.audit_log l where l.actor = auth.uid() and l.action = 'opened the console' and l.at > now() - interval '1 hour') then perform private.log('opened the console', null); end if;
  return jsonb_build_object(
    'stats', jsonb_build_object(
      'people', (select count(*) from public.profiles where username is not null), 'new_people', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
      'active', (select count(distinct user_id) from private.visits where at > now() - interval '7 days'), 'paused', (select count(*) from public.profiles where suspended_at is not null),
      'check_ins', (select count(*) from public.checkins), 'reviews', (select count(*) from public.reviews), 'tips', (select count(*) from public.tips), 'places', (select count(*) from public.places where not hidden), 'badges', (select count(*) from public.user_badges)),
    'health', jsonb_build_object('database_mb', round(pg_database_size(current_database()) / 1048576.0, 1), 'files', (select count(*) from storage.objects), 'uploads', (select count(*) from private.uploads where at > now() - interval '24 hours'), 'failed_uploads', (select count(*) from private.uploads where not done and at between now() - interval '24 hours' and now() - interval '10 minutes'),
      'errors', (select coalesce(jsonb_agg(jsonb_build_object('screen', screen, 'message', message, 'at', at, 'times', times)), '[]') from (select screen, message, max(at) as at, count(*) as times from private.app_errors where at > now() - interval '7 days' group by 1, 2 order by 3 desc limit 20) e)),
    'log', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'at', l.at, 'by', (select username from public.profiles where id = l.actor), 'action', l.action, 'target', l.target, 'detail', l.detail) order by l.id desc), '[]') from (select * from private.audit_log order by id desc limit 100) l),
    'config', (select jsonb_object_agg(key, value) from private.app_config),
    'points', (select jsonb_object_agg(action, points) from public.point_rules));
end $$;

/** Accounts, without emails, check-ins or locations. */
create or replace function public.admin_people(search text default '') returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.boss();
  return (select coalesce(jsonb_agg(private.card(p.id) || jsonb_build_object('cover', p.cover, 'town', p.town, 'joined', p.created_at, 'paused', p.suspended_at, 'moderator', exists (select 1 from private.moderators m where m.user_id = p.id),
      'today', (select count(*) from private.visits v where v.user_id = p.id and v.at > now() - interval '24 hours'), 'reports', (select count(*) from public.reports r where r.reported = p.id)) order by p.created_at desc), '[]')
    from (select * from public.profiles where username is not null and (search = '' or username like lower(replace(replace(search, '%', ''), '_', '\_')) || '%') order by created_at desc limit 100) p);
end $$;

create or replace function public.admin_set_person(who uuid, change text, reason text default '') returns text language plpgsql security definer set search_path = '' as $$
declare old text; u text;
begin
  perform private.boss();
  if private.is_founder(who) then raise exception 'The founder account can''t be changed here.' using errcode = 'P0001'; end if;
  select username, case when change = 'remove cover' then cover else avatar end into u, old from public.profiles where id = who;
  if u is null then raise exception 'That account is gone.' using errcode = 'P0001'; end if;
  if change = 'pause' then
    if char_length(trim(reason)) < 3 then raise exception 'Write down why.' using errcode = 'P0001'; end if;
    update public.profiles set suspended_at = coalesce(suspended_at, now()) where id = who;
    delete from private.location_shares where user_id = who;
    delete from private.moderators where user_id = who;
  elsif change = 'restore' then update public.profiles set suspended_at = null where id = who;
  elsif change = 'remove picture' then update public.profiles set avatar = null where id = who;
  elsif change = 'remove cover' then update public.profiles set cover = null where id = who;
  elsif change = 'add moderator' then insert into private.moderators values (who) on conflict do nothing;
  elsif change = 'remove moderator' then delete from private.moderators where user_id = who;
  else raise exception 'Unknown change' using errcode = '42501'; end if;
  perform private.log(change, u, jsonb_build_object('reason', left(reason, 300)));
  return case when change in ('remove picture', 'remove cover') then old end;
end $$;

create or replace function public.admin_save_place(place text, data jsonb, suggestion uuid default null) returns text language plpgsql security definer set search_path = '' as $$
declare slug text := place; before jsonb; n text := trim(data ->> 'name'); t private.towns;
begin
  perform private.boss();
  if char_length(coalesce(n, '')) not between 2 and 60 then raise exception 'The name needs 2 to 60 characters.' using errcode = 'P0001'; end if;
  if char_length(coalesce(data ->> 'kind', '')) not between 2 and 40 or char_length(coalesce(data ->> 'address', '')) not between 3 and 80 or char_length(coalesce(data ->> 'about', '')) > 240 then raise exception 'Check the kind, address and description.' using errcode = 'P0001'; end if;
  if coalesce(data ->> 'website', '') <> '' and data ->> 'website' !~ '^https?://[^[:space:]"<>]{4,190}$' then raise exception 'A website starts with https://' using errcode = 'P0001'; end if;
  if coalesce(data ->> 'phone', '') <> '' and data ->> 'phone' !~ '^[0-9 ()+-]{7,20}$' then raise exception 'That phone number doesn''t look right.' using errcode = 'P0001'; end if;
  if jsonb_array_length(coalesce(data -> 'hours', '[]')) > 8 then raise exception 'Up to 8 lines of hours.' using errcode = 'P0001'; end if;
  select * into t from private.towns where id = coalesce(data ->> 'town', (select p.town from public.places p where p.id = admin_save_place.place), 'westlock');
  if t.id is null or abs(t.lat - (data ->> 'lat')::float8) > 0.4 or abs(t.lon - (data ->> 'lon')::float8) > 0.7 then raise exception 'The pin needs to be in or near the town.' using errcode = 'P0001'; end if;
  if slug is null then
    slug := left(trim(both '-' from regexp_replace(lower(n), '[^a-z0-9]+', '-', 'g')), 30);
    if slug = '' or exists (select 1 from public.places where id = slug) then slug := left(slug, 24) || '-' || substr(gen_random_uuid()::text, 1, 4); end if;
  end if;
  select to_jsonb(p) into before from public.places p where id = slug;
  insert into public.places (id, town, locality, name, category, lat, lon, source, status, checked_on, kind, about, address, phone, website, hours, check_ins_allowed, edited_at)
    values (slug, t.id, case when data ->> 'rural' = 'true' then t.county else t.name end, n, data ->> 'category', (data ->> 'lat')::float8, (data ->> 'lon')::float8, 'around', 'local', current_date, trim(data ->> 'kind'), trim(coalesce(data ->> 'about', '')), trim(data ->> 'address'), nullif(trim(data ->> 'phone'), ''), nullif(trim(data ->> 'website'), ''),
      array(select left(trim(h), 60) from jsonb_array_elements_text(coalesce(data -> 'hours', '[]')) h where trim(h) <> ''), coalesce((data ->> 'check_ins')::boolean, true), now())
    on conflict (id) do update set town = excluded.town, locality = excluded.locality, name = excluded.name, category = excluded.category, lat = excluded.lat, lon = excluded.lon, checked_on = excluded.checked_on, kind = excluded.kind, about = excluded.about, address = excluded.address,
      phone = excluded.phone, website = excluded.website, hours = excluded.hours, check_ins_allowed = excluded.check_ins_allowed, edited_at = now();
  if suggestion is not null then update public.place_suggestions set status = 'approved' where id = suggestion; end if;
  perform private.log(case when before is null then 'added place' else 'edited place' end, slug, jsonb_build_object('before', before, 'after', data));
  return slug;
exception when check_violation or not_null_violation then raise exception 'Check the category and the pin.' using errcode = 'P0001';
end $$;

/** Closed or duplicate places are hidden, not erased, so people keep their stamps and it can be undone. */
create or replace function public.admin_hide_place(place text, hide_it boolean, reason text default '') returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.boss();
  if hide_it and char_length(trim(reason)) < 3 then raise exception 'Write down why.' using errcode = 'P0001'; end if;
  update public.places set hidden = hide_it, edited_at = now() where id = place;
  if found then perform private.log(case when hide_it then 'removed place' else 'restored place' end, place, jsonb_build_object('reason', left(reason, 300))); end if;
end $$;

create or replace function public.admin_save_badge(badge text, new_name text, new_description text, new_unlock text, new_target int, pause boolean) returns void language plpgsql security definer set search_path = '' as $$
declare before jsonb;
begin
  perform private.boss();
  if badge = 'founder' then raise exception 'The Founder badge can''t be changed.' using errcode = 'P0001'; end if;
  if char_length(trim(new_name)) not between 2 and 32 or char_length(trim(new_description)) not between 2 and 100 or char_length(trim(new_unlock)) not between 4 and 100 or new_target not between 1 and 1000 then raise exception 'Check the words and the number.' using errcode = 'P0001'; end if;
  select to_jsonb(b) into before from public.badges b where id = badge;
  if before is null then return; end if;
  update public.badges set name = trim(new_name), description = trim(new_description), unlock = trim(new_unlock), target = new_target, paused = pause, edited_at = now() where id = badge;
  perform private.log('edited badge', badge, jsonb_build_object('before', before, 'target', new_target, 'paused', pause));
end $$;

create or replace function public.admin_save_config(announcement text, uploads boolean, suggestions boolean, points jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.boss();
  if char_length(announcement) > 160 then raise exception 'Keep the announcement to 160 characters.' using errcode = 'P0001'; end if;
  if exists (select 1 from jsonb_each_text(points) x where x.value !~ '^[0-9]{1,3}$' or x.value::int > 100) then raise exception 'Points go from 0 to 100.' using errcode = 'P0001'; end if;
  update private.app_config set value = to_jsonb(trim(admin_save_config.announcement)) where key = 'announcement';
  update private.app_config set value = to_jsonb(uploads) where key = 'uploads_on';
  update private.app_config set value = to_jsonb(suggestions) where key = 'suggestions_on';
  update public.point_rules r set points = x.value::int from jsonb_each_text(admin_save_config.points) x where r.action = x.key;
  perform private.log('changed settings', null, jsonb_build_object('announcement', announcement, 'uploads', uploads, 'suggestions', suggestions, 'points', points));
end $$;


create or replace function public.badge_progress() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_object_agg(id, least(target, private.badge_value(private.me(), rule))) from public.badges;
$$;

/** Always answers the same way, so it can't be used to find out who has an account. Asking again does nothing until the first request is cancelled or a month old. */
create or replace function public.send_friend_request(to_username text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); them uuid; u text := lower(trim(leading '@' from trim(to_username)));
begin
  if not exists (select 1 from public.profiles where id = me and username is not null) then raise exception 'Finish your profile first.' using errcode = 'P0001'; end if;
  if (select count(*) from private.asked where from_id = me and at > now() - interval '24 hours') >= 20 then raise exception 'You''ve sent a lot of requests today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if u !~ '^[a-z0-9_]{3,20}$' then return; end if;
  select id into them from public.profiles where username = u;
  if them = me or private.are_friends(me, them) then return; end if;
  if exists (select 1 from private.asked k where k.from_id = me and k.username = u and k.cancelled_at is null and k.at > now() - interval '30 days') then return; end if;
  if exists (select 1 from public.friend_requests where from_id = them and to_id = me) then
    perform public.answer_friend_request(them, true);
    return;
  end if;
  insert into private.asked (from_id, username, to_id) values (me, u, them) on conflict (from_id, username) do update set to_id = excluded.to_id, at = now(), cancelled_at = null;
  if them is null or private.is_blocked(me, them) then return; end if;
  insert into public.friend_requests (from_id, to_id) values (me, them) on conflict do nothing;
  if found then perform private.notify(them, 'request', me); end if;
end $$;

create or replace function public.cancel_friend_request(to_username text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); them uuid;
begin
  update private.asked set cancelled_at = now() where from_id = me and username = lower(to_username) and cancelled_at is null returning to_id into them;
  delete from public.friend_requests where from_id = me and to_id = them;
  delete from public.notifications where user_id = them and actor = me and kind = 'request' and read_at is null;
end $$;

create or replace function public.answer_friend_request(sender uuid, accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  delete from public.friend_requests where from_id = sender and to_id = me;
  if not found then raise exception 'That request is no longer there.' using errcode = 'P0001'; end if;
  if accept and not private.is_blocked(me, sender) then
    delete from private.asked where (from_id = sender and to_id = me) or (from_id = me and to_id = sender);
    insert into public.friendships (a, b) values (least(me, sender), greatest(me, sender)) on conflict do nothing;
    perform private.notify(sender, 'accepted', me);
    perform private.award(me);
    perform private.award(sender);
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
    delete from private.asked where from_id = me and to_id = person;
  else delete from public.blocks where blocker = me and blocked = person; end if;
end $$;

create or replace function public.report_person(person uuid, reason text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if (select count(*) from public.reports where reporter = me and created_at > now() - interval '24 hours') >= 10 then raise exception 'You''ve sent a lot of reports today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if char_length(trim(reason)) not between 3 and 500 then raise exception 'Tell us what happened, in up to 500 characters.' using errcode = 'P0001'; end if;
  insert into public.reports (reporter, reported, reason) values (me, person, trim(report_person.reason));
end $$;

-- Finding people, and fuller profiles ------------------------------------------------
/** By name or username. Finds your friends, and people who chose to be found. Nobody else, and no hint that they exist. */
create or replace function public.find_people(q text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); w text := lower(trim(leading '@' from trim(q))); safe text;
begin
  if char_length(w) not between 2 and 40 then return '[]'; end if;
  perform private.pace(me);
  safe := replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_');
  return (select coalesce(jsonb_agg(private.found(x.id, me) order by x.rank, x.display_name), '[]') from (
    select p.id, p.display_name, case when p.username = w then 0 when p.username like safe || '%' then 1 when lower(p.display_name) like safe || '%' then 2 else 3 end as rank
    from public.profiles p
    where p.id <> me and p.onboarded_at is not null and (p.username like safe || '%' or lower(p.display_name) like safe || '%' or lower(p.display_name) like '% ' || safe || '%' or (char_length(w) >= 3 and (p.username like '%' || safe || '%' or lower(p.display_name) like '%' || safe || '%')))
      and ((p.discoverable and p.adult_confirmed_at is not null) or private.are_friends(me, p.id)) and private.may_open(me, p.id)
    order by rank, p.display_name limit 20) x);
end $$;

/** People who chose to be found: friends of friends, people in your town, and newcomers. Real accounts only, or nothing. */
create or replace function public.people_home() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); home text; out jsonb;
begin
  perform private.pace(me);
  select town into home from public.profiles where id = me;
  with open as materialized (
    select p.id, p.town, p.created_at, private.mutual(p.id, me) as shared from public.profiles p
    where p.discoverable and p.id <> me and p.onboarded_at is not null and private.may_open(me, p.id) and not private.are_friends(me, p.id)
      and not exists (select 1 from public.friend_requests r where r.from_id = p.id and r.to_id = me)
    order by p.created_at desc limit 300)
  select jsonb_build_object(
    'mutual', (select coalesce(jsonb_agg(private.found(id, me) order by shared desc), '[]') from (select * from open where shared > 0 order by shared desc limit 12) a),
    'town', (select coalesce(jsonb_agg(private.found(id, me) order by created_at desc), '[]') from (select * from open where town = home and private.lets(id, me, 'town') order by created_at desc limit 12) b),
    'new', (select coalesce(jsonb_agg(private.found(id, me) order by created_at desc), '[]') from (select * from open where created_at > now() - interval '30 days' order by created_at desc limit 12) c)) into out;
  return out;
end $$;

/** Badges tied to one place or kind of place, one date or a time of day would give away a visit, so only their owner sees those. */
create or replace function private.safe_badge(badge text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.badges where id = badge and rule ->> 'kind' in ('checkins', 'distinct', 'days', 'weeks', 'categories', 'seasons', 'photos', 'friends', 'saves', 'reviews', 'tips', 'helpful', 'comments', 'likes', 'corrections', 'mayor', 'founder'));
$$;

/**
  One profile, already cut down to what this viewer may see. Missing, blocked, paused and hidden people all look the same.
  Friends see shared check-ins for 30 days. Everyone else sees public ones from the next day, once per place and without the time,
  so they can't tell where someone is now or where they go every day.
*/
create or replace function public.person_page(who uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); p public.profiles; mine boolean := who = private.myself(); pals boolean; l_about boolean; l_friends boolean; l_saved boolean; l_picks boolean; l_badges boolean; l_words boolean;
begin
  if not private.may_open(me, who) then return null; end if;
  if not mine then perform private.pace(me); end if;
  select * into p from public.profiles where id = who;
  pals := private.are_friends(me, who);
  l_about := private.lets(who, me, 'about'); l_friends := private.lets(who, me, 'friends'); l_saved := private.lets(who, me, 'saved');
  l_picks := private.lets(who, me, 'picks'); l_badges := private.lets(who, me, 'badges'); l_words := private.lets(who, me, 'words');
  return private.found(who, me) || jsonb_build_object(
    'cover', p.cover,
    'about', case when l_about then jsonb_build_object('interests', to_jsonb(p.interests), 'kinds', to_jsonb(p.favourite_kinds), 'places', to_jsonb(p.favourite_places), 'links', p.links) end,
    'friends', case when l_friends then jsonb_build_object('count', (select count(*) from private.friends_of(who)), 'people', (select coalesce(jsonb_agg(private.card(f)), '[]') from (select f from private.friends_of(who) f where f <> me and private.may_open(me, f) limit 60) x)) end,
    'mutual_people', case when mine then '[]' else (select coalesce(jsonb_agg(private.card(f)), '[]') from (select f from private.friends_of(who) f where f in (select private.friends_of(me)) limit 12) x) end,
    'points', case when l_badges then (select coalesce(sum(points), 0) from public.point_transactions where user_id = who) end,
    'badges', case when l_badges then (select coalesce(jsonb_agg(b.badge_id order by b.earned_at desc), '[]') from public.user_badges b where b.user_id = who and (mine or private.safe_badge(b.badge_id))) end,
    'mayor', case when l_badges and (mine or p.mayor_opt_in) then (select coalesce(jsonb_agg(m.place_id), '[]') from public.mayorships m where m.user_id = who and m.ended_at is null) end,
    'picks', case when l_picks then (select coalesce(jsonb_agg(k.place_id order by k.created_at desc), '[]') from public.picks k where k.user_id = who) end,
    'saved', case when l_saved then (select coalesce(jsonb_agg(v.place_id order by v.created_at desc), '[]') from public.saved_places v where v.user_id = who) end,
    'lists', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title, 'audience', l.audience, 'places', to_jsonb(l.place_ids)) order by l.created_at desc), '[]') from public.lists l where l.user_id = who and (mine or l.audience = 'members' or (l.audience = 'friends' and pals))),
    'timeline', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('kind', t.kind, 'at', case when mine or (pals and t.kind = 'check_in') then t.at else private.day_only(t.at, who) end, 'place', t.place, 'badge', t.badge, 'text', t.words, 'stars', t.stars, 'audience', case when mine then t.audience end)) order by t.at desc), '[]') from (
      select * from (
        select 'check_in' as kind, c.created_at as at, c.place_id as place, null::text as badge, nullif(c.caption, '') as words, null::int as stars, c.audience from public.checkins c
          where c.user_id = who and (mine or (pals and c.audience <> 'private' and c.created_at > now() - interval '30 days'))
        union all (select distinct on (c.place_id) 'check_in', c.created_at, c.place_id, null, nullif(c.caption, ''), null, null from public.checkins c
          where c.user_id = who and not mine and not pals and c.audience = 'members' and p.discoverable and c.created_at > now() - interval '90 days' and (c.created_at at time zone 'America/Edmonton')::date < (now() at time zone 'America/Edmonton')::date
          order by c.place_id, c.created_at desc)
        union all select 'badge', b.earned_at, null, b.badge_id, null, null, null from public.user_badges b where b.user_id = who and l_badges and (mine or private.safe_badge(b.badge_id))
        union all select 'mayor', m.since, m.place_id, null, null, null, null from public.mayorships m where m.user_id = who and m.ended_at is null and l_badges and (mine or p.mayor_opt_in)
        union all select 'pick', k.created_at, k.place_id, null, null, null, null from public.picks k where k.user_id = who and l_picks
        union all select 'save', v.created_at, v.place_id, null, null, null, null from public.saved_places v where v.user_id = who and l_saved
        union all select 'list', l.created_at, null, null, l.title, null, l.audience from public.lists l where l.user_id = who and (mine or l.audience = 'members' or (l.audience = 'friends' and pals))
        union all select 'photo', h.created_at, h.place_id, null, null, null, null from public.place_photos h where h.user_id = who and h.status = 'approved' and l_words
        union all select 'review', r.created_at, r.place_id, null, r.body, r.stars, null from public.reviews r where r.user_id = who and not r.hidden and l_words
        union all select 'tip', i.created_at, i.place_id, null, i.body, null, null from public.tips i where i.user_id = who and not i.hidden and l_words
      ) every_event order by at desc limit 60) t));
end $$;

create or replace function public.save_about(new_interests text[], kinds text[], favourites text[], new_links jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); site text := trim(coalesce(new_links ->> 'website', '')); insta text := trim(leading '@' from trim(coalesce(new_links ->> 'instagram', ''))); face text := trim(coalesce(new_links ->> 'facebook', ''));
begin
  if cardinality(new_interests) > 8 or not new_interests <@ '{coffee,cooking,baking,hiking,camping,fishing,hunting,gardening,farming,horses,dogs,hockey,curling,golf,swimming,cycling,skating,running,fitness,music,movies,books,art,crafts,photography,history,games,cars,volunteering,travel}'::text[] then raise exception 'Choose up to 8 interests from the list.' using errcode = 'P0001'; end if;
  if not kinds <@ '{food,outdoors,shopping,recreation,culture,stay}'::text[] then raise exception 'Choose from the list.' using errcode = 'P0001'; end if;
  if cardinality(favourites) > 6 or exists (select 1 from unnest(favourites) f where not exists (select 1 from public.places where id = f)) then raise exception 'Choose up to 6 favourite places.' using errcode = 'P0001'; end if;
  if site <> '' and (char_length(site) > 120 or site !~ '^https://([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}(/[A-Za-z0-9/_.~%?=&#+-]*)?$') then raise exception 'A website starts with https:// and is at most 120 characters.' using errcode = 'P0001'; end if;
  if insta <> '' and insta !~ '^[A-Za-z0-9._]{1,30}$' then raise exception 'Enter only your Instagram name, without a link.' using errcode = 'P0001'; end if;
  if face <> '' and face !~ '^[A-Za-z0-9.]{3,50}$' then raise exception 'Enter only your Facebook name, without a link.' using errcode = 'P0001'; end if;
  update public.profiles set interests = array(select distinct unnest(new_interests)), favourite_kinds = array(select distinct unnest(kinds)), favourite_places = favourites,
    links = jsonb_strip_nulls(jsonb_build_object('website', nullif(site, ''), 'instagram', nullif(insta, ''), 'facebook', nullif(face, ''))) where id = me;
end $$;

/** Who may find you, and who sees each part of your profile. */
create or replace function public.save_visibility(find_me boolean, parts jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if find_me and not exists (select 1 from public.profiles where id = me and adult_confirmed_at is not null) then raise exception 'You need to be 18 or older to use around.' using errcode = 'P0001'; end if;
  if jsonb_typeof(parts) is distinct from 'object' or exists (select 1 from jsonb_each_text(parts) x where x.key not in ('about', 'town', 'friends', 'saved', 'picks', 'badges', 'words') or x.value is null or x.value not in ('private', 'friends', 'members')) then raise exception 'Choose from the list.' using errcode = 'P0001'; end if;
  update public.profiles set discoverable = find_me, shows = shows || parts where id = me;
end $$;

/** Recommending a place. You have to have been there. */
create or replace function public.set_pick(place text, keep boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if not keep then delete from public.picks where user_id = me and place_id = place; return; end if;
  if not private.been(me, place) then raise exception 'Check in here first, then recommend it.' using errcode = 'P0001'; end if;
  if (select count(*) from public.picks where user_id = me) >= 50 then raise exception 'You can recommend up to 50 places.' using errcode = 'P0001'; end if;
  insert into public.picks (user_id, place_id) values (me, place) on conflict do nothing;
end $$;

create or replace function public.save_list(list uuid, title text, places text[], audience text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); out uuid;
begin
  if char_length(trim(title)) not between 2 and 40 then raise exception 'Give it a name of 2 to 40 characters.' using errcode = 'P0001'; end if;
  if audience is null or audience not in ('members', 'friends', 'private') then raise exception 'Choose who can see this.' using errcode = 'P0001'; end if;
  if coalesce(cardinality(places), 0) not between 1 and 30 or cardinality(places) <> (select count(distinct p.id) from public.places p where p.id = any (places)) then raise exception 'Choose between 1 and 30 places.' using errcode = 'P0001'; end if;
  if list is null then
    perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
    if (select count(*) from public.lists l where l.user_id = me) >= 20 then raise exception 'Twenty collections is the limit. Delete one first.' using errcode = 'P0001'; end if;
    insert into public.lists (user_id, title, audience, place_ids) values (me, trim(save_list.title), save_list.audience, places) returning id into out;
  else
    update public.lists l set title = trim(save_list.title), audience = save_list.audience, place_ids = places where l.id = list and l.user_id = me returning l.id into out;
    if out is null then raise exception 'That collection is no longer there.' using errcode = 'P0001'; end if;
  end if;
  return out;
end $$;
create or replace function public.delete_list(list uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.lists where id = list and user_id = private.me();
$$;

create or replace function private.may_see_cover(file text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.cover = file and private.may_open(auth.uid(), p.id));
$$;

create or replace function public.export_my_data() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('exported_at', now(),
    'email', (select email from auth.users where id = private.myself()),
    'profile', (select to_jsonb(p) from public.profiles p where id = private.myself()),
    'check_ins', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.checkins c where user_id = private.myself()),
    'visits', (select coalesce(jsonb_agg(to_jsonb(v)), '[]') from private.visits v where user_id = private.myself()),
    'saved_places', (select coalesce(jsonb_agg(place_id), '[]') from public.saved_places where user_id = private.myself()),
    'points', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.point_transactions t where user_id = private.myself()),
    'badges', (select coalesce(jsonb_agg(to_jsonb(b)), '[]') from public.user_badges b where user_id = private.myself()),
    'reviews', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from public.reviews r where user_id = private.myself()),
    'suggested_places', (select coalesce(jsonb_agg(to_jsonb(g)), '[]') from public.place_suggestions g where user_id = private.myself()),
    'place_photos', (select coalesce(jsonb_agg(to_jsonb(h)), '[]') from public.place_photos h where user_id = private.myself()),
    'tips', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.tips t where user_id = private.myself()),
    'comments', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.comments m where user_id = private.myself()),
    'likes', (select coalesce(jsonb_agg(checkin_id), '[]') from public.likes where user_id = private.myself()),
    'mayorships', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.mayorships m where user_id = private.myself()),
    'recommended_places', (select coalesce(jsonb_agg(place_id), '[]') from public.picks where user_id = private.myself()),
    'lists', (select coalesce(jsonb_agg(to_jsonb(l)), '[]') from public.lists l where user_id = private.myself()),
    'friend_requests_sent', (select coalesce(jsonb_agg(jsonb_build_object('username', k.username, 'at', k.at, 'cancelled_at', k.cancelled_at)), '[]') from private.asked k where from_id = private.myself()),
    'shared_location', (select to_jsonb(l) from private.location_shares l where user_id = private.myself()),
    'reports_you_sent', (select coalesce(jsonb_agg(to_jsonb(r) - 'reported'), '[]') from public.reports r where reporter = private.myself()));
$$;

/** Removes the login and, through it, every row that belongs to this person. */
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if private.is_founder(private.myself()) then raise exception 'The founder account can''t be deleted from inside the app.' using errcode = 'P0001'; end if;
  delete from auth.users where id = private.myself();
end $$;

-- Only signed-in people may call these, and nobody may call the helpers directly.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' or (n.nspname = 'public' and p.proname in ('my_state','save_profile','finish_onboarding','set_saved','check_in','delete_check_in','badge_progress','send_friend_request','answer_friend_request','remove_friend','set_blocked','report_person','export_my_data','delete_my_account','make_all_private','save_review','delete_review','add_tip','delete_tip','set_helpful','place_page','ratings','set_liked','add_comment','delete_comment','mark_read','save_settings','share_location','stop_sharing','suggest_correction','report_content','mod_queue','mod_resolve','suggest_place','upload_slot','finish_upload','forget_files','content','report_error','admin_home','admin_people','admin_set_person','admin_save_place','admin_hide_place','admin_save_badge','admin_save_config','cancel_friend_request','find_people','people_home','person_page','save_about','save_visibility','set_pick','save_list','delete_list')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
-- The check-in policy needs this one helper.
grant usage on schema private to authenticated;
grant execute on function private.are_friends(uuid, uuid) to authenticated;
-- Visitors may read a place's public page and ratings.
grant execute on function public.place_page(text), public.ratings(), public.content() to anon;
-- Only the upload function, which holds the service key on the server, may call these.
revoke all on function public.finish_upload(text), public.forget_files(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.finish_upload(text), public.forget_files(uuid, boolean, text) to service_role;

-- Photos: a private bucket. You add to your own folder; friends see photos on check-ins you share.
create or replace function private.may_see_photo(file text) returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(file, '/', 1) = auth.uid()::text or exists (select 1 from public.checkins c where c.photo = file and private.may_see(auth.uid(), c.id));
$$;
drop policy if exists "around: add own photos" on storage.objects;
drop function if exists private.photo_room();
revoke all on function private.may_see_photo(text) from public, anon;
grant execute on function private.may_see_photo(text) to authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', false, 1048576, '{image/jpeg}')
  on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = '{image/jpeg}';
drop policy if exists "around: see allowed photos" on storage.objects;
drop policy if exists "around: add own photos" on storage.objects;
drop policy if exists "around: remove own photos" on storage.objects;
create policy "around: see allowed photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and private.may_see_photo(name));
create policy "around: remove own photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and split_part(name, '/', 1) = (select auth.uid())::text);

-- Nobody uploads straight to storage: supabase/functions/upload checks and redraws every picture first.
-- avatars: public addresses with random names, but no listing. place-photos: private until approved.
-- covers: private. Only people who may open the profile can load its cover.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('avatars', 'avatars', true, 1048576, '{image/jpeg}'), ('place-photos', 'place-photos', false, 1048576, '{image/jpeg}'), ('covers', 'covers', false, 1048576, '{image/jpeg}')
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create or replace function private.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_founder(auth.uid()) or exists (select 1 from private.moderators where user_id = auth.uid());
$$;
create or replace function private.may_see_place_photo(file text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.place_photos h where h.path = file and (h.status = 'approved' or h.user_id = auth.uid())) or private.is_staff();
$$;
revoke all on function private.may_see_place_photo(text), private.is_staff() from public, anon, authenticated;
grant usage on schema private to anon;
grant execute on function private.may_see_place_photo(text) to anon, authenticated;
grant execute on function private.is_staff() to authenticated;
revoke all on function private.may_see_cover(text) from public, anon;
grant execute on function private.may_see_cover(text) to authenticated;
drop policy if exists "around: see allowed covers" on storage.objects;
create policy "around: see allowed covers" on storage.objects for select to authenticated using (bucket_id = 'covers' and (private.may_see_cover(name) or private.is_staff()));
drop policy if exists "around: see place photos" on storage.objects;
drop policy if exists "around: staff see avatars" on storage.objects;
drop policy if exists "around: staff remove pictures" on storage.objects;
create policy "around: see place photos" on storage.objects for select to anon, authenticated using (bucket_id = 'place-photos' and private.may_see_place_photo(name));
create policy "around: staff see avatars" on storage.objects for select to authenticated using (bucket_id = 'avatars' and private.is_staff());
create policy "around: staff remove pictures" on storage.objects for delete to authenticated using (bucket_id in ('avatars', 'place-photos', 'covers') and private.is_staff());

-- Places --------------------------------------------------------------------------------
insert into public.places (id, town, locality, name, category, lat, lon, source, status, checked_on) values
  ('kerris','westlock','Westlock','Kerri''s Cafe and Bakery','food', 54.154216, -113.860685, 'https://kerriscafeandbakery.com','official','2026-12-31'),
  ('bloom','westlock','Westlock','Bloom Bake Shop','food', 54.155212, -113.861655, 'https://www.westlock.ca/business-development/shop-local/bloom-bake-shop/','official','2026-12-31'),
  ('basiles','westlock','Westlock','Basile''s 2 for 1 Pizza & Pasta','food', 54.158598, -113.850564, 'https://www.westlock.ca/business-development/shop-local/basiles-2for1-pizza-pasta/','official','2026-12-31'),
  ('ramzis','westlock','Westlock','Ramzi''s Burger & Pizza','food', 54.154358, -113.850687, 'https://www.bbb.org/ca/ab/barrhead/category/restaurants','local','2026-12-31'),
  ('apollo','westlock','Westlock','Apollo Pizza','food', 54.163539, -113.849613, 'https://www.restaurantji.com/ab/westlock/','local','2026-12-31'),
  ('alberta-cafe','westlock','Westlock','Alberta Cafe','food', 54.154376, -113.860719, 'https://www.restaurantji.com/ab/westlock/','local','2026-12-31'),
  ('boston-pizza','westlock','Westlock','Boston Pizza','food', 54.151861, -113.829565, 'https://bostonpizza.com/westlock','local','2026-12-31'),
  ('subway','westlock','Westlock','Subway','food', 54.15222, -113.853494, 'https://restaurants.subway.com/canada/ab/westlock/10211-100-st','official','2026-12-31'),
  ('aw','westlock','Westlock','A&W','food', 54.154908, -113.851368, 'https://www.openstreetmap.org/way/1304360317','mapped','2026-12-31'),
  ('mcdonalds','westlock','Westlock','McDonald''s','food', 54.152579, -113.842746, 'https://www.openstreetmap.org/way/700519369','mapped','2026-12-31'),
  ('sobeys','westlock','Westlock','Sobeys','shopping', 54.151681, -113.859753, 'https://www.openstreetmap.org/way/444066697','mapped','2027-01-01'),
  ('independent','westlock','Westlock','Your Independent Grocer','shopping', 54.149957, -113.831044, 'https://www.openstreetmap.org/way/541437640','mapped','2027-01-01'),
  ('butcher','westlock','Westlock','Westlock Butcher Shop','shopping', 54.154215, -113.863142, 'https://www.westlock.ca/business-development/shop-local/westlock-butcher-shop/','official','2026-12-31'),
  ('am-clothing','westlock','Westlock','A&M Clothing & Shoes','shopping', 54.155239, -113.861685, 'https://amclothingshoes.ca/pages/hours-location','official','2027-01-01'),
  ('lous','westlock','Westlock','Lou''s Pastimes & Treasures','shopping', 54.155778, -113.862053, 'https://www.westlock.ca/business-development/shop-local/lous-pastimes-treasures/','official','2026-12-31'),
  ('red-apple','westlock','Westlock','Red Apple','shopping', 54.156214, -113.862797, 'https://www.openstreetmap.org/way/444066696','mapped','2027-01-01'),
  ('belvedere','westlock','Westlock','Belvedere Park','outdoors', 54.158365, -113.833138, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('eastglen','westlock','Westlock','Eastglen Park','outdoors', 54.157282, -113.841945, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('lions','westlock','Westlock','Lions Park','outdoors', 54.158206, -113.86516, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('southview','westlock','Westlock','Southview Park','outdoors', 54.146965, -113.858249, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('whissell','westlock','Westlock','Whissell Park','outdoors', 54.155746, -113.862823, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('whissellville','westlock','Westlock','Whissellville Pond','outdoors', 54.161344, -113.866387, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('polymanth','westlock','Westlock','Polymanth Playground','outdoors', 54.161032, -113.836939, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('dog-park','westlock','Westlock','Off-Leash Dog Park','outdoors', 54.156622, -113.86009, 'https://www.westlock.ca/visit-explore/parks-open-spaces/','official','2026-12-31'),
  ('campground','westlock','Westlock','Mountie Park Campground','outdoors', 54.151861, -113.875429, 'https://www.westlock.ca/visit-explore/mountie-park-campground/','official','2026-12-31'),
  ('spirit-centre','westlock','Westlock','Westlock Rotary Spirit Centre','recreation', 54.150539, -113.870904, 'https://www.westlock.ca/visit-explore/sports-facilities/','official','2026-12-31'),
  ('aquatic-centre','westlock','Westlock','Westlock Aquatic Centre','recreation', 54.158877, -113.850549, 'https://www.westlock.ca/p/westlock-aquatic-centre','official','2026-12-31'),
  ('curling','westlock','Westlock','Westlock Curling Rink','recreation', 54.150693, -113.871901, 'https://www.westlock.ca/p/sports-facilities','official','2026-12-31'),
  ('altador','westlock','Westlock','Altador Athletics Field','recreation', 54.158958, -113.849199, 'https://www.westlock.ca/visit-explore/sports-facilities/','official','2026-12-31'),
  ('skate-park','westlock','Westlock','Westlock Skateboard Park','recreation', 54.159542, -113.850534, 'https://www.westlock.ca/visit-explore/sports-facilities/','official','2026-12-31'),
  ('tractor-museum','westlock','Westlock','Canadian Tractor Museum','culture', 54.150054, -113.877021, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('pioneer-museum','westlock','Westlock','Westlock Pioneer Museum','culture', 54.152077, -113.853371, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('theatre','westlock','Westlock','Westlock Cultural Arts Theatre','culture', 54.153173, -113.855868, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('art-club','westlock','Westlock','Westlock Community Art Club','culture', 54.152822, -113.863817, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('library','westlock','Westlock','Westlock Municipal Library','culture', 54.152328, -113.858341, 'https://www.westlock.ca/visit-explore/arts-culture/','official','2026-12-31'),
  ('westlock-inn','westlock','Westlock','Westlock Inn & Conference Centre','stay', 54.151996, -113.850196, 'https://www.travelalberta.com/listings/westlock-inn-conference-center-4976','official','2026-12-31'),
  ('all-stay','westlock','Westlock','All Stay Suites','stay', 54.152789, -113.847219, 'https://www.openstreetmap.org/way/1304360310','mapped','2026-12-31'),
  ('kfc','westlock','Westlock','KFC','food', 54.154047, -113.849975, 'https://www.openstreetmap.org/way/1304360316','mapped','2027-01-01'),
  ('home-hardware','westlock','Westlock','Westlock Home Hardware','shopping', 54.155051, -113.861475, 'https://www.homehardware.ca/en/store/51467','official','2027-01-01'),
  ('ufa-store','westlock','Westlock','UFA Farm & Ranch Supply','shopping', 54.152939, -113.836323, 'https://ufa.com/myUFA/locations/westlock','official','2027-01-01'),
  ('peavey-mart','westlock','Westlock','Peavey Mart','shopping', 54.1518, -113.8534, 'https://www.yellowpages.ca/bus/Alberta/Westlock/Peavey-Mart/1209441.html','listed','2027-01-01'),
  ('giant-tiger','westlock','Westlock','Giant Tiger','shopping', 54.151576, -113.85245, 'https://www.shopping-canada.com/stores-brands/giant-tiger/alberta/westlock/giant-tiger-10211-100-street-ab-t7p-2g5','listed','2027-01-01'),
  ('windsor-plywood','westlock','Westlock','Windsor Plywood','shopping', 54.152166, -113.888115, 'https://www.windsorplywood.com/pages/westlock','official','2027-01-01'),
  ('the-brick','westlock','Westlock','The Brick','shopping', 54.15276, -113.84608, 'https://www.thebrick.com/pages/store-westlock','official','2027-01-01'),
  ('flower-barn','westlock','Westlock','The Flower Barn','shopping', 54.155879, -113.861812, 'https://flowerbarn.ca/','official','2027-01-01'),
  ('pristine-floral','westlock','Westlock','Pristine Floral','shopping', 54.155234, -113.860559, 'https://pristinefloral.ca/','official','2027-01-01'),
  ('health-smart','westlock','Westlock','Health Smart Bulk & Natural Foods','shopping', 54.155264, -113.8604, 'https://www.westlock.ca/business-development/shop-local/health-smart-bulk-natural-foods-and-talon-sports-massage/','official','2027-01-01'),
  ('pet-valu','westlock','Westlock','Pet Valu','shopping', 54.15283, -113.83935, 'https://store.petvalu.ca/location/3310/','official','2027-01-01'),
  ('pets-plus','westlock','Westlock','Westlock Pets Plus','shopping', 54.155156, -113.863674, 'https://www.yellowpages.ca/bus/Alberta/Westlock/Westlock-Pets-Plus/1708334.html','listed','2027-01-01'),
  ('barrhead-daily-bread','barrhead','Barrhead','Daily Bread Bakery','food', 54.119413, -114.404859, 'https://www.townandcountrytoday.com/barrhead-news/new-owners-rise-to-the-occasion-at-barrheads-daily-bread-bakery-12087894','listed','2026-12-31'),
  ('barrhead-west-of-the-5th','barrhead','Barrhead','West of the 5th Distillery','food', 54.121107, -114.405481, 'https://www.travelalberta.com/listings/west-of-the-5th-distillery-26771','listed','2026-12-31'),
  ('barrhead-hong-kong','barrhead','Barrhead','Hong Kong Restaurant','food', 54.119318, -114.404949, 'https://barrhead.ca/p/business-directory','listed','2026-12-31'),
  ('barrhead-aw','barrhead','Barrhead','A&W','food', 54.118399, -114.402689, 'https://www.openstreetmap.org/node/4415278544','mapped','2026-12-31'),
  ('barrhead-kfc','barrhead','Barrhead','KFC','food', 54.127235, -114.400964, 'https://www.openstreetmap.org/way/541067927','mapped','2026-12-31'),
  ('barrhead-tim-hortons','barrhead','Barrhead','Tim Hortons','food', 54.120323, -114.403995, 'https://barrhead-ab.where-food-ca.com/','listed','2026-12-31'),
  ('barrhead-all-wheel-park','barrhead','Barrhead','All-Wheel Park','outdoors', 54.121754, -114.411719, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-cecile-martin','barrhead','Barrhead','Cecile Martin Park','outdoors', 54.127522, -114.408548, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-lions','barrhead','Barrhead','Lions Park','outdoors', 54.118853, -114.392482, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-denthor','barrhead','Barrhead','Denthor Park','outdoors', 54.128487, -114.391737, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-rosemary-empey','barrhead','Barrhead','Rosemary Empey Park','outdoors', 54.11672, -114.409483, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-splash-park','barrhead','Barrhead','Splash Park','outdoors', 54.124899, -114.400886, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-triangle','barrhead','Barrhead','Triangle and Reflection Park','outdoors', 54.117678, -114.399535, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-rotary','barrhead','Barrhead','Rotary Park and Campground','outdoors', 54.110569, -114.40293, 'https://barrhead.ca/p/area-campgrounds','official','2026-12-31'),
  ('barrhead-yuill','barrhead','Barrhead','Yuill Park','outdoors', 54.1142, -114.40095, 'https://www.barrhead.ca/p/parks','official','2026-12-31'),
  ('barrhead-agrena','barrhead','Barrhead','Barrhead Agrena','recreation', 54.126299, -114.399307, 'https://barrhead.ca/p/agrena','official','2026-12-31'),
  ('barrhead-aquatics','barrhead','Barrhead','Barrhead Regional Aquatics Centre','recreation', 54.126455, -114.39994, 'https://barrhead.ca/p/parks-recreation','official','2026-12-31'),
  ('barrhead-curling','barrhead','Barrhead','Barrhead Curling Rink','recreation', 54.1265, -114.400475, 'https://www.openstreetmap.org/way/96901980','mapped','2026-12-31'),
  ('barrhead-bowling','barrhead','Barrhead','Blue Heron Bowling','recreation', 54.125766, -114.40108, 'https://barrhead.ca/p/recreation-directory','official','2026-12-31'),
  ('barrhead-paddle-river','barrhead','Barrhead','Paddle River Golf Club','recreation', 54.1151, -114.4022, 'https://barrhead.ca/p/recreation-directory','official','2026-12-31'),
  ('barrhead-golf-club','barrhead','County of Barrhead','Barrhead Golf Club','recreation', 54.099345, -114.439335, 'https://www.golfbarrhead.com/','official','2026-12-31'),
  ('barrhead-museum','barrhead','Barrhead','Barrhead Centennial Museum','culture', 54.126689, -114.401086, 'https://barrhead.ca/p/places-of-interest','official','2026-12-31'),
  ('barrhead-library','barrhead','Barrhead','Barrhead Public Library','culture', 54.124321, -114.403941, 'https://countybarrhead.ab.ca/p/recreation-facilities','official','2026-12-31'),
  ('barrhead-elevators','barrhead','Barrhead','Barrhead Grain Elevators','culture', 54.1182, -114.4058, 'https://barrhead.ca/p/places-of-interest','official','2026-12-31'),
  ('barrhead-heron','barrhead','Barrhead','Aaron the Blue Heron','culture', 54.122454, -114.402009, 'https://www.openstreetmap.org/node/771761318','mapped','2026-12-31'),
  ('barrhead-johns','barrhead','Barrhead','John''s','shopping', 54.120485, -114.403843, 'https://www.johnsbarrhead.ca/','official','2026-12-31'),
  ('barrhead-coop','barrhead','Barrhead','Pembina West Co-op','shopping', 54.115422, -114.399426, 'https://www.openstreetmap.org/way/1267581393','mapped','2026-12-31'),
  ('barrhead-iga','barrhead','Barrhead','IGA','shopping', 54.118991, -114.402876, 'https://www.openstreetmap.org/way/444029907','mapped','2026-12-31'),
  ('barrhead-home-hardware','barrhead','Barrhead','Home Hardware Building Centre','shopping', 54.129723, -114.399923, 'https://www.homehardware.ca/en/store/52617','official','2026-12-31'),
  ('barrhead-neighbourhood-inn','barrhead','Barrhead','Barrhead Neighbourhood Inn','stay', 54.1302, -114.4003, 'https://www.betterinbarrhead.ca/business-directory/barrhead-neighbourhood-inn','listed','2026-12-31'),
  ('barrhead-sunset-cove','barrhead','Barrhead','Sunset Cove Motel','stay', 54.12605, -114.4014, 'https://www.betterinbarrhead.ca/business-directory/sunset-cove-motel','listed','2026-12-31'),
  ('barrhead-inn-suites','barrhead','Barrhead','The Barrhead Inn & Suites','stay', 54.119612, -114.401877, 'https://www.betterinbarrhead.ca/business-directory/the-barrhead-inn-suites','listed','2026-12-31'),
  ('barrhead-thunder-lake','barrhead','County of Barrhead','Thunder Lake Provincial Park','outdoors', 54.12881, -114.731723, 'https://www.albertaparks.ca/parks/central/thunder-lake-pp/','official','2026-12-31')
on conflict (id) do update set town = excluded.town, locality = excluded.locality, name = excluded.name, category = excluded.category, lat = excluded.lat, lon = excluded.lon, source = excluded.source, status = excluded.status, checked_on = excluded.checked_on where places.edited_at is null;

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
  ('inside', '{"kind":"helpful","target":5}', 5),
  ('circle', '{"kind":"categories","target":5}', 5),
  ('owl', '{"kind":"hours","from":0,"to":4,"target":1}', 1),
  ('legend', '{"kind":"days","target":100}', 100),
  ('boots', '{"kind":"checkins","target":10}', 10),
  ('pins', '{"kind":"checkins","target":25}', 25),
  ('stone', '{"kind":"checkins","target":50}', 50),
  ('compass', '{"kind":"checkins","target":100}', 100),
  ('sneaker', '{"kind":"checkins","target":250}', 250),
  ('bench', '{"kind":"checkins","target":500}', 500),
  ('signpost', '{"kind":"distinct","target":5}', 5),
  ('binoculars', '{"kind":"distinct","target":10}', 10),
  ('balloon', '{"kind":"distinct","target":20}', 20),
  ('globe', '{"kind":"distinct","target":30}', 30),
  ('crown', '{"kind":"distinct","target":37}', 37),
  ('clover', '{"kind":"days","target":3}', 3),
  ('calendar14', '{"kind":"days","target":14}', 14),
  ('hourglass', '{"kind":"days","target":30}', 30),
  ('oak', '{"kind":"days","target":200}', 200),
  ('orbit', '{"kind":"days","target":365}', 365),
  ('boomerang', '{"kind":"weeks","target":2}', 2),
  ('moons', '{"kind":"weeks","target":4}', 4),
  ('campfire', '{"kind":"weeks","target":12}', 12),
  ('lighthouse', '{"kind":"weeks","target":52}', 52),
  ('egg', '{"kind":"hours","from":7,"to":10,"target":5}', 5),
  ('sandwich', '{"kind":"hours","from":11,"to":14,"target":5}', 5),
  ('teapot', '{"kind":"hours","from":14,"to":16,"target":5}', 5),
  ('wheatset', '{"kind":"hours","from":17,"to":20,"target":5}', 5),
  ('streetlamp', '{"kind":"hours","from":20,"to":24,"target":5}', 5),
  ('alarm', '{"kind":"weekday","days":[1],"target":4}', 4),
  ('camel', '{"kind":"weekday","days":[3],"target":4}', 4),
  ('popper', '{"kind":"weekday","days":[5],"target":4}', 4),
  ('bicycle', '{"kind":"weekday","days":[6],"target":4}', 4),
  ('newspaper', '{"kind":"weekday","days":[7],"target":4}', 4),
  ('kite', '{"kind":"weekday","days":[6,7],"target":10}', 10),
  ('mitten', '{"kind":"months","months":[12,1,2],"target":3}', 3),
  ('snowman', '{"kind":"months","months":[1],"target":5}', 5),
  ('tulip', '{"kind":"months","months":[3,4,5],"target":3}', 3),
  ('shades', '{"kind":"months","months":[6,7,8],"target":3}', 3),
  ('leaf', '{"kind":"months","months":[9,10,11],"target":3}', 3),
  ('seasons', '{"kind":"seasons","target":4}', 4),
  ('fireworks', '{"kind":"date","date":"07-01","target":1}', 1),
  ('partyhat', '{"kind":"date","date":"01-01","target":1}', 1),
  ('pumpkin', '{"kind":"date","date":"10-31","target":1}', 1),
  ('candle', '{"kind":"date","date":"12-21","target":1}', 1),
  ('sunface', '{"kind":"date","date":"06-21","target":1}', 1),
  ('locket', '{"kind":"date","date":"02-14","target":1}', 1),
  ('frog', '{"kind":"date","date":"02-29","target":1}', 1),
  ('pie', '{"kind":"date","date":"03-14","target":1}', 1),
  ('slice', '{"kind":"any_of","places":["basiles","ramzis","apollo","boston-pizza"],"target":2}', 2),
  ('fullpie', '{"kind":"any_of","places":["basiles","ramzis","apollo","boston-pizza"],"target":4}', 4),
  ('burger', '{"kind":"any_of","places":["ramzis","aw","mcdonalds"],"target":2}', 2),
  ('croissant', '{"kind":"any_of","places":["kerris","bloom"],"target":2}', 2),
  ('takeout', '{"kind":"place","place":"alberta-cafe","also":["barrhead-hong-kong"],"target":1}', 1),
  ('chefhat', '{"kind":"places","category":"food","target":5}', 5),
  ('cutlery', '{"kind":"places","category":"food","target":10}', 10),
  ('donut', '{"kind":"same_place","category":"food","target":10}', 10),
  ('sausages', '{"kind":"place","place":"butcher","target":1}', 1),
  ('bag', '{"kind":"places","category":"shopping","target":4}', 4),
  ('register', '{"kind":"places","category":"shopping","target":6}', 6),
  ('boot', '{"kind":"place","place":"am-clothing","also":["barrhead-johns"],"target":1}', 1),
  ('gramophone', '{"kind":"place","place":"lous","target":1}', 1),
  ('butterfly', '{"kind":"places","category":"outdoors","target":5}', 5),
  ('bear', '{"kind":"places","category":"outdoors","target":9}', 9),
  ('duck', '{"kind":"place","place":"whissellville","target":1}', 1),
  ('dog', '{"kind":"place","place":"dog-park","target":1}', 1),
  ('tent', '{"kind":"place","place":"campground","also":["barrhead-rotary"],"target":1}', 1),
  ('slide', '{"kind":"place","place":"polymanth","also":["barrhead-rosemary-empey"],"target":1}', 1),
  ('squirrel', '{"kind":"any_of","places":["belvedere","eastglen","lions","southview","whissell","barrhead-cecile-martin","barrhead-lions","barrhead-denthor","barrhead-rosemary-empey","barrhead-triangle","barrhead-yuill"],"target":5}', 5),
  ('robin', '{"kind":"same_place","category":"outdoors","target":5}', 5),
  ('dragonfly', '{"kind":"place","place":"whissellville","target":5}', 5),
  ('goggles', '{"kind":"place","place":"aquatic-centre","also":["barrhead-aquatics"],"target":1}', 1),
  ('curlingstone', '{"kind":"place","place":"curling","also":["barrhead-curling"],"target":1}', 1),
  ('skateboard', '{"kind":"place","place":"skate-park","also":["barrhead-all-wheel-park"],"target":1}', 1),
  ('stopwatch', '{"kind":"place","place":"altador","target":1}', 1),
  ('skate', '{"kind":"place","place":"spirit-centre","also":["barrhead-agrena"],"target":5}', 5),
  ('fish', '{"kind":"place","place":"aquatic-centre","also":["barrhead-aquatics"],"target":10}', 10),
  ('trophy', '{"kind":"places","category":"recreation","target":5}', 5),
  ('tractor', '{"kind":"place","place":"tractor-museum","target":1}', 1),
  ('wagon', '{"kind":"place","place":"pioneer-museum","also":["barrhead-museum"],"target":1}', 1),
  ('masks', '{"kind":"place","place":"theatre","target":1}', 1),
  ('palette', '{"kind":"place","place":"art-club","target":1}', 1),
  ('openbook', '{"kind":"place","place":"library","also":["barrhead-library"],"target":3}', 3),
  ('quill', '{"kind":"places","category":"culture","target":5}', 5),
  ('highfive', '{"kind":"friends","target":1}', 1),
  ('table', '{"kind":"friends","target":5}', 5),
  ('megaphone', '{"kind":"friends","target":25}', 25),
  ('chairs', '{"kind":"company","target":5}', 5),
  ('raccoon', '{"kind":"company","target":25}', 25),
  ('coins', '{"kind":"reviews","target":1}', 1),
  ('typewriter', '{"kind":"reviews","target":10}', 10),
  ('pen', '{"kind":"reviews","target":25}', 25),
  ('cookie', '{"kind":"tips","target":1}', 1),
  ('lifebuoy', '{"kind":"helpful","target":1}', 1),
  ('crystal', '{"kind":"helpful","target":25}', 25),
  ('bubbles', '{"kind":"comments","target":1}', 1),
  ('parrot', '{"kind":"comments","target":25}', 25),
  ('glow', '{"kind":"likes","target":1}', 1),
  ('camera', '{"kind":"photos","target":1}', 1),
  ('polaroids', '{"kind":"photos","target":10}', 10),
  ('magnifier', '{"kind":"corrections","target":1}', 1),
  ('drafting', '{"kind":"corrections","target":5}', 5),
  ('jar', '{"kind":"saves","target":5}', 5),
  ('tophat', '{"kind":"mayor","target":1}', 1),
  ('sash', '{"kind":"mayor","target":3}', 3),
  ('sweets', '{"kind":"categories","target":3}', 3),
  ('rainbow', '{"kind":"categories","target":6}', 6),
  ('founder', '{"kind":"founder","target":1}', 1)
on conflict (id) do update set rule = excluded.rule, target = excluded.target where badges.edited_at is null;

insert into private.collections (id, place_ids) values
  ('main-street', '{kerris,bloom,am-clothing,library,whissell}'),
  ('indoors', '{aquatic-centre,spirit-centre,curling,tractor-museum}'),
  ('parks', '{whissellville,belvedere,eastglen,lions,southview,whissell,polymanth}'),
  ('barrhead-main-street', '{barrhead-daily-bread,barrhead-johns,barrhead-hong-kong,barrhead-west-of-the-5th}'),
  ('barrhead-indoors', '{barrhead-agrena,barrhead-aquatics,barrhead-curling,barrhead-bowling,barrhead-museum}'),
  ('barrhead-parks', '{barrhead-cecile-martin,barrhead-lions,barrhead-denthor,barrhead-rosemary-empey,barrhead-all-wheel-park,barrhead-triangle,barrhead-yuill}')
on conflict (id) do update set place_ids = excluded.place_ids;

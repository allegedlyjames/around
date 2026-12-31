-- Imitates the parts of Supabase that the tests need. For throwaway databases only.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; grant usage on schema auth, public to anon, authenticated;
create table auth.users(email_confirmed_at timestamptz, id uuid primary key default gen_random_uuid(), email text unique, pw text, confirmed boolean default true, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;
create schema storage; grant usage on schema storage to anon, authenticated;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text unique, created_at timestamptz default now()); alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;
grant usage on schema storage to service_role; grant all on storage.objects to service_role;

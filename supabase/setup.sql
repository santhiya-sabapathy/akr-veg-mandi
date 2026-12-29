-- AKR VEG MANDI: run once in Supabase (SQL Editor > New query > paste > Run).
-- Safe to run again: it never deletes data.
-- The website's server writes the "data" column; the other columns are filled in
-- from it automatically, so the tables are easy to read and sort in Supabase.

create table if not exists public.orders (
  id text primary key,
  data jsonb not null,
  version uuid not null,
  created_at timestamptz not null default now(),
  status text generated always as (data->>'st') stored,        -- new, conf(irmed), del(ivered), can(celled)
  customer text generated always as (data->>'n') stored,
  shop text generated always as (data->>'shop') stored,
  phone text generated always as (data->>'ph') stored,
  total numeric generated always as ((data->>'tot')::numeric) stored
);

create table if not exists public.farmer_enquiries (
  id text primary key,
  data jsonb not null,
  version uuid not null,
  created_at timestamptz not null default now(),
  status text generated always as (data->>'st') stored,
  farmer text generated always as (data->>'n') stored,
  village text generated always as (data->>'vil') stored,
  phone text generated always as (data->>'ph') stored,
  vegetable text generated always as (data->>'veg') stored,
  quantity_kg numeric generated always as ((data->>'q')::numeric) stored,
  expected_price numeric generated always as ((data->>'ep')::numeric) stored
);

create table if not exists public.buyer_enquiries (
  id text primary key,
  data jsonb not null,
  version uuid not null,
  created_at timestamptz not null default now(),
  status text generated always as (data->>'st') stored,
  buyer text generated always as (data->>'n') stored,
  phone text generated always as (data->>'ph') stored,
  message text generated always as (data->>'m') stored
);

-- The vegetable list with settings ("catalog"), uploaded photos and login lockouts.
create table if not exists public.site_data (
  id text primary key,
  data jsonb not null,
  version uuid not null,
  created_at timestamptz not null default now()
);

-- Customers' phone numbers and your buying prices are in here. With row level
-- security on and no policies, only the server's secret key can read or write.
alter table public.orders enable row level security;
alter table public.farmer_enquiries enable row level security;
alter table public.buyer_enquiries enable row level security;
alter table public.site_data enable row level security;
revoke all on public.orders, public.farmer_enquiries, public.buyer_enquiries, public.site_data from anon, authenticated;
grant select, insert, update, delete on public.orders, public.farmer_enquiries, public.buyer_enquiries, public.site_data to service_role;

-- Who may open the admin. Passwords are kept only as bcrypt hashes, and nobody
-- can read those through the web API, not even with the secret key.
-- Create a login with supabase/create-admin.sql.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.admin_users (
  username text primary key check (username ~ '^[a-z0-9._@-]{3,60}$'),
  password_hash text not null,
  stamp uuid not null default gen_random_uuid(), -- changes with the password, which signs out old logins
  updated_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated, service_role;
grant select (username, stamp) on public.admin_users to service_role;

-- Creates a login, or gives an existing one a new password. Only runs in the SQL Editor.
create or replace function public.set_admin(username text, password text) returns text
language plpgsql set search_path = '' as $$
declare
  who text := lower(trim(set_admin.username));
begin
  if who !~ '^[a-z0-9._@-]{3,60}$' then
    raise exception 'Username: 3 to 60 letters, numbers or . _ @ - with no spaces';
  end if;
  if char_length(set_admin.password) < 10 or octet_length(set_admin.password) > 72 then
    raise exception 'Password: at least 10 characters, and no more than 72';
  end if;
  insert into public.admin_users as u (username, password_hash)
    values (who, extensions.crypt(set_admin.password, extensions.gen_salt('bf', 11)))
    on conflict on constraint admin_users_pkey do update
      set password_hash = excluded.password_hash, stamp = gen_random_uuid(), updated_at = now();
  return 'Saved. You can now log in as ' || who;
end $$;

-- Used by the website's server: the login's stamp when the password is right, otherwise null.
create or replace function public.check_admin(username text, password text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  found_hash text;
  found_stamp uuid;
begin
  select u.password_hash, u.stamp into found_hash, found_stamp
    from public.admin_users u where u.username = lower(trim(check_admin.username));
  -- An unknown name takes as long as a wrong password, so names cannot be guessed.
  if extensions.crypt(check_admin.password, coalesce(found_hash, extensions.gen_salt('bf', 11))) = found_hash then
    return found_stamp;
  end if;
  return null;
end $$;

revoke all on function public.set_admin(text, text) from public, anon, authenticated, service_role;
revoke all on function public.check_admin(text, text) from public, anon, authenticated;
grant execute on function public.check_admin(text, text) to service_role;
notify pgrst, 'reload schema';

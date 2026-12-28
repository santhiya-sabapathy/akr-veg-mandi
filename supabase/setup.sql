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

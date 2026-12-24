-- ============================================================================
-- SoilSync — Supabase schema
-- ----------------------------------------------------------------------------
-- Run this file once in the Supabase SQL Editor (or with `supabase db push`)
-- before adding the VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY env vars.
--
-- It creates:
--   * enum types for roles, listing types, listing statuses and categories
--   * profiles, properties and inquiries tables
--   * triggers that create profiles on sign-up and guard moderation fields
--   * row level security policies for every table
--   * the public `property-images` storage bucket and its access policies
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Types
-- ----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_type
    where typname = 'user_role' and typnamespace = 'public'::regnamespace
  ) then
    create type public.user_role as enum ('user', 'owner', 'admin');
  end if;
  if not exists (
    select 1 from pg_type
    where typname = 'listing_type' and typnamespace = 'public'::regnamespace
  ) then
    create type public.listing_type as enum ('sale', 'rent');
  end if;
  if not exists (
    select 1 from pg_type
    where typname = 'listing_status' and typnamespace = 'public'::regnamespace
  ) then
    create type public.listing_status as enum ('pending', 'approved', 'rejected');
  end if;
  if not exists (
    select 1 from pg_type
    where typname = 'property_category' and typnamespace = 'public'::regnamespace
  ) then
    create type public.property_category as enum (
      'residential',
      'agricultural',
      'waterfront',
      'forest',
      'estates',
      'commercial'
    );
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public member profiles. One row per auth.users record.';

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) >= 20),
  category public.property_category not null default 'residential',
  listing_type public.listing_type not null default 'sale',
  status public.listing_status not null default 'pending',
  price numeric(12, 2) not null check (price > 0),
  city text not null check (char_length(city) > 0),
  state text not null check (char_length(state) > 0),
  acreage numeric(10, 2) not null check (acreage > 0),
  images text[] not null default '{}',
  highlights text[] not null default '{}',
  featured boolean not null default false,
  owner_id uuid references public.profiles (id) on delete set null,
  owner_name text not null default '',
  owner_email text not null default '',
  owner_phone text,
  latitude double precision,
  longitude double precision,
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.properties is
  'Land listings. Owner contact details are denormalised so public pages can render without exposing profiles.';

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  property_title text not null default '',
  owner_id uuid references public.profiles (id) on delete set null,
  name text not null check (char_length(name) > 0),
  email text not null check (char_length(email) > 0),
  phone text,
  message text not null check (char_length(message) >= 10),
  created_at timestamptz not null default now()
);

comment on table public.inquiries is 'Buyer messages sent from a listing detail page.';

-- Helpful indexes for the queries used by the app.
create index if not exists properties_status_created_idx
  on public.properties (status, created_at desc);
create index if not exists properties_owner_idx
  on public.properties (owner_id);
create index if not exists properties_category_idx
  on public.properties (category);
create index if not exists properties_listing_type_idx
  on public.properties (listing_type);
create index if not exists properties_featured_idx
  on public.properties (featured)
  where featured = true and status = 'approved';
create index if not exists inquiries_owner_created_idx
  on public.inquiries (owner_id, created_at desc);
create index if not exists inquiries_property_idx
  on public.inquiries (property_id);

-- ----------------------------------------------------------------------------
-- 3. Helper functions & triggers
-- ----------------------------------------------------------------------------

-- True when the current JWT belongs to an administrator. SECURITY DEFINER so it
-- can read profiles from inside RLS policies without recursive policy checks.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Auto-create a profile whenever a user signs up. The requested role may only
-- be 'user' or 'owner' — administrators are promoted manually (see README).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role public.user_role;
begin
  requested_role := case
    when new.raw_user_meta_data ->> 'role' = 'owner' then 'owner'::public.user_role
    else 'user'::public.user_role
  end;

  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, 'member'), '@', 1)
    ),
    coalesce(new.email, ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    requested_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- The sign-up trigger creates the profile, but the app also upserts a fallback
-- profile from the client if the trigger has not run yet. Do not allow a
-- non-admin JWT to change its own role.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

-- Listings created by members always start as pending, unfeatured, and owned by
-- the authenticated user, regardless of what the client sends.
create or replace function public.enforce_property_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor public.profiles%rowtype;
begin
  if auth.uid() is null then
    -- SQL editor / service role (for example, when running seed.sql).
    return new;
  end if;

  if public.is_admin() and new.owner_id is distinct from auth.uid() then
    -- Administrators may insert on behalf of another owner.
    new.featured := coalesce(new.featured, false);
    new.views := coalesce(new.views, 0);
    return new;
  end if;

  select * into actor from public.profiles where id = auth.uid();

  new.owner_id := auth.uid();
  new.owner_name := coalesce(nullif(actor.full_name, ''), new.owner_name, '');
  new.owner_email := coalesce(nullif(actor.email, ''), new.owner_email, '');
  new.status := 'pending';
  new.featured := false;
  new.views := 0;
  return new;
end;
$$;

-- Owners can edit the content of their listings, but cannot change ownership,
-- moderation status, featured placement, or view counts. A rejected listing
-- may be resubmitted (rejected -> pending) after the owner edits it.
create or replace function public.protect_property_moderation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.owner_id := old.owner_id;
    new.owner_name := old.owner_name;
    new.owner_email := old.owner_email;
    new.featured := old.featured;
    new.views := old.views;

    if new.status is distinct from old.status then
      if old.status = 'rejected' and new.status = 'pending' then
        -- Allowed: owner is resubmitting a listing for review.
        null;
      else
        new.status := old.status;
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- Lock down inquiry routing: the owner and title are always derived from the
-- listing being asked about, and only approved listings accept inquiries.
create or replace function public.prepare_inquiry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.properties%rowtype;
begin
  select * into target from public.properties where id = new.property_id;
  if not found then
    raise exception 'This listing is no longer available.';
  end if;
  if target.status <> 'approved' then
    raise exception 'This listing is not accepting inquiries right now.';
  end if;

  new.owner_id := target.owner_id;
  new.property_title := target.title;
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

drop trigger if exists properties_enforce_insert on public.properties;
create trigger properties_enforce_insert
  before insert on public.properties
  for each row execute function public.enforce_property_insert();

drop trigger if exists properties_protect_moderation on public.properties;
create trigger properties_protect_moderation
  before update on public.properties
  for each row execute function public.protect_property_moderation();

drop trigger if exists properties_set_updated_at on public.properties;
create trigger properties_set_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

drop trigger if exists inquiries_prepare on public.inquiries;
create trigger inquiries_prepare
  before insert on public.inquiries
  for each row execute function public.prepare_inquiry();

-- ----------------------------------------------------------------------------
-- 4. Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.inquiries enable row level security;

-- Profiles -------------------------------------------------------------------

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

-- Public listing pages read denormalised owner fields from properties, so the
-- profiles table does not need to be exposed to anonymous visitors.

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Properties -----------------------------------------------------------------

drop policy if exists "Listings are publicly readable when approved" on public.properties;
create policy "Listings are publicly readable when approved"
  on public.properties for select
  using (
    status = 'approved'
    or owner_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "Members can create their own listings" on public.properties;
create policy "Members can create their own listings"
  on public.properties for insert
  to authenticated
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "Owners and admins can update listings" on public.properties;
create policy "Owners and admins can update listings"
  on public.properties for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "Owners and admins can delete listings" on public.properties;
create policy "Owners and admins can delete listings"
  on public.properties for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- Inquiries ------------------------------------------------------------------

-- Anyone (including signed-out visitors) may ask about an approved listing.
drop policy if exists "Anyone can inquire about an approved listing" on public.inquiries;
create policy "Anyone can inquire about an approved listing"
  on public.inquiries for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.properties p
      where p.id = property_id and p.status = 'approved'
    )
  );

drop policy if exists "Owners and admins can read inquiries" on public.inquiries;
create policy "Owners and admins can read inquiries"
  on public.inquiries for select
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "Owners and admins can delete inquiries" on public.inquiries;
create policy "Owners and admins can delete inquiries"
  on public.inquiries for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- Table privileges -----------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select, insert, update on public.profiles to authenticated;

grant select on public.properties to anon, authenticated;
grant insert, update, delete on public.properties to authenticated;

grant insert on public.inquiries to anon, authenticated;
grant select, delete on public.inquiries to authenticated;

grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Storage bucket for listing photos
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies live on storage.objects, which is owned by Supabase's
-- storage role. On hosted projects the SQL editor can usually create these;
-- if your project restricts it, add the three policies from the README in
-- Dashboard → Storage → Policies instead. Failures here are non-fatal.
do $$
begin
  execute 'drop policy if exists "Property images are publicly readable" on storage.objects';
  execute $policy$
    create policy "Property images are publicly readable"
      on storage.objects for select
      using (bucket_id = 'property-images')
  $policy$;
exception
  when others then
    raise notice 'Skipped storage SELECT policy (%): create it from the README if uploads do not display.', sqlerrm;
end $$;

do $$
begin
  execute 'drop policy if exists "Members can upload property images" on storage.objects';
  execute $policy$
    create policy "Members can upload property images"
      on storage.objects for insert
      to authenticated
      with check (
        bucket_id = 'property-images'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
  $policy$;
exception
  when others then
    raise notice 'Skipped storage INSERT policy (%): create it from the README if uploads fail.', sqlerrm;
end $$;

do $$
begin
  execute 'drop policy if exists "Members can manage their own property images" on storage.objects';
  execute $policy$
    create policy "Members can manage their own property images"
      on storage.objects for update
      to authenticated
      using (
        bucket_id = 'property-images'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
      with check (
        bucket_id = 'property-images'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
  $policy$;
exception
  when others then
    raise notice 'Skipped storage UPDATE policy (%).', sqlerrm;
end $$;

do $$
begin
  execute 'drop policy if exists "Members can delete their own property images" on storage.objects';
  execute $policy$
    create policy "Members can delete their own property images"
      on storage.objects for delete
      to authenticated
      using (
        bucket_id = 'property-images'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
  $policy$;
exception
  when others then
    raise notice 'Skipped storage DELETE policy (%).', sqlerrm;
end $$;

-- ============================================================================
-- After running this file:
--   1. Run supabase/seed.sql to load the starter catalog (optional).
--   2. Sign up in the app, then promote yourself to admin:
--        update public.profiles set role = 'admin' where email = 'you@example.com';
-- ============================================================================

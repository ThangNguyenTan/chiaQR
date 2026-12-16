-- ChiaQR PostgreSQL Schema & Row-Level Security (Supabase)
-- Run this migration in Supabase SQL Editor or via `supabase db push`.

create extension if not exists pgcrypto;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. User Profiles (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  bank_bin text,
  account_number text,
  account_name text,
  preferred_pay_app text,
  is_pro boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically create a profile row on Google / Email signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_avatar text;
begin
  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, nullif(v_name, ''), nullif(v_avatar, ''))
  on conflict (id) do update
    set display_name = coalesce(public.profiles.display_name, excluded.display_name),
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Saved Squads (Fixed teams: Pickleball, Office lunch, etc.)
create table if not exists public.squads (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  members jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists squads_owner_updated_idx
  on public.squads (owner_id, updated_at desc);

drop trigger if exists squads_set_updated_at on public.squads;
create trigger squads_set_updated_at
  before update on public.squads
  for each row execute function public.set_updated_at();

alter table public.squads enable row level security;

drop policy if exists "squads_owner_all" on public.squads;
create policy "squads_owner_all"
  on public.squads for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- 3. Split Rooms (Synced sessions + short live /p/<code> links)
create table if not exists public.rooms (
  id text primary key,
  share_code text unique not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  event_date text not null,
  rounding_step integer not null default 1000 check (rounding_step in (1, 1000, 5000)),
  hub_member_id text,
  members jsonb not null default '[]'::jsonb,
  expenses jsonb not null default '[]'::jsonb,
  paid_transfer_ids jsonb not null default '[]'::jsonb,
  is_public boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists rooms_owner_updated_idx
  on public.rooms (owner_id, updated_at desc);

create unique index if not exists rooms_share_code_idx
  on public.rooms (share_code);

drop trigger if exists rooms_set_updated_at on public.rooms;
create trigger rooms_set_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

alter table public.rooms enable row level security;

drop policy if exists "rooms_owner_all" on public.rooms;
create policy "rooms_owner_all"
  on public.rooms for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Secure Guest Read RPC: fetches ONLY the single public room matching p_code
create or replace function public.get_room_by_share_code(p_code text)
returns table (
  id text,
  share_code text,
  title text,
  event_date text,
  rounding_step integer,
  hub_member_id text,
  members jsonb,
  expenses jsonb,
  paid_transfer_ids jsonb,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    r.id,
    r.share_code,
    r.title,
    r.event_date,
    r.rounding_step,
    r.hub_member_id,
    r.members,
    r.expenses,
    r.paid_transfer_ids,
    r.updated_at
  from public.rooms r
  where r.share_code = p_code
    and r.is_public = true
  limit 1;
$$;

grant execute on function public.get_room_by_share_code(text) to anon, authenticated;

-- 4. Room Contributions (Optional friend expense submissions)
create table if not exists public.room_contributions (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.rooms(id) on delete cascade,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'merged', 'dismissed')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists room_contributions_room_status_idx
  on public.room_contributions (room_id, status, created_at desc);

alter table public.room_contributions enable row level security;

drop policy if exists "contributions_owner_manage" on public.room_contributions;
create policy "contributions_owner_manage"
  on public.room_contributions for all
  to authenticated
  using (
    exists (
      select 1 from public.rooms r
      where r.id = room_contributions.room_id
        and r.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.rooms r
      where r.id = room_contributions.room_id
        and r.owner_id = auth.uid()
    )
  );

create or replace function public.submit_room_contribution(p_share_code text, p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room_id text;
  v_contribution_id uuid;
begin
  select r.id into v_room_id
  from public.rooms r
  where r.share_code = p_share_code
    and r.is_public = true
  limit 1;

  if v_room_id is null then
    raise exception 'Room not found or not public';
  end if;

  insert into public.room_contributions (room_id, payload)
  values (v_room_id, p_payload)
  returning id into v_contribution_id;

  return v_contribution_id;
end;
$$;

grant execute on function public.submit_room_contribution(text, jsonb) to anon, authenticated;

-- Lock In - Initial Relational Schema, RLS, Storage & Realtime
-- Run this script once in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles (user preferences + personal iOS Shortcut ingest token)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  language text not null default 'en' check (language in ('en', 'es')),
  text_size text not null default 'normal' check (text_size in ('normal', 'comfortable', 'large', 'xlarge')),
  ingest_token text not null unique default encode(gen_random_bytes(32), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Folders (exclusive classification for Clips; no clip tags)
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#8b87ff',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

-- 3. Clips (URLs with OG metadata + Images in Supabase Storage)
create table if not exists public.clips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  kind text not null default 'url' check (kind in ('url', 'image')),
  title text not null,
  url text,
  host text,
  short_description text,
  notes text,
  og_image_url text,
  storage_path text,
  is_favorite boolean not null default false,
  kanban_status text not null default 'inbox'
    check (kanban_status in ('inbox', 'reading', 'active_projects', 'archive')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Tasks (List + Kanban + Subtasks + Google Calendar Stage 2 columns)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.tasks(id) on delete cascade,
  source_clip_id uuid references public.clips(id) on delete set null,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'review', 'done')),
  priority text not null default 'none' check (priority in ('none', 'low', 'medium', 'high', 'urgent')),
  due_date date,
  due_time time,
  tags text[] not null default '{}',
  image_storage_path text,
  image_url text,
  position integer not null default 0,
  google_event_id text,
  google_calendar_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Calendar Events (with Google Calendar Stage 2 columns)
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  event_date date not null,
  all_day boolean not null default true,
  start_at timestamptz,
  end_at timestamptz,
  tone text not null default 'violet' check (tone in ('violet', 'blue', 'green', 'amber', 'rose', 'cyan')),
  location text,
  notes text,
  google_event_id text,
  google_calendar_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_folders_user on public.folders(user_id, position);
create index if not exists idx_clips_user_status on public.clips(user_id, kanban_status, created_at desc);
create index if not exists idx_clips_folder on public.clips(folder_id);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status, position);
create index if not exists idx_tasks_parent on public.tasks(parent_id);
create index if not exists idx_tasks_due_date on public.tasks(user_id, due_date);
create index if not exists idx_events_user_date on public.calendar_events(user_id, event_date);

-- updated_at triggers
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_folders_updated_at on public.folders;
create trigger trg_folders_updated_at before update on public.folders for each row execute function public.set_updated_at();

drop trigger if exists trg_clips_updated_at on public.clips;
create trigger trg_clips_updated_at before update on public.clips for each row execute function public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();

drop trigger if exists trg_events_updated_at on public.calendar_events;
create trigger trg_events_updated_at before update on public.calendar_events for each row execute function public.set_updated_at();

-- Strict Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.clips enable row level security;
alter table public.tasks enable row level security;
alter table public.calendar_events enable row level security;

drop policy if exists "profiles_own_all" on public.profiles;
create policy "profiles_own_all" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "folders_own_all" on public.folders;
create policy "folders_own_all" on public.folders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "clips_own_all" on public.clips;
create policy "clips_own_all" on public.clips
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tasks_own_all" on public.tasks;
create policy "tasks_own_all" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "events_own_all" on public.calendar_events;
create policy "events_own_all" on public.calendar_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Private Storage Bucket (`media`) for Clip images & Task attachments
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
)
on conflict (id) do nothing;

drop policy if exists "media_own_select" on storage.objects;
create policy "media_own_select" on storage.objects
  for select using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_own_insert" on storage.objects;
create policy "media_own_insert" on storage.objects
  for insert with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_own_update" on storage.objects;
create policy "media_own_update" on storage.objects
  for update using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_own_delete" on storage.objects;
create policy "media_own_delete" on storage.objects
  for delete using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- Realtime publication
do $$
begin
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'folders'
  ) then
    alter publication supabase_realtime add table public.folders;
  end if;
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'clips'
  ) then
    alter publication supabase_realtime add table public.clips;
  end if;
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'calendar_events'
  ) then
    alter publication supabase_realtime add table public.calendar_events;
  end if;
end $$;

-- electron/sync/supabase_schema.sql
-- Supabase PostgreSQL Cloud Sync Schema + Row Level Security (RLS)
-- Apply via Supabase SQL Editor or Supabase MCP when connecting a cloud project.

-- 1. Branches / Authorized Terminals
create table if not exists public.branches (
  id text primary key,
  name text not null,
  location text,
  created_at timestamptz not null default now()
);

-- 2. Idempotent Outbox Sync Events (matches SupabaseSyncProvider in electron/sync/syncEngine.ts)
create table if not exists public.sync_events (
  entity_uuid text primary key,
  branch_id text not null default 'BR-01' references public.branches(id),
  entity_type text not null,
  operation text not null check (operation in ('create', 'update', 'delete')),
  payload jsonb not null default '{}'::jsonb,
  device_id text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_sync_events_updated_at
  on public.sync_events (updated_at asc);

create index if not exists idx_sync_events_branch_type
  on public.sync_events (branch_id, entity_type);

-- Seed default primary branch
insert into public.branches (id, name, location)
values ('BR-01', 'Zia Store Malakand - Main', 'Malakand, KPK')
on conflict (id) do nothing;

-- 3. Row Level Security (RLS)
alter table public.branches enable row level security;
alter table public.sync_events enable row level security;

-- Authenticated terminal users may read/write only their assigned branch_id (via JWT claim)
create policy "Authenticated users read branches"
  on public.branches for select
  to authenticated
  using (true);

create policy "Authenticated users read sync_events"
  on public.sync_events for select
  to authenticated
  using (
    branch_id = coalesce(
      (select auth.jwt() ->> 'branch_id'),
      'BR-01'
    )
  );

create policy "Authenticated users upsert sync_events"
  on public.sync_events for insert
  to authenticated
  with check (
    branch_id = coalesce(
      (select auth.jwt() ->> 'branch_id'),
      'BR-01'
    )
  );

create policy "Authenticated users update sync_events"
  on public.sync_events for update
  to authenticated
  using (
    branch_id = coalesce(
      (select auth.jwt() ->> 'branch_id'),
      'BR-01'
    )
  )
  with check (
    branch_id = coalesce(
      (select auth.jwt() ->> 'branch_id'),
      'BR-01'
    )
  );

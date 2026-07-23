-- ============================================================================
-- AM FORD WORKSHOP — COMPLETE DATABASE SETUP (idempotent)
-- ============================================================================
-- Run this ONCE in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query -> Run).
-- It is safe to re-run: it never DROPs tables or deletes data. It only creates
-- what is missing and refreshes functions/triggers/policies.
--
-- Creates every table the app code actually touches, including the `notifications`
-- table that was missing from docs/supabase_schema_enhanced.sql, plus the
-- `documents` storage bucket, realtime publication, RLS policies, triggers and
-- the default workflow (SLA) settings.
--
-- After running this, create your login with:  node scripts/seed-admin.mjs
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 credentials — one row per auth user (id = auth.users.id). Auto-populated
--     by the on_auth_user_created trigger below.
create table if not exists public.credentials (
  id         uuid references auth.users on delete cascade primary key,
  name       text,
  email      text unique,
  status     text default 'Active',                 -- 'Active' | 'Inactive'
  role       integer default 3,                     -- 0=Admin, 1=Sales, 2=Service, 3=Detailer
  timestamp  timestamptz default now(),
  joined     timestamptz default now()
);

-- 1.2 vehicles — the wide "master sheet" with 8 pipeline stages (planned/actual/by).
create table if not exists public.vehicles (
  id        uuid default gen_random_uuid() primary key,
  unique_id serial,
  timestamp timestamptz default now(),
  stock     text,
  model     text,
  year      text,
  make      text,
  source    text,
  mileage   text,
  fresh_trade_picture_uploaded_2_3_exterior_pictures text,
  sales_person_name    text,
  hand_over_to_service text,
  comments  text,
  priority  integer default 9999,
  ro_number text,
  key_tag   text,
  vehicle_display text,

  -- Stage planned/actual timestamps
  ro_open_ahmer_planned       timestamptz,
  ro_open_ahmer_actual        timestamptz,
  approval_sent_planned       timestamptz,
  approval_sent_actual        timestamptz,
  approval_completed_planned  timestamptz,
  approval_completed_actual   timestamptz,
  work_completed_planned      timestamptz,
  work_completed_actual       timestamptz,
  detail_received_planned     timestamptz,
  detail_received_actual      timestamptz,
  detail_completed_planned    timestamptz,
  detail_completed_actual     timestamptz,
  detail_inspection_planned   timestamptz,
  detail_inspection_actual    timestamptz,

  -- Detailing session tracking
  detail_start_time  timestamptz,
  detail_pause_time  timestamptz,
  detail_resume_time timestamptz,

  -- "who completed" attribution
  intake_by             text,
  ro_open_by            text,
  approval_sent_by      text,
  approval_completed_by text,
  work_completed_by     text,
  detail_received_by    text,
  detail_completed_by   text,
  detail_inspection_by  text,

  created_at timestamptz default now(),
  updated_at timestamptz default now(),

  -- Service data persistence
  service_pdf_url text,
  services_json   text,          -- JSON string of ServiceItem[]
  is_active       boolean default true
);

-- 1.3 remarks_log — stage comments + detailing-session event log (DET_SESSION_*)
create table if not exists public.remarks_log (
  id         uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id) on delete cascade,
  timestamp  timestamptz default now(),
  remark     text not null,
  user_name  text not null,
  user_email text,
  stage      text
);

-- 1.4 notifications — real-time activity feed (WAS MISSING from prior schema files)
create table if not exists public.notifications (
  id         uuid default gen_random_uuid() primary key,
  type       text not null default 'system',   -- 'lifecycle' | 'remark' | 'system'
  title      text,
  message    text,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  user_name  text,
  is_read    boolean default false,
  created_at timestamptz default now()
);

-- 1.5 workflow_settings — per-stage SLA durations
create table if not exists public.workflow_settings (
  id             uuid default gen_random_uuid() primary key,
  stage_name     text unique not null,
  duration_value integer not null,
  duration_unit  text not null,                -- minutes|hours|days|weeks|months|years
  description    text,
  is_active      boolean default true,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

-- 1.6 vehicle_services — service line items
create table if not exists public.vehicle_services (
  id                  uuid default gen_random_uuid() primary key,
  vehicle_id          uuid references public.vehicles(id) on delete cascade,
  service_code        text,
  service_description text not null,
  service_cost        numeric(10,2),
  payment_status      text default 'pending',   -- pending|approved|rejected|paid
  approval_status     text default 'pending',   -- pending|approved|rejected
  row_index           integer,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

-- 1.7 vehicle_documents — file attachments
create table if not exists public.vehicle_documents (
  id            uuid default gen_random_uuid() primary key,
  vehicle_id    uuid references public.vehicles(id) on delete cascade,
  document_type text not null,                  -- repair_order|invoice|photo|other
  document_url  text not null,
  file_name     text,
  file_size     integer,
  mime_type     text,
  uploaded_by   text,
  uploaded_at   timestamptz default now(),
  notes         text
);

-- 1.8 email_recipients — legacy recipient config (kept for compatibility)
create table if not exists public.email_recipients (
  id         uuid default gen_random_uuid() primary key,
  email      text not null,
  name       text,
  role       integer not null,
  is_active  boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(email, role)
);

-- 1.9 user_sessions — OTP / session management (declared in types)
create table if not exists public.user_sessions (
  id                 uuid default gen_random_uuid() primary key,
  email              text not null,
  otp_code           text,
  otp_expires_at     timestamptz,
  session_token      text,
  session_expires_at timestamptz,
  ip_address         text,
  user_agent         text,
  created_at         timestamptz default now()
);

-- 1.10 email_logs — outbound email audit
create table if not exists public.email_logs (
  id              uuid default gen_random_uuid() primary key,
  vehicle_id      uuid references public.vehicles(id) on delete set null,
  recipient_email text not null,
  recipient_name  text,
  subject         text not null,
  body            text,
  email_type      text,
  stage_name      text,
  status          text default 'sent',           -- sent|failed|pending
  error_message   text,
  sent_at         timestamptz default now()
);

-- 1.11 automation_logs — system automation audit
create table if not exists public.automation_logs (
  id              uuid default gen_random_uuid() primary key,
  vehicle_id      uuid references public.vehicles(id) on delete set null,
  automation_type text not null,
  action_taken    text not null,
  status          text default 'success',
  error_message   text,
  executed_at     timestamptz default now()
);

-- 1.12 ai_query_logs — AI assistant usage
create table if not exists public.ai_query_logs (
  id               uuid default gen_random_uuid() primary key,
  user_id          uuid references public.credentials(id) on delete set null,
  query_text       text not null,
  response_text    text,
  query_type       text,
  tokens_used      integer,
  response_time_ms integer,
  created_at       timestamptz default now()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================
create index if not exists idx_vehicles_stock          on public.vehicles(stock);
create index if not exists idx_vehicles_priority        on public.vehicles(priority);
create index if not exists idx_vehicles_created_at      on public.vehicles(created_at desc);
create index if not exists idx_remarks_vehicle_id       on public.remarks_log(vehicle_id);
create index if not exists idx_remarks_timestamp        on public.remarks_log(timestamp desc);
create index if not exists idx_notifications_created_at on public.notifications(created_at desc);
create index if not exists idx_notifications_vehicle_id on public.notifications(vehicle_id);
create index if not exists idx_services_vehicle_id      on public.vehicle_services(vehicle_id);
create index if not exists idx_documents_vehicle_id     on public.vehicle_documents(vehicle_id);
create index if not exists idx_email_logs_vehicle_id    on public.email_logs(vehicle_id);
create index if not exists idx_email_logs_sent_at       on public.email_logs(sent_at desc);

-- ============================================================================
-- 3. FUNCTIONS & TRIGGERS
-- ============================================================================

-- 3.1 updated_at maintenance
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_vehicles_updated_at on public.vehicles;
create trigger trg_vehicles_updated_at before update on public.vehicles
  for each row execute function public.update_updated_at_column();

drop trigger if exists trg_workflow_settings_updated_at on public.workflow_settings;
create trigger trg_workflow_settings_updated_at before update on public.workflow_settings
  for each row execute function public.update_updated_at_column();

drop trigger if exists trg_vehicle_services_updated_at on public.vehicle_services;
create trigger trg_vehicle_services_updated_at before update on public.vehicle_services
  for each row execute function public.update_updated_at_column();

-- 3.2 Auto-create a credentials row whenever a Supabase auth user is created.
--     The app's createUser() action UPDATEs this row afterward to set the real
--     role/status, so this trigger MUST exist for user creation to work.
--     NOTE: default role is 3 (Detailer, least privilege) on purpose — the app
--     promotes admins explicitly. (The old schema defaulted every new user to
--     Admin, which is unsafe.)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  -- Fail-closed: new auth users are created INACTIVE and role 3 (least privilege).
  -- The app's createUser() action explicitly sets status='Active' for real staff it
  -- provisions, so admin-created users work; but a random/public signup cannot log in
  -- until an admin activates them. (Also disable public signup in Auth settings.)
  insert into public.credentials (id, name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email,
    3,
    'Inactive'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 4. DEFAULT WORKFLOW (SLA) SETTINGS
-- ============================================================================
insert into public.workflow_settings (stage_name, duration_value, duration_unit, description) values
  ('ro_open_ahmer',      30, 'minutes', 'Time to open RO after intake'),
  ('approval_sent',      24, 'hours',   'Time to send approval after RO open'),
  ('approval_completed', 45, 'minutes', 'Time to finalize approval'),
  ('work_completed',     24, 'hours',   'Time to complete work'),
  ('detail_received',     1, 'hours',   'Time to receive for detailing'),
  ('detail_completed',   48, 'hours',   'Time to complete detailing'),
  ('detail_inspection',  15, 'minutes', 'Time for detail inspection')
on conflict (stage_name) do nothing;

-- ============================================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================================
-- The app's server actions use the service-role key (which bypasses RLS) for
-- most writes; the browser/anon client is used for realtime + a few reads.
-- These policies grant full access to any authenticated (logged-in) user and
-- deny anonymous access, matching the app's current design.

do $$
declare t text;
begin
  foreach t in array array[
    'credentials','vehicles','remarks_log','notifications','workflow_settings',
    'vehicle_services','vehicle_documents','email_recipients','user_sessions',
    'email_logs','automation_logs','ai_query_logs'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists %I on public.%I;', t||'_authenticated_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (true) with check (true);',
      t||'_authenticated_all', t
    );
  end loop;
end $$;

-- ============================================================================
-- 6. STORAGE BUCKET for uploaded service PDFs (uploadServiceDocument -> "documents")
-- ============================================================================
-- NOTE: wrapped in exception-tolerant blocks. In the Supabase SQL Editor the
-- whole script runs as ONE transaction, and creating a policy on storage.objects
-- can fail with "must be owner of table objects" — which would otherwise roll
-- back every table created above. These blocks let that step be skipped safely.
do $$
begin
  insert into storage.buckets (id, name, public)
  values ('documents', 'documents', true)
  on conflict (id) do nothing;
exception when others then
  raise notice 'storage.buckets step skipped: %', sqlerrm;
end $$;

do $$
begin
  execute 'drop policy if exists "documents_authenticated_all" on storage.objects';
  execute 'create policy "documents_authenticated_all" on storage.objects '
       || 'for all to authenticated using (bucket_id = ''documents'') with check (bucket_id = ''documents'')';
  execute 'drop policy if exists "documents_public_read" on storage.objects';
  execute 'create policy "documents_public_read" on storage.objects '
       || 'for select to anon using (bucket_id = ''documents'')';
exception when others then
  raise notice 'storage.objects policies skipped (create them via Dashboard -> Storage -> Policies if needed): %', sqlerrm;
end $$;

-- ============================================================================
-- 7. REALTIME — the Navbar subscribes to INSERTs on public.notifications
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
exception when others then
  raise notice 'realtime publication step skipped: %', sqlerrm;
end $$;

-- ============================================================================
-- DONE. Verify with:
--   select table_name from information_schema.tables
--   where table_schema = 'public' order by table_name;
-- ============================================================================

-- The Patient: multi-clinic operations schema
-- Run in the Supabase SQL editor, then enable Realtime for the listed operational tables.

create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('clinic_admin', 'receptionist', 'doctor');
exception when duplicate_object then null;
end $$;

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'Africa/Johannesburg',
  operating_hours text not null default '08:00-17:00',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  clinic_id uuid references public.clinics(id) on delete set null,
  full_name text not null default '',
  role public.user_role not null default 'receptionist',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  display_key text not null,
  name text not null,
  specialty text,
  room text,
  working_hours text default '08:30-16:30',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, display_key)
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  id_number text not null,
  full_name text not null,
  phone text not null,
  email text,
  preferred_notification_method text not null default 'WhatsApp',
  no_show_count integer not null default 0,
  cancellation_count integer not null default 0,
  average_arrival_timing text not null default 'Unknown',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, id_number)
);

create table if not exists public.appointment_types (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  name text not null,
  default_duration_minutes integer not null check (default_duration_minutes > 0),
  buffer_minutes integer not null default 0 check (buffer_minutes >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, name)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete restrict,
  appointment_type_id uuid references public.appointment_types(id) on delete set null,
  scheduled_at timestamptz not null,
  expected_duration_minutes integer not null check (expected_duration_minutes > 0),
  status text not null default 'Upcoming' check (status in ('Upcoming', 'Arrived', 'In Consult', 'Done', 'Cancelled', 'No Show')),
  consent boolean not null default false,
  arrived_at timestamptz,
  actual_start_time timestamptz,
  actual_end_time timestamptz,
  status_updated_at timestamptz,
  notification_status text not null default 'Not needed',
  self_check_in_used boolean not null default false,
  source text not null default 'Manual',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.waiting_room (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  arrived_at timestamptz not null default now(),
  self_check_in_used boolean not null default false,
  queue_position integer,
  estimated_consult_start timestamptz,
  status text not null default 'waiting' check (status in ('waiting', 'called', 'in_consult', 'completed', 'left')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, appointment_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  patient_id uuid references public.patients(id) on delete set null,
  notification_type text not null default 'WhatsApp',
  reason text,
  message text not null,
  status text not null default 'Pending' check (status in ('Not needed', 'Pending', 'Sent', 'Delivered', 'Failed', 'Queued', 'Excluded')),
  acknowledged boolean not null default false,
  sent_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.operational_events (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,
  patient_id uuid references public.patients(id) on delete set null,
  event_type text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  message text not null,
  payload jsonb not null default '{}'::jsonb,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.emergency_callouts (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  apply_to text not null default 'selected' check (apply_to in ('selected', 'all')),
  reason text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  start_time timestamptz not null default now(),
  estimated_return_time timestamptz not null,
  end_time timestamptz,
  notify_affected boolean not null default true,
  affected_appointment_ids uuid[] not null default '{}',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  provider text not null check (provider in ('google', 'outlook', 'csv')),
  connected boolean not null default false,
  selected_calendar text,
  auto_sync boolean not null default false,
  last_sync_time timestamptz,
  imported_count integer not null default 0,
  errors_count integer not null default 0,
  duplicates_count integer not null default 0,
  duplicate_handling text default 'Skip exact match',
  health text not null default 'Idle',
  mapping jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, provider)
);

create table if not exists public.settings (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade unique,
  default_buffer_time integer not null default 5,
  delay_threshold integer not null default 15,
  significant_delay_threshold integer not null default 30,
  final_notification_window integer not null default 30,
  operating_hours text not null default '08:00-17:00',
  notification_rules jsonb not null default '[]'::jsonb,
  doctor_schedules jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$ declare table_name text;
begin
  foreach table_name in array array[
    'clinics', 'users', 'doctors', 'patients', 'appointment_types', 'appointments',
    'waiting_room', 'emergency_callouts', 'integrations', 'settings'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name);
  end loop;
end $$;

create or replace function public.user_clinic_id()
returns uuid language sql stable security definer set search_path = public as $$
  select clinic_id from public.users where id = auth.uid()
$$;

create or replace function public.user_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.users where id = auth.uid()
$$;

alter table public.clinics enable row level security;
alter table public.users enable row level security;
alter table public.doctors enable row level security;
alter table public.patients enable row level security;
alter table public.appointment_types enable row level security;
alter table public.appointments enable row level security;
alter table public.waiting_room enable row level security;
alter table public.notifications enable row level security;
alter table public.operational_events enable row level security;
alter table public.emergency_callouts enable row level security;
alter table public.integrations enable row level security;
alter table public.settings enable row level security;

create policy "clinic members can read clinic" on public.clinics for select using (id = public.user_clinic_id());
create policy "clinic admins can update clinic" on public.clinics for update using (id = public.user_clinic_id() and public.user_role() = 'clinic_admin');

create policy "users can read clinic users" on public.users for select using (clinic_id = public.user_clinic_id() or id = auth.uid());
create policy "admins can manage clinic users" on public.users for all using (clinic_id = public.user_clinic_id() and public.user_role() = 'clinic_admin') with check (clinic_id = public.user_clinic_id() and public.user_role() = 'clinic_admin');

create policy "clinic users can read doctors" on public.doctors for select using (clinic_id = public.user_clinic_id());
create policy "admins can manage doctors" on public.doctors for all using (clinic_id = public.user_clinic_id() and public.user_role() = 'clinic_admin') with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read patients" on public.patients for select using (clinic_id = public.user_clinic_id());
create policy "clinic staff can manage patients" on public.patients for all using (clinic_id = public.user_clinic_id() and public.user_role() in ('clinic_admin', 'receptionist')) with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read appointment types" on public.appointment_types for select using (clinic_id = public.user_clinic_id());
create policy "admins can manage appointment types" on public.appointment_types for all using (clinic_id = public.user_clinic_id() and public.user_role() = 'clinic_admin') with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read appointments" on public.appointments for select using (clinic_id = public.user_clinic_id());
create policy "clinic staff can manage appointments" on public.appointments for all using (clinic_id = public.user_clinic_id() and public.user_role() in ('clinic_admin', 'receptionist', 'doctor')) with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read waiting room" on public.waiting_room for select using (clinic_id = public.user_clinic_id());
create policy "clinic staff can manage waiting room" on public.waiting_room for all using (clinic_id = public.user_clinic_id() and public.user_role() in ('clinic_admin', 'receptionist', 'doctor')) with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read notifications" on public.notifications for select using (clinic_id = public.user_clinic_id());
create policy "clinic staff can manage notifications" on public.notifications for all using (clinic_id = public.user_clinic_id() and public.user_role() in ('clinic_admin', 'receptionist', 'doctor')) with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read operational events" on public.operational_events for select using (clinic_id = public.user_clinic_id());
create policy "clinic staff can create operational events" on public.operational_events for insert with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read emergency callouts" on public.emergency_callouts for select using (clinic_id = public.user_clinic_id());
create policy "clinic staff can manage emergency callouts" on public.emergency_callouts for all using (clinic_id = public.user_clinic_id() and public.user_role() in ('clinic_admin', 'receptionist', 'doctor')) with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read integrations" on public.integrations for select using (clinic_id = public.user_clinic_id());
create policy "admins can manage integrations" on public.integrations for all using (clinic_id = public.user_clinic_id() and public.user_role() = 'clinic_admin') with check (clinic_id = public.user_clinic_id());

create policy "clinic users can read settings" on public.settings for select using (clinic_id = public.user_clinic_id());
create policy "admins can manage settings" on public.settings for all using (clinic_id = public.user_clinic_id() and public.user_role() = 'clinic_admin') with check (clinic_id = public.user_clinic_id());

do $$ declare table_name text;
begin
  foreach table_name in array array[
    'appointments', 'waiting_room', 'notifications', 'operational_events', 'emergency_callouts', 'integrations'
  ] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end $$;

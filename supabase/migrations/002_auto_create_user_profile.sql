-- Auto-link a valid Supabase Auth user to the Demo Family Practice clinic.
-- This allows first-login bootstrap without weakening table RLS policies.

create or replace function public.ensure_demo_clinic_user_profile()
returns public.users
language plpgsql
security definer
set search_path = public
as $$
declare
  authenticated_user_id uuid := auth.uid();
  authenticated_email text := auth.email();
  demo_clinic_id uuid;
  existing_profile public.users;
  created_profile public.users;
begin
  if authenticated_user_id is null then
    raise exception 'No authenticated Supabase user is available for profile bootstrap.';
  end if;

  select *
  into existing_profile
  from public.users
  where id = authenticated_user_id;

  if found then
    return existing_profile;
  end if;

  select id
  into demo_clinic_id
  from public.clinics
  where name = 'Demo Family Practice'
  order by created_at asc
  limit 1;

  if demo_clinic_id is null then
    insert into public.clinics (name, timezone, operating_hours)
    values ('Demo Family Practice', 'Africa/Johannesburg', '08:00-17:00')
    returning id into demo_clinic_id;
  end if;

  insert into public.users (id, clinic_id, full_name, role)
  values (
    authenticated_user_id,
    demo_clinic_id,
    coalesce(nullif(authenticated_email, ''), 'Clinic Admin'),
    'clinic_admin'
  )
  on conflict (id) do update
    set clinic_id = coalesce(public.users.clinic_id, excluded.clinic_id),
        role = coalesce(public.users.role, excluded.role),
        full_name = coalesce(nullif(public.users.full_name, ''), excluded.full_name)
  returning * into created_profile;

  return created_profile;
end;
$$;

revoke all on function public.ensure_demo_clinic_user_profile() from public;
grant execute on function public.ensure_demo_clinic_user_profile() to authenticated;

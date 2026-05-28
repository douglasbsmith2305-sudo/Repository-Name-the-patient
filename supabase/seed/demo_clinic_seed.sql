-- Optional demo data for The Patient.
-- 1. Create a Supabase Auth user in Authentication > Users.
-- 2. Copy that auth user UUID.
-- 3. Run this in the Supabase SQL editor.

insert into public.clinics (id, name, timezone, operating_hours)
values ('11111111-1111-1111-1111-111111111111', 'Demo Family Practice', 'Africa/Johannesburg', '08:00-17:00')
on conflict (id) do update set name = excluded.name;

insert into public.users (id, clinic_id, full_name, role)
values (
  '8e303d1e-653a-48d8-9eb9-fbe98601cf52',
  '11111111-1111-1111-1111-111111111111',
  'Douglas Bruce-Smith',
  'clinic_admin'
)
on conflict (id) do update
set clinic_id = excluded.clinic_id,
    full_name = excluded.full_name,
    role = excluded.role;

insert into public.doctors (id, clinic_id, display_key, name, specialty, room, working_hours)
values
  ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 'smith', 'Dr Smith', 'Family Practice', 'Room 2', '08:30-16:30'),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'adams', 'Dr Adams', 'Dentistry', 'Dental 1', '08:30-15:30')
on conflict (clinic_id, display_key) do update set name = excluded.name, specialty = excluded.specialty;

insert into public.appointment_types (id, clinic_id, name, default_duration_minutes, buffer_minutes)
values
  ('33333333-3333-3333-3333-333333333331', '11111111-1111-1111-1111-111111111111', 'General Consultation', 15, 5),
  ('33333333-3333-3333-3333-333333333332', '11111111-1111-1111-1111-111111111111', 'Follow-up', 10, 5),
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Check-up', 15, 5),
  ('33333333-3333-3333-3333-333333333334', '11111111-1111-1111-1111-111111111111', 'Procedure', 45, 10),
  ('33333333-3333-3333-3333-333333333335', '11111111-1111-1111-1111-111111111111', 'Emergency', 30, 10),
  ('33333333-3333-3333-3333-333333333336', '11111111-1111-1111-1111-111111111111', 'Script Renewal', 10, 0),
  ('33333333-3333-3333-3333-333333333337', '11111111-1111-1111-1111-111111111111', 'Dental Cleaning', 30, 5),
  ('33333333-3333-3333-3333-333333333338', '11111111-1111-1111-1111-111111111111', 'Extraction', 45, 10)
on conflict (clinic_id, name) do update set default_duration_minutes = excluded.default_duration_minutes, buffer_minutes = excluded.buffer_minutes;

insert into public.settings (
  clinic_id,
  default_buffer_time,
  delay_threshold,
  significant_delay_threshold,
  final_notification_window,
  operating_hours,
  notification_rules,
  doctor_schedules
)
values (
  '11111111-1111-1111-1111-111111111111',
  5,
  15,
  30,
  30,
  '08:00-17:00',
  '[
    "Only notify patients when delay is 15 minutes or more.",
    "Do not send come-later updates inside final 30 minutes.",
    "Never delay the next 2 patients in the live queue.",
    "Use suggested arrival windows, not exact times."
  ]'::jsonb,
  '[
    {"doctorId":"22222222-2222-2222-2222-222222222221","days":"Mon-Fri","hours":"08:30-16:30","room":"Room 2"},
    {"doctorId":"22222222-2222-2222-2222-222222222222","days":"Mon-Thu","hours":"08:30-15:30","room":"Dental 1"}
  ]'::jsonb
)
on conflict (clinic_id) do update set notification_rules = excluded.notification_rules;

insert into public.integrations (clinic_id, provider, selected_calendar, mapping, health)
values
  ('11111111-1111-1111-1111-111111111111', 'google', 'dr-smith-primary', '{}'::jsonb, 'Idle'),
  ('11111111-1111-1111-1111-111111111111', 'outlook', 'adams-dental', '{}'::jsonb, 'Idle'),
  (
    '11111111-1111-1111-1111-111111111111',
    'csv',
    null,
    '{"patientName":"Full Name","phone":"Mobile","idNumber":"Patient ID","appointmentTime":"Start Time","doctor":"Provider","appointmentType":"Visit Type"}'::jsonb,
    'Needs review'
  )
on conflict (clinic_id, provider) do nothing;

insert into public.patients (id, clinic_id, id_number, full_name, phone, email, preferred_notification_method, no_show_count, cancellation_count, average_arrival_timing)
values
  ('44444444-4444-4444-4444-444444444441', '11111111-1111-1111-1111-111111111111', '8403120084082', 'Amina Jacobs', '+27 82 555 0142', 'amina.jacobs@example.com', 'WhatsApp', 0, 0, '6 min early'),
  ('44444444-4444-4444-4444-444444444442', '11111111-1111-1111-1111-111111111111', '7609215121088', 'Michael Naidoo', '+27 73 555 0188', 'michael.naidoo@example.com', 'SMS', 0, 0, '9 min early'),
  ('44444444-4444-4444-4444-444444444443', '11111111-1111-1111-1111-111111111111', '9011020345087', 'Thandi Mokoena', '+27 81 555 0110', 'thandi.mokoena@example.com', 'WhatsApp', 0, 1, '7 min early'),
  ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', '6906045036083', 'Johan Botha', '+27 84 555 0133', 'johan.botha@example.com', 'SMS', 1, 0, '11 min early'),
  ('44444444-4444-4444-4444-444444444445', '11111111-1111-1111-1111-111111111111', '8801140256081', 'Priya Govender', '+27 79 555 0177', 'priya.govender@example.com', 'WhatsApp', 0, 0, '4 min late'),
  ('44444444-4444-4444-4444-444444444446', '11111111-1111-1111-1111-111111111111', '9307110786084', 'Lerato Dlamini', '+27 72 555 0191', 'lerato.dlamini@example.com', 'WhatsApp', 0, 0, 'On time'),
  ('44444444-4444-4444-4444-444444444447', '11111111-1111-1111-1111-111111111111', '9505180234086', 'Sarah Petersen', '+27 76 555 0164', 'sarah.petersen@example.com', 'WhatsApp', 0, 2, '3 min early'),
  ('44444444-4444-4444-4444-444444444448', '11111111-1111-1111-1111-111111111111', '7909065229088', 'Sipho Khumalo', '+27 71 555 0128', 'sipho.khumalo@example.com', 'SMS', 0, 0, '5 min early')
on conflict (clinic_id, id_number) do update set full_name = excluded.full_name, phone = excluded.phone;

insert into public.appointments (
  id, clinic_id, patient_id, doctor_id, appointment_type_id, scheduled_at, expected_duration_minutes,
  status, consent, arrived_at, actual_start_time, actual_end_time, notification_status, source
)
values
  ('55555555-5555-5555-5555-555555555551', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444441', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333331', current_date + time '08:30', 15, 'Done', true, null, current_date + time '08:37', current_date + time '08:58', 'Sent', 'Seed'),
  ('55555555-5555-5555-5555-555555555552', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444442', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333332', current_date + time '08:45', 10, 'Done', true, null, current_date + time '08:59', current_date + time '09:14', 'Sent', 'Seed'),
  ('55555555-5555-5555-5555-555555555553', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444443', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333333', current_date + time '09:00', 15, 'In Consult', true, current_date + time '09:12', current_date + time '09:18', null, 'Excluded - already arrived', 'Seed'),
  ('55555555-5555-5555-5555-555555555554', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333331', current_date + time '09:20', 15, 'Arrived', true, current_date + time '09:21', null, null, 'Excluded - already arrived', 'Seed'),
  ('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444445', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333336', current_date + time '09:40', 10, 'Upcoming', true, null, null, null, 'Pending', 'Seed'),
  ('55555555-5555-5555-5555-555555555556', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444446', '22222222-2222-2222-2222-222222222221', '33333333-3333-3333-3333-333333333335', current_date + time '10:00', 30, 'Upcoming', true, null, null, null, 'Pending', 'Seed'),
  ('55555555-5555-5555-5555-555555555557', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444447', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333337', current_date + time '09:15', 30, 'Arrived', true, current_date + time '09:18', null, null, 'Excluded - already arrived', 'Seed'),
  ('55555555-5555-5555-5555-555555555558', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444448', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333338', current_date + time '09:35', 45, 'Upcoming', true, null, null, null, 'Not needed', 'Seed')
on conflict (id) do update
set scheduled_at = excluded.scheduled_at,
    expected_duration_minutes = excluded.expected_duration_minutes,
    status = excluded.status,
    consent = excluded.consent,
    arrived_at = excluded.arrived_at,
    actual_start_time = excluded.actual_start_time,
    actual_end_time = excluded.actual_end_time,
    notification_status = excluded.notification_status,
    source = excluded.source;

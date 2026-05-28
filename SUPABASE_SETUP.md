# Supabase Setup For The Patient

The Patient now uses Supabase Auth, PostgreSQL, and Realtime for clinic operations data.

## Environment

Create `.env.local`:

```bash
VITE_SUPABASE_URL=https://sggylhvfbjpmvjeevfcv.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_aH-euXsJgek9DUPTmP65tg_PxAM-TCs
```

## Database

1. Open Supabase SQL Editor.
2. Run `supabase/migrations/001_initial_schema.sql`.
3. Run `supabase/migrations/002_auto_create_user_profile.sql`.
4. In Supabase Auth, create a user with email/password.
5. Optional: run `supabase/seed/demo_clinic_seed.sql` for demo appointments. Replace `00000000-0000-0000-0000-000000000000` with that Auth user UUID first.

After migration `002`, the app automatically creates or links a `public.users` row for authenticated users and assigns `clinic_admin` on first sign-in.

## Realtime

The migration adds the operational tables to `supabase_realtime`:

- `appointments`
- `waiting_room`
- `notifications`
- `operational_events`
- `emergency_callouts`
- `integrations`

If a table is already in the publication, Supabase may report that it already exists. That is safe; leave the table enabled in Database > Replication.

## Roles

Roles are stored in `public.users.role`:

- `clinic_admin`: full clinic operations, settings, integrations, analytics
- `receptionist`: dashboard, patient profile, check-in, display, calendar, analytics
- `doctor`: dashboard, patient profile, display, calendar

## Local Development

Install dependencies, then run Vite:

```bash
pnpm install
pnpm run dev
```

Build:

```bash
pnpm run build
```

## Architecture Notes

- Supabase client: `src/lib/supabaseClient.js`
- Auth hook: `src/hooks/useAuth.js`
- Clinic data/realtime hook: `src/hooks/useClinicData.js`
- Database-to-UI mappers: `src/services/supabaseMappers.js`
- Typed JSDoc models: `src/models/types.js`
- Operational queue logic remains in `src/flowLogic.js`

The UI still calculates live queue intelligence client-side for responsiveness. Supabase persists the source events and broadcasts changes; this keeps the app ready for Supabase Realtime, WhatsApp delivery workers, Google/Outlook sync jobs, analytics, and future medical integrations.

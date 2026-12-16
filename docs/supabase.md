# Supabase setup and security

Supabase supplies authentication and Postgres persistence. Transcription and model inference run outside Supabase. This project currently does not use Supabase Storage, Realtime, or Edge Functions; downloaded media is temporary worker data.

## Create your own project

1. Create a Supabase project. In SQL Editor run [schema.sql](schema.sql) **once on a new database**. It creates tables, indexes, policies, and starter content; it is not a rerunnable migration for an existing database.
2. Run [processing-guardrails.sql](processing-guardrails.sql). This additive migration can be rerun without resetting credit counters.
3. Copy `app/.env.example` to `app/.env.local`. Set your project's `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY`. Obtain values from the project API settings. Never commit real values.
4. Enable Google in Supabase Authentication → Sign In / Providers, using your own Google OAuth client. Register the Supabase callback URL shown by that provider in Google Cloud. Apple is not implemented for the free trial.
5. In Authentication → URL Configuration set your Site URL and allow the app callbacks, for example `http://localhost:3000/auth/callback` and `https://YOUR-APP.vercel.app/auth/callback`. Use the exact production domain you deploy.
6. Start the app, select onboarding interests, and sign in with Google. Selected interests are stored in user metadata; starter cards are copied into the user's private queue. Existing email users may sign in, but email-only identities cannot process free videos.

Configure a hosted HTTPS worker and matching `VIDEO_WORKER_TOKEN`, plus `ANTHROPIC_API_KEY`, for production processing. See [worker setup](../worker/README.md). Setting Supabase credentials alone does not enable video processing.

## Data model

| Table | Purpose | Browser access |
| --- | --- | --- |
| `intent_tags` | Curated interest categories | Read only |
| `starter_cards` | Hand-written onboarding actions | Read only |
| `saves` | Owner, source URL, transcript, summary, action status | Own rows through RLS |
| `processing_limits` | Shared daily/lifetime ceilings and kill switch | None |
| `free_processing_credits` | Three lifetime credits per hashed Google identity | None |
| `processing_attempts` | Reservations, leases, and attempt outcomes | None |
| `processing_daily_usage` | Global daily retrieval/summary counters | None |
| `plans`, `plan_steps`, `plan_sources` | Reserved v2 planning feature | Owner policies for plans/steps; sources denied |

`saves.raw_text` stores versioned transcript JSON, including optional interest IDs and suggested actions. Caching before inference allows summary retries without downloading/transcribing again. No video files are stored in Supabase.

## Security boundaries

- RLS limits saves to `auth.uid() = user_id`. The public schema enables RLS on every application table, including the reserved `plan_sources` table, which intentionally has no client policies.
- Supabase's service-role key bypasses RLS. It is isolated behind a `server-only` module. Privileged route handlers must verify the session and constrain queries by the authenticated user ID.
- Quota functions have a fixed search path and service-role-only execution grants. Browser clients cannot edit counters or grant themselves credits.
- Credits are reserved transactionally, then charged immediately before inference. Retrieval failures release reservations; an AI-started failure counts. Same-Google-account recreation does not reset the hashed identity ledger.
- Default app-wide limits are 30 AI starts/day and 100 total, plus retrieval limits and a kill switch. These count calls; they do not measure a model account's balance.
- Signup through Google does not establish one account per person. Paid subscription entitlements are not implemented.

## Existing database: check before changing

Do not rerun the fresh-project schema on a populated database. Inspect Security Advisor and the catalog first:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

select tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

If the reserved, unused `plan_sources` table is confirmed to lack RLS, the minimal fix is:

```sql
alter table public.plan_sources enable row level security;
```

With no policies this denies normal browser clients access; it does not delete rows. Confirm intended use before applying this to a different deployment. Verify all other application tables and function grants too; one fixed table is not a complete security review.

## Verify your deployment

1. Check Security Advisor and confirm all public application tables have RLS enabled.
2. Sign in as user A, complete onboarding, reload, and verify starter cards persist. Mark a card done and verify the database and queue update.
3. With two separate test accounts, verify neither can read or update the other's saves using their own signed-in Supabase client. Do not use the service-role client to test RLS.
4. Confirm anonymous `/api/saves` and `/api/pipeline` requests return 401. Confirm a browser client cannot query private quota tables or execute quota RPCs.
5. With a configured worker/model, process one supported public URL and reload to verify transcript, summary, actions, and status persisted. A fourth AI attempt must be denied after three credits are spent. Use isolated test identities; do not reset real users' counters.
6. Run the documented app and worker checks. Automated quota tests use embedded Postgres and do not spend model credits.

## Vercel

Deploy the `app/` directory with its own environment variables. Add the three Supabase variables above and, when ready, the hosted worker URL/token and production inference key. Never upload `.env.local` or local `.vercel` state. Configure Supabase's production callback allowlist for the deployed URL.

Free projects can be paused; a paused project prevents sign-in and database-backed screens from working. Resume the existing project in its dashboard before testing. Dashboard usage with no active projects is not proof that stored data is empty. Avoid presenting the fictional `/demo` as proof of live database writes.

## Verification record — December 16, 2026

The existing project was resumed after a Free-plan pause. Live catalog inspection found RLS disabled on `intent_tags`, `starter_cards`, and `plan_sources`. Read-only policies were added for the two public catalogs and RLS enabled on all three; all ten application tables now report RLS enabled. Existing user data was retained.

Live API checks verified signed-in save creation/read/update, cross-user read/update isolation, public catalog reads, denied access to private quota tables/functions, and Google-only free-processing eligibility. Temporary test accounts and their fixtures were removed; no model credits were spent. The fresh-project source schema was also executed in embedded Postgres and passed ownership checks. The deployed Vercel app also rendered an authenticated digest and card detail from a persisted test fixture; its mark-done API updated Postgres and a queue reload reflected the change. These checks do not replace a full security audit or establish live Google OAuth/video-worker availability.

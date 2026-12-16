# HANDOFF — read this first, every session, before touching code

This file is the single source of truth for "what's actually going on" in this repo,
kept current specifically because work on this project alternates between two paid
tools on separate usage limits (Claude and Codex CLI, $20/mo each) — whichever one
picks up next should NOT have to re-derive context from a chat history it can't see.

**Rule for every session, either tool:** before doing anything, read this file plus
`docs/tasks.md` (the sprint checklist) and `docs/build-plan.md` (the plan/principles).
Before ending a session (running low on usage, or task complete), UPDATE this file's
"Last session" and "Next up" sections — a few bullets, not a novel — so the next tool
in doesn't repeat work or lose a decision. Treat stale info here as worse than no info:
overwrite, don't append forever.

---

## What this project is

De-Hoard: neurodivergent-first app. Share a TikTok/IG post you'll "get to someday"
straight from the share sheet; AI turns it into one clear next step. No folders, no
dashboard, one queue. Part of the "Proven App GTM Challenge" — niche down a proven app
category, ship ~20% better, sell a lifetime deal, speed-run to $5k MRR-equivalent.

Full plan: `docs/build-plan.md`. Sprint checklist: `docs/tasks.md`. Schema:
`docs/schema.sql`. Copy voice bank: `docs/quotes.md`. Market research (rarely changes):
`docs/niches-research.md`. Design/automation reference stack:
`docs/design-agent-reference.md`.

Mockups still live as Claude Artifacts on purpose (interactive canvases, not files):
- App Screens: https://claude.ai/code/artifact/1c4cb2e1-9a78-4bfd-bd2f-81a01eb1c53e
- Landing page (original design): https://claude.ai/code/artifact/594f9ea3-cfde-4cda-abdd-0dccb1616d40
- Build Tracker (live status page, updated by whichever tool is working): https://claude.ai/code/artifact/e294a0b8-9505-4a57-bd05-9acd171bb585

## Current state (2026-12-16)

**Availability:** Supabase project `pudwzhgshkfxwntvnkth` restored Dec 16. Live Vercel
signed-in digest/detail, persisted card, mark-done API and reload passed with an isolated
test account. Two-user database isolation passed; test users/fixtures removed. All ten
public application tables have RLS enabled after repairing three confirmed gaps.

**Authenticated local app:** Supabase restored. Real signed-in video → Whisper → Codex
summary/action → per-user persistence → done passed in 27 seconds before trial limits.
Nate confirmed preview transcription/summary works, then requested cost/signup safeguards.

**Trial guardrails installed:** Google sign-in required for free processing (Apple later,
per Nate's explicit choice). 3 lifetime AI summary attempts per hashed Google provider
identity; atomic reservations, private ledger, expiry, cooldown, per-identity retrieval
limits, shared daily/total ceilings and kill switch. Migration installed in live Supabase;
application safeguards are now deployed to Vercel. See `worker/README.md` safeguards.

**Preview:** existing browser-local cards remain viewable at `/preview`, but anonymous
processing is closed; Add/Retry directs to sign-in. New work uses the metered `/digest`.

**Production:** https://app-nine-sooty-73.vercel.app serves this code (Dec 16 deployment).
Production still uses Claude (previously insufficient API credits; not rechecked) and needs worker hosting. Local
summaries use Nate's Codex CLI login. Google enabled/Apple disabled confirmed via read-only
Supabase settings; `.env.local`, auth configuration and original app data are unchanged.

## Last session (2026-12-16, Codex — public portfolio release)

- Nate authorized a GitHub push, live deployment, and public repository for a job
  application. Source release e2db670 pushed to origin/master; keolazy/de-hoard is
  confirmed PUBLIC with /demo as its homepage. Staged source and available Git history
  secret scans passed; real environment files and deployment credentials remain ignored.
- Replaced stale README with live/demo links, architecture, setup, tests, and honest
  processing limitations. Added docs/supabase.md covering schema, OAuth, RLS, private
  quota RPCs, deployment and verification. Source schema now protects plan_sources.
- Updated Next/eslint-config-next to 16.5.2 and compatible transitive security fixes.
  Full npm audit reports zero vulnerabilities. All 52 app tests, 18 worker tests, lint
  and production build passed. Fresh schema executed in embedded Postgres: six tables
  have RLS; own save persists; foreign insert/read/update denied.
- Resumed existing Supabase project without changing auth settings or env files.
  Live catalog found intent_tags, starter_cards, plan_sources lacked RLS. Added public
  read-only policies for the first two and enabled RLS on all three. Rechecked: all ten
  application tables protected. Existing data retained (5 tags, 20 starter cards, 2 saves).
- Live API tests verified two-user ownership isolation, private quota access denial,
  public catalog access and Google-required trial eligibility. Live Vercel authenticated
  /digest and /digest/[id] rendered an actual persisted fixture; PATCH marked it done
  and reload removed it from queue. All three temporary test users/fixtures removed.
  No AI credits spent. Google browser OAuth and production video ingestion not retested.
- Production deploy dpl_3YcAMKWEGHzbP95Du6insr7BDPEj is READY at
  https://app-nine-sooty-73.vercel.app. Public demo filter, expand and action summaries
  verified. Landing/demo/onboarding 200, unauthenticated digest redirects, save/pipeline
  POSTs 401, production preview API 404. Deploy from repository root: Vercel root is app/.
- macOS briefly retained negative DNS cache after restoration; a process-local fresh
  resolver enabled initial API checks, then normal DNS worked for live app verification.

## Next up

1. Portfolio links are public and database-backed persistence is verified. Recheck project
   availability before applications/interviews: Supabase Free can pause after inactivity.
   Google OAuth/browser onboarding remains worth a fresh real-user check.
2. Host/configure transcription worker and fund production inference; then test an actual
   signed-in URL end to end. Public /demo is fictional and does not prove live ingestion.
3. Fix snooze return and failed action-response handling; add privacy/support/deletion
   paths and paid entitlements before broad traffic. Free processing retains three-credit
   identity limit and shared ceilings. Do not remove caps for portfolio visitors.
4. Hooks remain enabled locally; scan source/history before future pushes. No license
   grant or paid-plan implementation was added merely by making the repository public.

## Open questions / decisions needing a human call

- **`starter_cards` schema has no `source_caption` column.** The seed SQL puts the
  plausible saved-post caption as a SQL comment for review only. Decide: add a
  nullable `source_caption text` column (and mirror it into `saves.raw_text` on copy),
  or drop the caption context entirely. Not yet decided.
- **Landing page has no lifetime-deal pricing copy.** Was it intentionally deferred to
  post-launch, or is it missing? Not yet diffed against the original Artifact design
  for full copy/section parity either — do that once, by eye, before shipping.
- **Future landing-page tests:** keep the current page as the general-purpose positioning,
  then consider two focused variants: (1) ADHD-specific copy around shiny-object syndrome,
  "jack of all trades, master of none", and saved-video overload; (2) a life-reset/take-
  charge page for people at a low point who want to make a powerful change and regain
  agency. Nate especially likes the emotional potential of the life-reset angle.
- **Native app (Expo) is explicitly out of scope for this sprint** — see
  `docs/tasks.md`. Don't build toward it until the web version validates.

## Working agreement (both tools, please follow)

- The committed files in this repo are the source of truth, not conversation memory in
  either tool — if a chat's understanding conflicts with what's actually in the repo,
  the repo wins.
- Planning/spec work can happen in whichever tool is cheapest/fastest at the moment,
  but the *output* lands here as a committed file before ending the session.
- Don't touch `.env.local`, Supabase auth config, or run destructive SQL without the
  user explicitly reviewing it first (see the starter-cards SQL note above).
- Keep this file short and current — replace stale bullets, don't just append.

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
Production now uses OpenAI Responses API (`gpt-6.1-terra`, reasoning disabled), replacing
Claude at Nate's request. Modal worker is deployed and real Reel transcription passed.
An OpenAI project/key is configured, but API balance is $0; full hosted summary is pending
funding. Local summaries continue using Nate's Codex CLI login. Google enabled/Apple disabled confirmed via read-only
Supabase settings; `.env.local`, auth configuration and original app data are unchanged.

## Last session (2026-12-16, Codex — hosted worker and OpenAI switch)

- Nate requested real live URL transcription/summaries for job reviewers, then chose
  OpenAI instead of Claude (no Claude subscription). Confirmed Anthropic API has no
  balance; OpenAI Personal org also shows $0 and no payment method. Codex/ChatGPT
  subscription balance is separate from API funding. No billing purchase made.
- Connected Modal via GitHub basic email-read sign-in and CLI token profile de-hoard
  (credentials live only in ~/.modal.toml, not Git). Deployed worker/modal_app.py to
  https://keolazy--de-hoard-video-worker-serve.us-east.modal.run with cached Whisper
  small, FFmpeg, two CPU cores, 4 GiB, max one container, min zero, 60s idle window.
  Secret de-hoard-video-worker contains VIDEO_WORKER_TOKEN; matching Vercel production
  URL/token set securely. No Supabase/model credentials uploaded to worker.
- Hosted /health 200; unauthenticated /transcribe 401. Authenticated real Reel
  Df5uoSBK01n transcribed in 28.5s: duration 63.833s, 1,406 chars, 22 segments. Ephemeral
  verification app stopped after test; no permanent diagnostic endpoint added.
- Replaced Anthropic SDK with OpenAI SDK, strict Responses JSON schema, no tools,
  store:false, reasoning:none, max 800 output tokens, no retries, 45s timeout. Default
  gpt-6.1-terra verified in current official docs; configurable OPENAI_SUMMARY_MODEL.
  Local Codex CLI implementation remains unchanged except shared schema reuse.
- Created dedicated OpenAI de-hoard project proj_gu8EuDCXA81C3coPJpAi1rcN, key named
  de-hoard-vercel, Responses-write-only, $5 monthly key limit (enforcement can lag),
  no expiration. Saved directly into Vercel OPENAI_API_KEY as Secret using UI; key never
  printed, stored in repository, or copied into .env.local. No API requests succeeded
  against this unfunded account; a real hosted summary still must be tested.
- Added authenticated Read transcript details to real saved-card view. Production
  save/pipeline routes now reject missing setup before any credit reservation/charge.
  Modal job deadline is 120s to stay within its 150s HTTP limit; local default 240s.
- 56 app tests, 18 worker tests, lint/build and production audit passed. Added tests
  for structured OpenAI request bounds, incomplete results, missing keys and no retries
  on auth/billing errors. Docs updated for actual provider/hosting status.
- Nate asked about BYOK/charging: explained one OpenAI key only, optional advanced
  setting, session-only handling as initial design. Recommended retaining three hosted
  credits for reviewers. BYOK and paid allowances are proposals, NOT implemented.
- Vercel deployment dpl_Jk4vZfVstaK4uv9t5bbRT4aJDGrS is READY at the existing
  public domain. Authenticated live card rendered both stored transcript and summary;
  temporary fixture/user removed. Anonymous save/pipeline still return 401.
- Processing kill switch deliberately set enabled=false while API balance is $0, to
  prevent billing failures consuming reviewers' trials. Counters remain 0 used, 30/day,
  100 lifetime. Re-enable only after funding and a controlled summary check.
- Modal credentials explicitly ignored/blocked by Git hooks. No actual secret values
  printed or added to Git. Deployed source is being committed/pushed this session.

## Next up

1. User must fund OpenAI API account (Personal org currently $0). Verify OpenAI summary availability, then re-enable processing_limits.enabled and
   verify a real Google-signed-in URL → hosted worker → OpenAI summary/transcript → reload/action on
   Vercel. Do not claim complete hosted processing until that test passes. Watch caps:
   3 lifetime attempts/Google identity, shared 30/day and 100 total remain unchanged.
2. If Nate chooses BYOK implementation, keep it optional and use one restricted OpenAI
   key; settle session-only handling and separate retrieval/paid entitlements first.
   BYOK cannot silently remove worker budgets or imply unlimited free transcription.
3. Fix snooze return and failed action-response handling; privacy/support/deletion and
   paid billing remain deferred. Supabase Free can pause; recheck before sharing.
4. Secret scans/hooks remain required before push. Current .env.local and Supabase auth
   config were untouched. Old Anthropic key may still be in Vercel but is no longer used.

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

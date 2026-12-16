# De-Hoard -- Sprint to Sept 7

**Scope locked 2026-09-01:** web-only MVP (Next.js + Supabase), paste-a-link box standing in
for the real TikTok/IG share-sheet. Native app (Expo) is a later phase -- see build-plan.md
Phase 2/5. Claude API for the AI pipeline. Supabase project created fresh as part of Day 1.

**Why web-only for this sprint:** a native share-sheet needs an installed app shell (Expo),
which is a materially bigger build than a website. The Build Tracker already locked this
same call back on 2026-09-01 -- ship the core loop as a website first, prove someone will
actually use it, then decide if the native app is worth building. Missing the 7th chasing
the native version first would risk shipping nothing at all.

**Definition of done for the 7th:** a stranger can land on the page, sign in, answer the
onboarding questionnaire, paste a TikTok/IG link, watch it turn into one prioritized card
with a next action, and mark it done/snoozed/archived. That loop, deployed at a real URL.

---

## Day 1 (Mon Sep 1) -- Foundation
- [x] Create Supabase project, deploy `docs/schema.sql` (intent_tags + saves + starter_cards,
      seed rows included)
- [x] Scaffold Next.js app (TypeScript, Tailwind, App Router) in this repo under `app/`
- [x] Add Supabase client helpers (browser + server + service role admin) and
      `.env.example`
- [x] Fill `.env.local` with live Supabase/Claude values
- [x] Deploy empty skeleton to Vercel so Day 2+ work is always shippable, not just local

## Day 2 (Tue Sep 2) -- Auth + onboarding
- [x] Supabase Auth route wiring: Apple OAuth, Google OAuth, and email magic link
- [x] Mock onboarding flow: 3-screen story -> questionnaire -> sign-in wall
- [ ] Load questionnaire chips from `intent_tags`
- [x] On first sign-in: write `top_intent_tags` to user metadata, copy matching
      `starter_cards` into that user's `saves` with `is_starter = true`
- [ ] Configure Apple/Google providers and redirect URLs in the Supabase dashboard
- [ ] Update Supabase email template to use `/auth/confirm?token_hash={{ .TokenHash }}&type=email`

## Day 3 (Wed Sep 3) -- AI pipeline
- [x] Original caption/oEmbed scaffold (superseded by actual video ingestion below;
      the documented pasted-caption UI was never wired)
- [x] Claude API call scaffold: caption in, structured JSON out
      (`summary`, `intent_tag_id`, `next_action`, `next_action_type`)
- [x] Write result back to the `saves` row, flip `status` processing -> ready/error
- [x] Wire paste-link UI to insert a Supabase `saves` row and call the pipeline route

### Core feature priority (updated 2026-12-01)
- [x] Retrieve actual public Instagram/TikTok audio and transcribe locally with Whisper
- [x] Verify Nate's Instagram Reel and a public TikTok with real retrieval/transcription
- [x] Verify real URL → worker → transcript → Claude summary/action (~20s for Nate's Reel)
- [x] Wire save processing, transcript caching before summary, failure/retry, and status refresh
- [x] Add bounded/authenticated worker, tests and startup docs (`worker/README.md`)
- [x] Add local interactive preview without sign-in/database, using real transcription + Codex summaries
- [x] Verify transcript, summary/action, done/return-to-queue and browser persistence in preview
- [ ] Nate reviews the core preview UX with more real URLs
- [x] Restore Supabase project connectivity (Dec 1: health 200, test sign-in passed)
- [x] Confirm original MVP tables/data after restore (initial PGRST205 was transient)
- [x] Verify authenticated save → transcript persisted → Codex summary card → done against Supabase
- [x] Verify cross-user read/write isolation, duplicate-request protection and test cleanup
- [x] Install server-enforced 3-credit Google trial, durable usage ledger, atomic reservations
- [x] Install shared daily/total caps, retrieval throttles, kill switch and close anonymous processing
- [x] Verify live quota/privilege checks without spending model calls
- [x] Add multi-interest bar chart across real processed videos and AI action bullets below summaries
- [x] Add public 10-video fictional demo with interest/overlap filters and action bullets in onboarding step 3
- [ ] Nate signs in with Google and tries the metered queue
- [x] Deploy application safeguards before public use (Dec 1: Vercel READY, public auth guards verified)
- [ ] Host/configure worker for Vercel and repeat live production test

## Day 4 (Thu Sep 4) -- Core loop UI
- [x] Mock digest screen: paste-a-link input + queue list
- [x] Mock card detail: do it / snooze / archive
- [x] Protect digest/detail routes behind verified Supabase auth
- [x] Replace digest/detail mock store with Supabase queries/mutations
- [ ] Finish `snoozed_until` behavior: deadline persists, but expired snoozes are not returned to pending
- [x] Add sign-out control
- [ ] Starter cards visually distinguishable and auto-archive once 3+ real saves exist

## Day 5 (Fri Sep 5) -- Landing page + content
- [x] Port the landing page from the Claude Artifact into real code (same copy/design tokens)
- [x] Write the 15-20 starter_cards (3-4 per tag) -- hand-written, not AI-generated
- [ ] Mobile-responsive pass across all screens

## Day 6 (Sat Sep 6) -- Test + fix
- [ ] Full run-through as a brand-new user, log every rough edge
- [ ] Fix bugs found; no new features today
- [ ] Point a real domain at the Vercel deploy

## Day 7 (Sun Sep 7) -- Launch
- [ ] Post in the channels from build-plan.md Phase 1/4 (r/ADHD, ADHD creators, your audience)
- [ ] This doubles as validation (Phase 1) and early interest capture toward the $5k LTD
      goal (Phase 4) -- same post serves both

---

## Current launch blockers (readiness review 2026-12-01)
- [x] Patch production dependencies (Dec 16: Next 16.5.2 and compatible transitive fixes;
      full npm audit clean, 52 app tests/18 worker tests/lint/build passed)
- [x] Host authenticated transcription worker and set Vercel VIDEO_WORKER_URL/TOKEN
      (Dec 16: Modal deployed; real Reel transcription 28.5s, auth rejection verified)
- [ ] Fund OpenAI API and verify production summary (Dec 16: switched from Claude to
      OpenAI; project/key configured with $5 key limit, current API balance $0)
- [ ] Real new Google user on live domain: save -> transcript/summary/actions -> reload ->
      done; verify failed URL, retry, third credit/fourth denial and cross-user isolation
- [ ] Fix snoozed-card return and report failed Done/Snooze/Archive requests to the user
- [ ] Test small concurrent burst; current worker accepts one job at a time
- [ ] Before paid launch: implement checkout, verified billing events/paid monthly quota,
      cancellation, and replace coming-soon trial end with a real next step
- [ ] Add privacy/data-handling explanation, deletion request path and support contact
- [ ] Add minimal signup/processing-success/failure/first-action/upgrade measurement
- [ ] Set intentional global budgets (live Dec 1: 30/day, 100 total, 0 used) before wider traffic
- [x] Commit/push audited source and deploy portfolio release (Dec 16: public GitHub repo,
      Supabase setup docs, Vercel READY and live signed-in persistence/isolation checked)

---

## Stretch backlog (after core production flow)
- [x] Desktop Chrome proof: collect ten unique post URLs from Nate's rendered Saved grid
      (Dec 1: 7 reels/videos + 3 carousels; displayed order only, save chronology unverified)
- [ ] Research user-authorized import of latest X Instagram saved-post URLs (initial 8–10)
      from a user's saved-library page; desktop browser users first (Chrome initial target),
      user-triggered browser interaction/extension; native mobile integration out of scope
- [ ] If feasible: preview/deduplicate/select imported videos, show credit cost, process via
      existing quota-controlled pipeline, then display recent shared interests and actions
      (see `docs/build-plan.md` stretch goal; no scraping implemented)

---

## Explicitly out of scope for this sprint (don't build these before the 7th)
- Native share-sheet / Expo app (Phase 2, after this validates)
- Batch data-export import (Phase 5, v2)
- Lifetime-deal payment flow / Stripe (build once you have real signups asking for it)
- The 30-day "plans" feature (`plans`/`plan_steps`/`plan_sources` tables already exist in
  the schema as v2, not touched this sprint)

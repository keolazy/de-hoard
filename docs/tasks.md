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
- [x] Serverless route scaffold: given a save ID, fetch caption via platform oEmbed (fallback:
      let user paste caption text directly if oEmbed fails)
- [x] Claude API call scaffold: caption in, structured JSON out
      (`summary`, `intent_tag_id`, `next_action`, `next_action_type`)
- [x] Write result back to the `saves` row, flip `status` processing -> ready/error
- [x] Wire paste-link UI to insert a Supabase `saves` row and call the pipeline route

## Day 4 (Thu Sep 4) -- Core loop UI
- [x] Mock digest screen: paste-a-link input + queue list
- [x] Mock card detail: do it / snooze / archive
- [x] Protect digest/detail routes behind verified Supabase auth
- [x] Replace digest/detail mock store with Supabase queries/mutations
- [x] Add real `snoozed_until` behavior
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

## Explicitly out of scope for this sprint (don't build these before the 7th)
- Native share-sheet / Expo app (Phase 2, after this validates)
- Batch data-export import (Phase 5, v2)
- Lifetime-deal payment flow / Stripe (build once you have real signups asking for it)
- The 30-day "plans" feature (`plans`/`plan_steps`/`plan_sources` tables already exist in
  the schema as v2, not touched this sprint)

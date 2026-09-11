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

## Current state (as of 2026-09-10)

Sprint target was Sept 7 launch; running ~2 days behind. Core loop works end-to-end:
Next.js + Supabase scaffold, auth routes, onboarding, digest/detail screens, starter-card
seeding, paste-link save, and the Claude-powered pipeline route are all built and
Supabase-backed (not mocks). Landing page is fully coded (`app/src/app/landing-client.tsx`)
with real copy and the new emotional positioning:
"Save videos now. Get the summary and one clear next step." Supabase has 5 `intent_tags`
and the reviewed starter-card replacement has been run:
20 `starter_cards`, 4 per tag. Google sign-in works locally.
Production is live on Vercel:
https://app-nine-sooty-73.vercel.app

## Last session (2026-09-10, Codex)

- Fixed Vercel deployment path: set project root to `app`, disabled SSO deployment
  protection, fixed repo-local git identity to `keolazy <keolazy1@gmail.com>`, and
  pushed deploy-trigger commit `0192b9d`.
- Confirmed public production alias `https://app-nine-sooty-73.vercel.app` is Ready and
  points at the latest deployed code; smoke-tested `/`, `/onboarding`, signed-out
  `/digest` redirect, and unauthenticated `POST /api/saves`.
- Fixed AI pipeline parsing for fenced Claude JSON responses in commit `1267e47`; tests,
  lint, and build pass locally.
- Updated landing/onboarding copy toward the new positioning: "Too long; didn't watch?",
  "one clear next step", and "one calm home base" for ideas to act on.
- Added Ambient Quotes v1 as low-opacity seasoning on landing, onboarding, and digest:
  curated real-person quotes live in `app/src/lib/quotes.ts` and render through
  `app/src/app/ambient-quote.tsx`.
- Reworked the landing hero toward the approved River Path direction: sparse liquid-glass
  bubbles, "Save the spark. Get the summary. Take action.", and the agreed copy hierarchy
  around summary, one clear next step, useful bits, calm queue, and self-knowledge.
- Palette direction locked: Precision Light / high-tech minimalism as the base, with coral
  orange reserved for rare action emphasis. Avoid the previous soft Easter-gradient feel.
- MVP now forces the light Precision Light palette by removing the automatic
  `prefers-color-scheme: dark` override; revisit a real dark theme later.
- River Path hero visual now has a 2-second staged glow loop across chaos → summary →
  step → clarity, with `prefers-reduced-motion` disabling the animation.
- Adjusted the River Path label placement after visual review: chaos sits higher on the
  red lane, summary sits on the green lane, and clarity now sits higher on the yellow lane.
- Final micro-adjustment: chaos was moved another two nudges upward to sit more centered
  in the red lane.
- Clarity label was nudged diagonally down-left after visual review to better touch the
  yellow lane.
- Reduced the landing hero H1 by roughly 30% across desktop and mobile because the
  "Save Videos..." block was visually overpowering the rest of the first viewport.
- Hero H1 copy now reads: "inspiration. / summarized. / made real."
- The right-side ShaderGradient field is now clipped/masked into an ellipse so its
  canvas bounds do not show as a misplaced translucent rectangle.
- Added a raw landing-copy parking lot line to `docs/quotes.md` around doomscroll
  bookmarks, shiny object syndrome, and execution.
- Removed two hero bullets from the landing page: the "Too long; didn't watch?" line
  and the "No folders, no guilt, no giant backlog" line.
- Updated landing copy: hero eyebrow is now "From Doomscroll to Action"; quiet-interface
  section headline is now "Quiet interface. Less Noise. Singular Direction."
- Updated the remaining hero bullet to focus on "infinite shiny-object-syndrome" and
  every reel/TikTok save landing in one calm home base.
- Nate wants to avoid a long-scrolling landing page if possible: ideal is one first-screen
  experience, with at most two large sections total. Phone-flow visual preview was rejected;
  hold off. River Path can become more literal as "save -> summary -> action".
- Added two parked landing-copy lines to `docs/quotes.md`: shiny object syndrome as a
  capture problem, and Jack of All Trades as a superpower when pointed correctly.
- Nate approved this as a strong landing-page line and it is parked in `docs/quotes.md`:
  "De-Hoard keeps the useful part of the video without sending you back into the app designed to distract you."
- Removed the listicle-like landing sections ("How it works" cards and
  "neurodivergent-first" principle rows), plus nav/CTA links that pointed to them.
- Landing page is now essentially one first-screen experience: removed the remaining
  lower CTA section, updated the remaining hero bullet to "Stop losing good ideas to
  the scroll...", and changed River Path labels to "save -> summary -> action".
- Added `.vercel/**` to ESLint ignores because Vercel generated output was being linted
  after local deploy experiments.
- Left unrelated untracked `de-hoard.tar.gz` and `docs/design-agent-reference.md` untouched.

## Next up (in rough order)

1. Use GitHub as the remote-work source of truth: mobile/cloud work should start from the
   pushed `keolazy/de-hoard` repo, then pull changes back locally.
2. Set Supabase auth Site URL/redirect allow list for localhost and the eventual production
   domain.
3. Email magic link template is blocked by Supabase requiring custom SMTP to edit templates;
   skip for MVP while Google auth works, or set up SMTP later and use
   `/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
4. Polish Google sign-in display: set Google Auth Platform Branding/Audience, then later
   configure a custom Supabase auth domain so consent no longer shows the raw Supabase
   project URL.
5. Enable Apple OAuth provider after Apple Developer credentials are available.
6. Load onboarding questionnaire chips from the `intent_tags` table instead of
   whatever's hardcoded now.
7. Run full production new-user QA: signup/login → onboarding → seeded digest → save URL
   → AI processing → do/snooze/archive.
8. Make starter cards visually distinct in the UI + auto-archive once a user has 3+
   real saves.
9. Mobile-responsive pass across all screens.
10. Point a real domain at the Vercel deploy and update Google/Supabase auth branding.
11. Launch post to r/ADHD and ADHD-creator channels — doubles as validation and early
   interest capture toward the $5k lifetime-deal goal.

Context from prior auth session: Google sign-in works locally. Google consent currently
shows the raw Supabase project domain (`pudwzhgshkfxwntvnkth.supabase.co`); polish via
Google Auth Platform Branding/Audience and, later, a custom Supabase auth domain.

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

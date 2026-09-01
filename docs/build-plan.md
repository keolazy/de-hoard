# De-Hoard (formerly "Someday Pile") — Build Plan

**Locked decisions:** neurodivergent-first positioning. MVP capture is share-sheet only (share a TikTok/IG post straight into the app). Batch data-export import is a v2 toggle for the minority who hoard URLs instead of sharing in the moment.

**Name: locked as De-Hoard** (2026-09-01). Swapped into the landing page, the app-screens mockups, and the Build Tracker. "Someday Pile" is retired as the brand name but survives as in-app copy — "your someday pile" reads naturally as the noun for the stuff you've hoarded, independent of what the product itself is called.

**Note:** the phase breakdown below is the original plan and is partly superseded — the validation gate in Phase 1 was dropped, and the current live status lives in the [Build Tracker](https://claude.ai/code/artifact/e294a0b8-9505-4a57-bd05-9acd171bb585). Kept here for the original reasoning.

## Phase 1 — Validate (1-2 weeks, ~$0)
- One landing page, one message: "Turn your saved TikToks into a plan you'll actually do."
- Post it in 2-3 ADHD-specific spaces (r/ADHD, ADHD creators on TikTok/IG, your own audience).
- Target: real waitlist signups or DMs confirming the pain, before writing app code.

## Phase 2 — The one big stack decision
- A share-sheet extension cannot be added to a plain Next.js website — it needs a real native app shell installed on the phone.
- Recommendation: build this one in **Expo (React Native)** instead of pure Next.js. Keeps Supabase as the backend, gets you iOS + Android share targets, and Expo Web still lets you reuse React/Tailwind instincts elsewhere.
- Decide this before writing any code — it changes the whole build.

## Phase 3 — MVP build
- Core loop: user shares a post → app pulls the caption/transcript → AI summarizes, tags, and assigns one next action → shows up as a single prioritized card.
- Screens: Onboarding story (3 screens) → preference questionnaire → Sign in → Digest/Inbox, Card detail (do it / snooze / archive).
- No folders, no manual tagging, no dashboard. One queue. That single-queue simplicity *is* the neurodivergent-friendly design, not a bolt-on feature.

## Phase 4 — Lifetime deal launch (the $5k)
- Cap the lifetime tier at a fixed cohort (e.g. first 150 buyers) so AI/API costs stay bounded.
- Price around $39-49 one-time → roughly 100-130 buyers reaches $5k.
- Launch channels: your own audience, r/ADHD, ADHD TikTok/IG creators (affiliate or rev-share), a small AppSumo-style listing later once it's proven.

## Phase 5 — v2, later
- Batch import from TikTok/Instagram's official "Download Your Data" export, for the hoarders who never share in the moment.
- Decide on an ongoing subscription tier only after the LTD cohort proves people actually use it.

## Why this order
Validating before Phase 2's stack decision avoids the expensive mistake: building a native app shell for a message nobody wants. The stack decision comes before the MVP build because it constrains every screen and dependency after it.

## Design principles

These aren't taste — each one has a reason behind it, and every screen decision should trace back to one of these.

- **Visible over memorized.** ADHD's most consistent deficits are working memory and prospective memory (remembering to act on a future intention) — "out of sight, out of mind" hits harder than most brains. If the goal only exists as a memory or a buried app screen, it competes with 100 other things and loses. Keeping it visually present — a path, a widget, a "you are here" — means it doesn't need to be remembered, only seen. This is the reasoning behind the Progress path screen and the planned home-screen widget.
- **No shame language.** No streaks to break, no red numbers, no punishing missed-day tracking. Coming back after two weeks should feel the same as coming back after two days.
- **Novelty rotation.** ADHD brains run on interest and novelty more than importance or deadlines. Steps toward the same goal rotate through different action types (consume / create / share / decide / reflect) so progress doesn't feel like "more of the same," even though every step serves the same underlying goal.
- **Minutes, not days.** Every actionable step is sized to finish in 10-20 minutes — small enough to see as doable, not just read as doable.
- **One queue, not a filing system.** No folders, no manual tagging. Executive function doesn't need a category system, it needs one obvious next thing.

## Onboarding philosophy

Storytelling over ad-read, on purpose: a bullet list of features asks the visitor to imagine why it matters; a short story shows them their own problem first. Order is problem → mechanism → payoff → light-touch questionnaire → sign-in. The questionnaire (3 quick multi-select taps) doubles as personalization for day-one's digest and as a soft commitment step before the account-creation ask, which tends to lift signup completion versus hitting a sign-in wall cold.

## Onboarding questionnaire → day-one digest wiring (locked, 2026-09-01)

**The problem this solves:** a brand-new user has shared nothing yet, so their digest is empty on day one — the exact moment they need to feel the "one clear next step" payoff the landing page promised. The questionnaire's answers seed that first digest with real-feeling starter content instead of a blank screen.

**How:** one questionnaire screen, multi-select, pick all that apply — "What's piling up in your saves right now?"

| Chip shown to user | `intent_tag_id` |
|---|---|
| 💼 Side hustle & business ideas | `side-business` |
| 🏋️ Health & fitness | `health-fitness` |
| 🎨 Creative projects | `creative-project` |
| 📚 Learning something new | `learning-skill` |
| 🏠 Home & life admin | `home-life` |

**Why this shape:** five options, multi-select, one screen — stays inside the "3 quick taps" budget from the onboarding philosophy above, and each option maps 1:1 to a real row in the existing `intent_tags` table rather than inventing a parallel taxonomy.

**What happens with the selection:**
1. Store the picked tag IDs on the user (Supabase Auth `raw_user_meta_data.top_intent_tags`, a plain text array — no new table needed for this part).
2. On first digest load, for each selected tag pull one hand-written card from a new `starter_cards` table (~3-4 pre-written cards per tag, 15-20 total, written once by us, not AI-generated) and insert a copy into that user's `saves` rows with `is_starter = true`.
3. Day one shows "here's what today's one thing could look like" — real cards, tagged to what they said they hoard, sitting in the same queue real shared posts will land in.
4. Starter cards auto-archive once the user has 3+ real (non-starter) saves, so the seed content ages out instead of lingering.

**Schema changes this requires** (in `docs/schema.sql`): seed rows for `intent_tags` (currently schema-only, no data), a new `starter_cards` table, and an `is_starter` column on `saves`.

**Deferred, not wired yet:** a second questionnaire tap on "how much time do you usually have" was considered as a way to bias the AI pipeline's `next_action` sizing per-user, but shipping that needs the AI pipeline built first (Phase 3, step 2) — revisit once that step is live rather than guessing at the prompt now.

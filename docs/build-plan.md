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

### Current priority: real video ingestion (2026-11-28)

Nate explicitly prioritized URL → video audio → transcript → summary/action before
any further UX work. Caption-only processing does not satisfy the core feature.

Implementation: a small Python worker uses yt-dlp for public Instagram/TikTok media
and faster-whisper locally; Next.js calls it over HTTP, saves the transcript in
`saves.raw_text`, then uses the existing Claude summarizer. No schema migration.
Dec 1 update: `/preview` bypasses Supabase in development, stores browser-local saves,
and uses the logged-in Codex CLI for summaries at Nate's request. The normal authenticated
pipeline uses Codex in local development and retains Claude in production. Supabase
was restored and the signed-in persistence/isolation flow verified on Dec 1.

Start locally; the Vercel deployment needs a separately hosted worker and server-only
URL/token configuration. No automatic browser cookies, login bypass, or paid retrieval
service. A blocked post must produce an explicit error, not a caption-only success.

Implementation/verification sequence:
- [x] Prove retrieval and speech transcription against Nate's supplied Reel.
- [x] Add bounded worker with URL validation, private-network protection, temporary-file
      cleanup, time/size/duration limits, and optional authenticated remote operation.
- [x] Replace oEmbed pipeline with validated transcript retrieval; persist transcript
      before summarization so summary retries do not repeat transcription.
- [x] Verify extraction failures, silent media, bad URLs, worker errors, and successful
      transcript → structured summary behavior; run app tests, lint, and build.
- [x] Document startup/configuration and remaining production requirements.
- [x] Complete authenticated database verification (Dec 1: restored project, real signed-in
      Reel → transcript/Codex summary persisted → done, plus cross-user RLS checks).
- [ ] Host worker and select production inference billing before Vercel deployment.

### Free trial and abuse protection (2026-12-01)

Nate chose Google sign-in now, Apple later. Three lifetime summary attempts per Google
provider identity; reserve before retrieval, debit before AI. Retrieval failures release
the reservation; an AI-started attempt counts even if it fails. Signup/user metadata
cannot grant credits. Anonymous preview processing is closed. Private SQL functions
and the hashed-identity ledger survive save deletion/account recreation and fail closed.
Shared default ceilings: 30 AI calls/day, 100 total until raised; plus retrieval limits,
cooldown and emergency switch. Migration: `docs/processing-guardrails.sql`; operational
instructions: `worker/README.md`. DB migration and app guards deployed Dec 1; hosted worker/production inference still pending.

### Interest overlap and suggested actions (2026-12-01)

Same summary call now requests 1–3 supported interests and 2–3 concise suggested actions.
Keep the original primary category/next action for compatibility. Optional insight arrays
are stored inside existing transcript JSON in `saves.raw_text`, with no schema migration.
Digest bar chart counts distinct ready nonstarter video URLs, including completed saves;
multiple interests per video mean counts need not sum to the video total. Old videos use
one primary category/action, and are not automatically reprocessed or charged again.

### Onboarding demo (2026-12-01)

Nate requested a fictional 8–10-video preview before sign-up. Ten hand-written examples
now appear in onboarding story step 3 and at `/demo`. Visitors can filter by interest,
explore three learning+creative overlaps, and expand each summary/three action bullets.
The demo initially shows four cards; Expand reveals the rest and Show less collapses
them. Changing an interest filter resets expansion. The first onboarding screen links
directly to the example. Existing questionnaire and
Google signup follow it. Clearly labeled fictional data, no pipeline/API/credit calls,
no account writes, and no samples copied into real accounts. Actual trial remains 3
lifetime video credits; ten demo cards are illustrative, not an expanded trial.

## Phase 4 — Lifetime deal launch (the $5k)
- Cap the lifetime tier at a fixed cohort (e.g. first 150 buyers) so AI/API costs stay bounded.
- Price around $39-49 one-time → roughly 100-130 buyers reaches $5k.
- Launch channels: your own audience, r/ADHD, ADHD TikTok/IG creators (affiliate or rev-share), a small AppSumo-style listing later once it's proven.

## Phase 5 — v2, later
- Batch import from TikTok/Instagram's official "Download Your Data" export, for the hoarders who never share in the moment.
- Decide on an ongoing subscription tier only after the LTD cohort proves people actually use it.

### Stretch goal: scan recent Instagram bookmarks (requested 2026-12-01)

**Scope locked by Nate (2026-12-01):** target people comfortable using a desktop
browser. Start with Chrome for the bookmark-import proof and potential extension;
other desktop browsers can follow. Native Instagram/mobile integration is outside this
import milestone. This is a product-scope decision, not proof that collection works.

**Outcome:** choose “Scan my recent saves,” select the last X bookmarks (start with
8–10), and see recent shared interests, summaries and small actions without pasting
individual video URLs. Nate's example entry point is
`https://www.instagram.com/nate.keo/saved/all-posts/`; this is a saved-library page,
not an individual video source, and should not be accepted by the existing video route.

**Proposed flow:** authorize reading the user's own saved library -> collect the most
recent X candidate post URLs -> preview the list, exclude already imported/unsupported
items and let the user select videos -> display processing credit cost -> run the
existing bounded per-video pipeline -> show shared-interest counts and suggested actions.
Discovery and transcription are separate stages; reading URLs must not automatically
launch unbounded AI processing. Existing 3 lifetime free credits, shared caps and worker
limits still apply. Processing 8–10 videos requires sufficient entitlement; this feature
must not silently expand the free trial. Imports should be deduplicated and resumable,
with per-item failures visible rather than one failed batch losing all progress.

**Feasibility research, not implemented or verified:** a private saved-library URL alone
is insufficient authorization. Explore a user-triggered browser extension or browser
interaction in the user's own signed-in session to read visible bookmark links; establish
whether recent ordering and reliable collection are available. Also investigate official
integration/export options and use a user-supplied export as a possible fallback. Verify
current platform capabilities, policies and reliability before choosing an approach.
Do not ask for Instagram passwords, copy session cookies to our server or bypass login.
The user's Instagram login would be separate from de-hoard's Google login.

**Theory review (2026-12-01, research only):**
- A normal de-hoard webpage cannot read another site's signed-in tab DOM under the
  [same-origin policy](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy).
- Meta's [documented Instagram Login API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login)
  targets professional accounts and publishing/moderation/insights/messaging. No documented
  saved-bookmarks endpoint was found in this review; do not promise OAuth bookmark sync.
- Best candidate for repeatable desktop import: a user-invoked extension reading visible
  post links from the user's Saved tab. Chrome supports temporary user-triggered access
  with [activeTab + scripting](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab).
  Proposed collector is deterministic (no LLM needed), hard-stops at X, previews URLs,
  and transfers only selected URLs. UI changes/infinite scroll and installation add friction.
- A browser agent in the user's session is useful for an initial proof, but agent navigation
  adds compute/latency and is not a feature the Vercel website can itself supply. A cloud
  browser would require a separate login/session workflow, not automatic access to the
  user's existing browser. No browser/Instagram access was attempted in this review.
- Export import remains a fallback candidate. Meta's [export help page](https://help.instagram.com/181231772500920)
  could not be fetched (429/login restriction). Exact saved-item fields/timestamps and
  availability are unverified; inspect a user-provided Saved-only export before specifying
  a parser or promising latest-X ordering/media availability.
- Critical proof questions: is visible ordering truly most-recent-saved (not posted date)?
  Can the first 10 unique links be collected reliably? Which are supported public videos?
  An extension does not operate inside Instagram's native mobile app; keep manual sharing
  available and treat desktop import as optional, not a signup requirement.

**Desktop collection proof (2026-12-01):** Nate explicitly authorized collecting the
latest ten saved-post URLs from his Chrome Instagram session. Opened his Saved/All Posts
page via browser UI; existing login worked. The first grid load exposed at least ten
post links. Read rendered grid anchors, ordered by visual row/column, canonicalized and
deduplicated, and saved exactly ten URLs locally. No post opening, manual copy/paste,
scrolling, password/cookie access or background API calls were needed. Visible badges:
7 reels/videos and 3 carousels. No transcription/summarization or trial credits spent.
Local private proof: `/tmp/de-hoard-instagram-saved-10.json` (do not commit bookmark list).
This proves extraction from one desktop session, not a shipped extension or robust
importer. Saved timestamps/sort controls were not exposed, so “most recently saved”
chronology is NOT verified; describe this result as first ten in displayed Saved order.
Mixed media filtering is required before the existing video-only pipeline.

**Meaning of the results:** bookmarks indicate interest, not proof that the user has
never acted on it. Describe “recent saved interests”; “unacted on” needs user confirmation
or an explicit undone action in de-hoard. Private/deleted posts and unsupported photos/
carousels should be explained/skipped; collecting a URL does not guarantee media access.

This is a v2/stretch item after production video processing works. No scraping, account
access, browser extension, scheduled scanning or database changes are authorized/built
by recording this note.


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

# De-Hoard

Neurodivergent-first app: share a TikTok/IG post you'll "get to someday" straight from
the share sheet, AI turns it into one clear next step, no folders, no dashboard, one queue.
Part of the "Proven App GTM Challenge" -- niche down a proven app category, ship it ~20%
better, sell a lifetime deal, speed-run to $5k.

## Why this repo exists

This project started in a Claude web chat, with planning docs living in a Claude Project
and mockups living as Claude Artifacts. That's fine for early brainstorming but doesn't
scale: web sessions get slow as a conversation grows, "project memory" is a black box you
can't diff or grep, and it locks you into one tool. This repo is the portable source of
truth instead -- plain files, git history, works the same from Claude Code, Claude web
(paste a file in), or any other LLM/editor.

**Workflow going forward:** do planning/spec work in whatever tool is cheapest or fastest
at the moment, but the *output* of that work lands here as a committed file. Point any new
tool at this repo (or `docs/build-plan.md` + `docs/schema.sql` specifically) to get it back
up to speed instead of re-explaining the project from scratch.

## Layout

```
docs/
  HANDOFF.md             read this first -- shared context between Claude and Codex sessions
  build-plan.md        the actual plan: phases, design principles, onboarding logic
  schema.sql            Supabase schema (MVP + v2 tables), matches what's live
  niches-research.md    market research that led to this niche (context, rarely changes)
  quotes.md              rotating quote-pool copy for the app's footer
  tasks.md                the sprint checklist, day by day
AGENTS.md / CLAUDE.md    thin pointers telling either tool to read docs/HANDOFF.md first
app/
  src/app/               Next.js App Router screens and API routes
  src/lib/               mock data/store plus Supabase client helpers
```

The MVP app now lives in `app/`. It is a Next.js web prototype with polished onboarding
and digest screens, Supabase-backed auth/saves/starter-card seeding, and an initial
Claude-powered pipeline route. The remaining launch blockers are dashboard/deployment
tasks: OAuth provider configuration, email template configuration, Vercel/domain setup,
and a fresh end-to-end user test.

## Mockups (still on claude.ai, on purpose)

The visual mockups and landing page are Claude Artifacts, not files, because they're
interactive canvases meant to be edited by clicking around, not by hand-editing HTML:

- [App Screens mockups](https://claude.ai/code/artifact/1c4cb2e1-9a78-4bfd-bd2f-81a01eb1c53e)
- [Landing page](https://claude.ai/code/artifact/594f9ea3-cfde-4cda-abdd-0dccb1616d40)
- [Build Tracker](https://claude.ai/code/artifact/e294a0b8-9505-4a57-bd05-9acd171bb585)

If/when the real landing page gets built as code (Phase 3), pull the final copy/design
from these into `app/` and this section can go away.

## Status

See `docs/build-plan.md`, `docs/tasks.md`, and the Build Tracker link above. As of
2026-09-09: name locked (De-Hoard), web-only sprint scope locked, Next.js scaffold in
place, polished onboarding/digest/detail screens in place, Supabase SSR auth routes in
place, protected app routes, starter-card seeding live against Supabase, paste-link saves
wired to the pipeline route, and the AI pipeline route scaffolded. Google/Apple OAuth still
need to be enabled in the Supabase dashboard before social sign-in can complete.

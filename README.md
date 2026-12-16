# De-Hoard

Turn saved Instagram Reels and TikToks into concise summaries, shared interests, and small actions you can actually take.

**[Live app](https://app-nine-sooty-73.vercel.app) · [Interactive demo](https://app-nine-sooty-73.vercel.app/demo)**

A portfolio project built with Next.js, TypeScript, Supabase Auth/Postgres, and a Python video-transcription worker. The public demo uses clearly labeled fictional examples and requires no account or AI calls.

## What it demonstrates

- Supabase SSR authentication with Google OAuth, cookie sessions, and protected routes.
- Per-user Postgres persistence with row-level security for saved videos and action status.
- Audio retrieval with yt-dlp and transcription with faster-whisper (`small`, CPU/int8).
- Structured AI summaries, suggested actions, and interest overlap across saved videos.
- Transactional three-credit lifetime trials, concurrent reservations, usage ceilings, and private server-only quota functions.
- Responsive onboarding and an expandable ten-video demo.

## Deployment status

The demo is available without signup. The authenticated app uses Supabase for accounts,
saved cards, and quotas. Supabase persistence and user isolation were verified on
December 16, 2026. The authenticated Modal worker is deployed and transcribed a real
public Instagram Reel in 28.5 seconds. Signed-in card details include the transcript.

**Current live limitation:** OpenAI is configured, but the owner's API account has no
available balance. New processing is paused to preserve trial credits. A complete live URL → transcript → summary test is pending funding.
Local full-pipeline success does not establish hosted summary availability. Paid
subscriptions, BYOK, and automatic Instagram bookmark import are not implemented.
See [handoff](docs/HANDOFF.md) for operational status and [worker setup](worker/README.md)
for the reproducible hosted deployment.

## Run locally

Requirements: Node.js 24+, npm, and a Supabase project. For transcription also install Python 3.12, uv, and FFmpeg.

```sh
cd app
npm ci
cp .env.example .env.local
# Fill .env.local with your own project credentials; never commit this file.
npm run dev
```

Follow **[Supabase setup and security](docs/supabase.md)** to install the schema, configure Google OAuth, and verify isolation. Open http://localhost:3000/demo for the fictional sample flow.

For real video processing, start `npm run video:warm` once, then `npm run video:worker` in a second terminal. Local development uses an installed, authenticated Codex CLI for summarization; production uses the OpenAI Responses API. A Codex subscription login does not provide inference to Vercel. Full requirements and hosting instructions: [worker guide](worker/README.md).

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js UI and API routes]
  Next --> Auth[Supabase Auth]
  Next --> DB[Supabase Postgres and RLS]
  Next --> Quota[Private quota RPCs]
  Next --> Worker[Python: yt-dlp and faster-whisper]
  Worker --> Transcript[Transcript cached in Postgres]
  Transcript --> AI[Structured AI summary]
  AI --> DB
```

Only the Supabase URL and anon key are browser-visible. The service-role key, model key, and worker token stay on the server. API handlers verify the session and ownership before privileged work; the database atomically reserves and charges credits before model calls.

## Verification

```sh
npm --prefix app test
npm --prefix app run lint
npm --prefix app run build
npm --prefix app audit --omit=dev
uv run --python python3.12 --with-requirements worker/requirements.txt python -m unittest discover -s worker -v
```

The app tests include embedded Postgres quota/privilege checks, concurrent reservation limits, transcript validation/cache behavior, AI response validation, and interest aggregation. Live Google OAuth and platform media access require their respective external services; unit tests do not establish their availability.

## Repository layout

| Path | Purpose |
| --- | --- |
| `app/` | Next.js application, API handlers, and tests |
| `worker/` | Bounded video retrieval and Whisper transcription |
| `docs/schema.sql` | Fresh Supabase project schema and starter content |
| `docs/processing-guardrails.sql` | Rerunnable private trial-credit migration |
| `docs/supabase.md` | Setup, data model, security, and deployment checklist |
| `docs/HANDOFF.md` | Current operational status and remaining work |

## Credential protection before publishing

Real environment files, Vercel state, private keys and backup archives stay outside Git.
`app/.env.example` contains empty placeholders. API keys, the Supabase service-role key
and worker token are server-only; do not prefix them with `NEXT_PUBLIC_` or copy them into
source, screenshots, fixtures or logs. Supabase's public URL/anon key are intentionally
browser-visible and depend on database RLS; they are not model-spending credentials.

Install [Gitleaks](https://github.com/gitleaks/gitleaks) locally, then enable the repository
hooks once per clone (already enabled on Nate's current checkout):

```sh
brew install gitleaks
git config core.hooksPath .githooks
```

Pre-commit scans staged changes; pre-push scans all available Git history. Both block
tracked environment/deployment/key/archive files even if they were force-added, and
fail closed if Gitleaks is missing. Scanner output redacts credential values. Manual checks:

```sh
.githooks/check-secrets staged
.githooks/check-secrets history
```

Hooks are local and must be enabled on each clone; do not bypass them. They cannot prove
that arbitrary code contains no secrets. Review the exact staged diff before pushing.
If a real credential is ever published, revoke/rotate it; deleting the latest copy does
not remove it from Git history. Do not upload credential-bearing archives as releases.

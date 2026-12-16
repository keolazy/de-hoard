# Video → transcript → summary

The existing Next.js app calls this worker to retrieve the **actual audio** of a
public Instagram Reel/TikTok video and transcribe it locally. OpenAI receives the
transcript plus caption context to produce the existing summary/next-action card.
The video/audio is temporary and deleted after each attempt. Speech recognition
does not consume LLM tokens. Production summaries use a server-only OpenAI API key, with billing separate from a Codex/ChatGPT subscription.

## Trial safeguards (2026-12-01)

New processing requires Google sign-in and the signed-in `/digest` queue. Apple is
reserved for a later phase. Email-only accounts can sign in to view existing content,
but do not receive free processing. The app no longer creates new accounts through
its email magic-link route; Supabase provider settings were not changed.

Each verified Google provider identity gets **3 lifetime AI summary attempts**.
A credit is reserved atomically before retrieval and charged immediately before the
AI call. Retrieval/transcription failures release the reservation; failures after
an AI attempt starts still consume that attempt. Retrying such a summary uses another
credit. Previously completed saves are idempotent and cost no additional credit.
A hashed Google provider ID is kept in the private ledger, so deleting saves or deleting
and recreating an account with the same Google ID does not replenish the trial.
This identifies a Google account, not a unique person.

`docs/processing-guardrails.sql` is the additive, rerunnable migration installed in
Supabase. Four private RLS tables and server-only RPCs enforce reservations, leases,
usage, throttles, budgets and the emergency switch. Clients have no access to counters
or these RPCs; missing RPCs/errors fail closed. Defaults:

- 3 lifetime credits per Google identity (hard limit).
- 30 AI starts/day across the app, **100 AI starts total** until the owner raises it.
- 100 retrieval jobs/day app-wide; 10 starts/Google identity per rolling 24 hours.
- 20 seconds between starts, 5-minute leases; expired uncharged reservations are reclaimed.
- Existing 3-minute/50MB media bounds, bounded transcript input and 45-second AI timeout and 800 output-token ceiling.

Inspect/change shared settings as the project owner in Supabase SQL Editor:

```sql
select * from public.processing_limits where id=1;
-- Emergency stop: prevents new starts/charges; an already-running call may finish.
update public.processing_limits set enabled=false where id=1;
-- Re-enable only when ready:
update public.processing_limits set enabled=true where id=1;
-- Example: raise the shared ceilings deliberately; existing usage is NOT reset.
update public.processing_limits
set daily_summary_limit=60, lifetime_summary_limit=200 where id=1;
```

These are call-count ceilings, not a meter of remaining Codex subscription tokens.
The authenticated development app uses the installed Codex CLI's ChatGPT login;
transcripts go to OpenAI. Production uses the separately billed OpenAI Responses API
and still needs hosted worker/inference configuration plus deployment of this code.

`/preview` remains available in development for viewing existing browser-local cards.
Its processing API now returns 401; Add/Retry leads to sign-in. There is no anonymous
preview route around the credit ledger. Preview saves are not automatically imported.

Tests: embedded real Postgres/PGlite covers credit exhaustion, parallel reservations,
refunds, expiry, durable identity usage, privilege boundaries and reinstall safety.
A rollback-only live Supabase test also verified three credits/fourth denied, double-
charge denial, shared cap and kill switch. No model calls were spent by that test.

Further signup-abuse options: server-verified Turnstile before first free processing,
trusted-edge IP throttles and invite codes for an early cohort. Google OAuth alone does
not prevent someone making multiple Google accounts. CAPTCHA/provider dashboard changes
and associated secrets require Nate's review and were not enabled in this session.

## Per-credit economics (OpenAI switch, 2026-12-16)

The default production model is `gpt-6.1-terra` with reasoning disabled, strict JSON
output, no tools, response storage disabled and an 800-output-token ceiling. One call
returns the summary, interests and action bullets. A model override must support the
Responses API, JSON schema and `reasoning.effort=none`.

At the documented $1/million input and $5/million output tokens, 800–1,500 input plus
300–450 output tokens costs approximately $0.0023–$0.00375 for a completed summary.
These are assumptions, not measured live usage. Whisper compute, idle/cold-start time,
retrieval, hosting and network costs are additional. Three credits never reset; existing
shared usage caps remain enforced. See [official model pricing](https://developers.openai.com/api/docs/models/gpt-6.1-terra).

Local Codex CLI use consumes the signed-in subscription's allowance. That login is
never uploaded to the host. The hosted app requires an OpenAI API key with available
API balance; no Claude subscription or Anthropic key is required. Paid subscriptions
for de-hoard users are still not implemented.

## Deploy the worker on Modal

A deployment definition is in `worker/modal_app.py`. It builds Python 3.12, FFmpeg,
pinned worker dependencies and cached Whisper `small` weights. It uses two CPU cores,
4 GiB RAM, at most one container, one active transcription, zero minimum containers,
and a 60-second idle window. No app environment files are part of the worker image.
The worker receives only its own bearer token, never database or OpenAI credentials.

Modal currently lists a free Starter plan with $30/month compute credits; availability
and billing depend on your own account. Set a workspace budget in the dashboard before
wider sharing. Scaling/container limits bound concurrency, not an exact dollar budget.
[Modal pricing](https://modal.com/pricing).

From the repository root:

```sh
uv run --python python3.12 --with modal==1.7.0 modal token new --profile de-hoard
# Create a Modal Secret named de-hoard-video-worker containing VIDEO_WORKER_TOKEN.
# Generate a strong random token; enter it only in the host and Vercel secret settings.
uv run --python python3.12 --with modal==1.7.0 modal deploy worker/modal_app.py
```

Set Vercel production `VIDEO_WORKER_URL` to the deployed HTTPS base URL,
`VIDEO_WORKER_TOKEN` to the matching secret, and `OPENAI_API_KEY` to a funded project
API key. `OPENAI_SUMMARY_MODEL` optionally overrides the default. Redeploy from the
repository root (the Vercel project already selects `app/` as its root directory).
Do not paste keys into chat, commit them, or upload a Codex login.

Modal's HTTP deadline is 150 seconds. This deployment caps each job at 120 seconds
(`VIDEO_JOB_TIMEOUT`) so a timed-out job returns a safe error before that deadline;
the default local worker retains its 240-second cap. Cold starts and unusually slow
retrieval/transcription can still fail. Requests are not redirected with the bearer token.
Health checks do not prove platform retrieval; test a real public Instagram/TikTok video
from the deployed host. Platform blocks on data-center IPs must be surfaced as errors.
[Modal request deadlines](https://modal.com/docs/guide/webhook-timeouts).

December 16 deployment: `https://keolazy--de-hoard-video-worker-serve.us-east.modal.run`.
Health returned 200, unauthenticated transcription returned 401, and the authenticated
endpoint transcribed the project's 63.83-second public Instagram Reel in 28.5 seconds
(1,406 transcript characters, 22 segments). Vercel's matching URL/token and restricted
OpenAI key are configured as production secrets. The API key has a $5 monthly limit;
provider enforcement may lag, so the app's own call ceilings remain important.

OpenAI balance was $0 with no payment method configured; the complete hosted app
summary test is still blocked on account funding. No hosted model success is claimed. Processing is temporarily paused with
`processing_limits.enabled=false` to preserve trial credits until API funding is available.
After a controlled summary succeeds, re-enable the switch and test the full signed-in flow. Production save/processing routes fail before charging credits when
those required deployment settings are absent.

## Run locally

Requirements: Python 3.12, [uv](https://docs.astral.sh/uv/), and `ffmpeg` on PATH.
The worker dependencies are pinned in `requirements.txt`. On this Mac, uv, Python
3.12, and ffmpeg are already installed.

From `app/`, download/cache the Whisper model once, then start the worker:

```sh
npm run video:warm
npm run video:worker
```

Run `npm run dev` in a second terminal. The development app automatically calls
`http://127.0.0.1:8765` when `VIDEO_WORKER_URL` is unset/empty. Paste a video link in
the existing queue. No new database columns or auth changes are needed.

Whisper defaults to the multilingual `small` model on CPU using int8. Model weights
are downloaded from Hugging Face on first use, then cached outside the repository.
`WHISPER_MODEL=base npm run video:worker` trades accuracy for speed. Proper names
can still be misheard; transcription does not inspect on-screen text or visuals.

Without uv, create a Python 3.12 virtual environment, install `requirements.txt`,
then run `python worker/worker.py` from the repository root.

## Behavior and bounds

- Public video URLs only; no browser-cookie imports or login bypass. Retrieval may
  fail for private/deleted/login-gated posts or platform/IP restrictions.
- Single video, maximum 3 minutes and 50 MB. One active worker job at a time.
  A busy worker returns an explicit retryable error rather than an unbounded queue.
- Each job has a 240-second hard timeout. The Next.js request allows 245 seconds for
  transcription and 45 seconds for the summary (route maximum 300 seconds).
- The worker canonicalizes platform URLs, restricts extractors, blocks connections
  to non-public IPs including redirect destinations, and uses argument arrays for
  ffmpeg. Temporary files are removed on success, failure, and timeout.
- `GET /health` checks that the server is running; it does not download a model or
  prove that a platform will allow a particular URL.
- `POST /transcribe` accepts `{"url":"https://www.instagram.com/reel/.../"}` and
  returns a versioned transcript with language, timestamped segments and provenance.
- `saves.raw_text` contains JSON with `kind: "video_transcript"`, `schemaVersion: 1`,
  the speech text, segments and source. Existing unmarked caption text is never
  reused as a transcript. The transcript is saved **before** calling Claude, so a
  failed summary can be retried without another download/transcription.
- Processing attempts are claimed atomically. While processing, `processed_at` is
  the attempt start time; otherwise it is the completion time. Attempts older than
  five minutes can be retried after a crashed/timed-out request.
- Failed saves show an error and retry action. Processing screens refresh their
  status every three seconds for up to five minutes, including after a page reload.

## Hosted app

**Local success does not enable the Vercel deployment.** Host this worker on a
machine/container with Python, ffmpeg, model storage and enough CPU/RAM. Bind with
`--host 0.0.0.0` only behind HTTPS and set `VIDEO_WORKER_TOKEN` on the worker. Then
set the same server-only token and `VIDEO_WORKER_URL=https://your-worker-host` in
the app deployment. Never expose either as `NEXT_PUBLIC_*`.

Non-loopback binding requires a token; unauthenticated loopback mode rejects
browser Origin/Fetch-Metadata headers and unexpected Host headers. The app refuses
remote workers without HTTPS and a token, and never follows worker redirects.
For public launch, add per-user quotas/rate limits and capacity controls, and test
actual retrieval from the chosen host: platforms may block a data-center IP that
works locally. This is an initial synchronous pipeline, not a durable job queue.

## Verify

From the repository root:

```sh
uv run --python python3.12 --with-requirements worker/requirements.txt python -m unittest discover -s worker -v
npm --prefix app test
npm --prefix app run lint
npm --prefix app run build
```

Live proof on 2026-11-28: Nate's Reel
`https://www.instagram.com/reel/Df5uoSBK01n/` retrieved audio and produced a
63.83-second English transcript. The actual app pipeline function → HTTP worker →
Claude summary/action completed in about 20 seconds with a memory persistence callback.
A public TikTok sample from yt-dlp's own tests (`@hankgreen1`, video
`7047596209028074758`) also yielded a 21.13-second English transcript.
Authenticated Supabase persistence could not be verified: the configured project
hostname returned DNS `ENOTFOUND` before a test account could be created. No auth
configuration or database schema was changed. This proves these samples, not
universal access to every platform post. Source references: [yt-dlp](https://github.com/yt-dlp/yt-dlp),
[faster-whisper](https://github.com/SYSTRAN/faster-whisper).

Authenticated verification on 2026-12-01: Supabase restored with existing URL/keys;
real Reel → local transcription → Codex summary → database persistence → mark done
passed in 27 seconds. Cross-user read/write isolation, duplicate-request protection,
completed-save idempotence and digest/detail rendering passed. Isolated test users
and their saves were removed. Original project data was preserved.

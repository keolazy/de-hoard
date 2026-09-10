# Before you do anything: read `docs/HANDOFF.md`

This repo is worked on from two different tools on separate budgets (Claude and Codex
CLI). `docs/HANDOFF.md` is the shared context file — what's done, what's next, and open
decisions. Read it first, and read `docs/tasks.md` (sprint checklist) and
`docs/build-plan.md` (plan/principles) alongside it.

Before you end this session — task done, or you're running low on usage — update
`docs/HANDOFF.md`'s "Last session" and "Next up" sections with a few bullets so the
next tool picking this up (could be Claude, could be you again) doesn't lose context
or repeat work. Overwrite stale bullets, don't just append forever.

Don't touch `.env.local`, Supabase auth config, or run destructive SQL without the
user reviewing it first.

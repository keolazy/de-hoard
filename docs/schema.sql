-- De-Hoard (formerly "Someday Pile") -- Supabase schema
-- MVP tables: intent_tags, saves, starter_cards
-- v2 tables (build later, once the 30-day plan feature is scoped): plans, plan_steps, plan_sources

-- ============================================================
-- MVP
-- ============================================================

-- Curated list of intent tags. A real table (not hardcoded in the
-- app) so the list can be edited without shipping a new app version.
create table intent_tags (
  id text primary key,              -- e.g. 'side-business'
  label text not null,              -- e.g. 'Side business'
  color text default '#1F564F',     -- hex for the chip
  sort_order int default 0
);

-- Seed rows -- these are also the 5 options on the onboarding
-- questionnaire ("What's piling up in your saves right now?").
-- See docs/build-plan.md, "Onboarding questionnaire -> day-one
-- digest wiring" for how the mapping is used.
insert into intent_tags (id, label, color, sort_order) values
  ('side-business',  'Side hustle & business ideas', '#1F564F', 1),
  ('health-fitness',  'Health & fitness',             '#3F7A75', 2),
  ('creative-project','Creative projects',            '#FF6B4A', 3),
  ('learning-skill',  'Learning something new',       '#A3651F', 4),
  ('home-life',        'Home & life admin',            '#7A6BA8', 5);

alter table intent_tags enable row level security;

create policy "intent tags are readable" on intent_tags
  for select using (true);

-- One row per shared post. The AI pipeline (tag -> summary -> action)
-- fills in the middle columns after capture.
create table saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,

  source_platform text not null check (source_platform in ('tiktok','instagram')),
  source_url text,                  -- null for starter cards (is_starter = true)
  raw_text text,                    -- caption + transcript captured at share time

  status text not null default 'processing'
    check (status in ('processing','ready','error')),

  intent_tag_id text references intent_tags(id),
  summary text,
  next_action text,
  next_action_type text
    check (next_action_type in ('consume','create','share','decide','reflect')),

  action_status text not null default 'pending'
    check (action_status in ('pending','done','snoozed','archived')),
  snoozed_until timestamptz,

  -- true for the onboarding-questionnaire seed cards copied in from
  -- starter_cards on day one, so the digest is never empty before the
  -- user has shared anything real. Auto-archived once the user has 3+
  -- real (is_starter = false) saves.
  is_starter boolean not null default false,

  created_at timestamptz not null default now(),
  processed_at timestamptz
);

-- source_url is required for anything that isn't a starter card
alter table saves add constraint saves_source_url_required
  check (is_starter or source_url is not null);

-- Powers the Digest query: "my pending saves, newest first"
create index saves_user_status_idx on saves(user_id, action_status, created_at desc);
-- Powers the Progress tab: "all my saves under this tag"
create index saves_user_tag_idx on saves(user_id, intent_tag_id);

-- Row-level security: every user only ever sees their own saves
alter table saves enable row level security;

create policy "own saves only" on saves
  for all using (auth.uid() = user_id);

create policy "can insert own saves" on saves
  for insert with check (auth.uid() = user_id);

-- Hand-written seed content for the day-one digest -- 3-4 cards per
-- intent tag, written once by us, not AI-generated. Copied into a new
-- user's `saves` (with is_starter = true) for each tag they picked on
-- the onboarding questionnaire.
create table starter_cards (
  id uuid primary key default gen_random_uuid(),
  intent_tag_id text not null references intent_tags(id),
  next_action text not null,
  next_action_type text not null
    check (next_action_type in ('consume','create','share','decide','reflect')),
  sort_order int default 0
);

alter table starter_cards enable row level security;

create policy "starter cards are readable" on starter_cards
  for select using (true);

insert into starter_cards (intent_tag_id, next_action, next_action_type, sort_order) values
  ('side-business', 'Write down the smallest version of one business idea you keep saving posts about.', 'reflect', 1),
  ('side-business', 'Pick one saved business idea and list the first person who might want it.', 'decide', 2),
  ('side-business', 'Open a note and draft the simplest offer in one sentence.', 'create', 3),
  ('health-fitness', 'Choose one saved routine and do only the first three minutes.', 'create', 1),
  ('health-fitness', 'Write the next workout you would actually do if it had to take ten minutes.', 'decide', 2),
  ('health-fitness', 'Save one movement cue from memory without reopening the video.', 'reflect', 3),
  ('creative-project', 'Open a blank note and describe the creative thing you keep circling back to.', 'reflect', 1),
  ('creative-project', 'Make one tiny draft: a title, a sketch, a hook, or a first sentence.', 'create', 2),
  ('creative-project', 'Send one unfinished idea to someone safe and ask what they notice.', 'share', 3),
  ('learning-skill', 'Pick one saved lesson and write the one term you need to understand first.', 'decide', 1),
  ('learning-skill', 'Rewatch one minute and pause when you hit the first unfamiliar concept.', 'consume', 2),
  ('learning-skill', 'Make a three-line cheat sheet from memory before you look anything up.', 'create', 3),
  ('home-life', 'Choose one saved home tip and apply it to a single surface or drawer.', 'create', 1),
  ('home-life', 'Write the one life-admin task this save was quietly reminding you about.', 'reflect', 2),
  ('home-life', 'Set a ten-minute timer and do the first visible step, then stop.', 'decide', 3);

-- ============================================================
-- v2 -- build once the 30-day plan feature is actually scoped
-- ============================================================

create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  intent_tag_id text references intent_tags(id),
  created_at timestamptz not null default now()
);

create table plan_steps (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  order_index int not null,
  step_type text check (step_type in ('consume','create','share','decide','reflect')),
  title text not null,
  detail text,
  done boolean not null default false
);

-- Which saves fed into a given plan -- lets the UI show
-- "built from these 6 things you saved"
create table plan_sources (
  plan_id uuid not null references plans(id) on delete cascade,
  save_id uuid not null references saves(id) on delete cascade,
  primary key (plan_id, save_id)
);

alter table plans enable row level security;
create policy "own plans only" on plans for all using (auth.uid() = user_id);

alter table plan_steps enable row level security;
create policy "own plan steps only" on plan_steps
  for all using (plan_id in (select id from plans where user_id = auth.uid()));

-- Reserved v2 join table: deny browser access until this feature has owner policies.
alter table plan_sources enable row level security;

-- Additive migration: no existing saves, identities, auth settings, or keys are changed.
-- Install once through Supabase SQL Editor. Safe to rerun; counters are never reset.
-- Only service_role can use these RPCs. Never grant them to anon/authenticated.
begin;

create table if not exists public.processing_limits (
  id integer primary key check (id = 1),
  enabled boolean not null default true,
  daily_summary_limit integer not null default 30 check (daily_summary_limit >= 0),
  lifetime_summary_limit integer not null default 100 check (lifetime_summary_limit >= 0),
  summary_calls_total integer not null default 0 check (summary_calls_total >= 0),
  daily_job_limit integer not null default 100 check (daily_job_limit >= 0),
  identity_daily_job_limit integer not null default 10 check (identity_daily_job_limit >= 0),
  cooldown_seconds integer not null default 20 check (cooldown_seconds >= 0)
);
insert into public.processing_limits(id) values (1) on conflict do nothing;

create table if not exists public.free_processing_credits (
  identity_hash text primary key,
  used integer not null default 0 check (used between 0 and 3),
  reserved integer not null default 0 check (reserved >= 0 and used + reserved <= 3),
  created_at timestamptz not null default now()
);
-- No cascading auth/save foreign keys: deleting an account/save cannot reset usage.
-- Only a SHA256 of Google's provider ID is retained, never email or transcript here.
create table if not exists public.processing_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  save_id uuid not null,
  identity_hash text not null references public.free_processing_credits(identity_hash),
  state text not null check (state in ('reserved','started','completed','failed','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '5 minutes')
);
create index if not exists processing_attempts_identity_time on public.processing_attempts(identity_hash, created_at);
create index if not exists processing_attempts_expiration on public.processing_attempts(expires_at) where state='reserved';
create table if not exists public.processing_daily_usage (
  day date primary key,
  jobs integer not null default 0,
  summaries integer not null default 0
);

alter table public.processing_limits enable row level security;
alter table public.free_processing_credits enable row level security;
alter table public.processing_attempts enable row level security;
alter table public.processing_daily_usage enable row level security;
revoke all on public.processing_limits, public.free_processing_credits,
  public.processing_attempts, public.processing_daily_usage from public, anon, authenticated;
grant select, insert, update on public.processing_limits, public.free_processing_credits,
  public.processing_attempts, public.processing_daily_usage to service_role;

create or replace function public.free_processing_identity(p_user_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to('google:' || i.provider_id, 'UTF8')), 'hex')
  from auth.identities i join auth.users u on u.id=i.user_id
  where i.user_id=p_user_id and i.provider='google' and u.email_confirmed_at is not null
  order by i.created_at, i.provider_id limit 1;
$$;

create or replace function public.free_processing_status(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare identity_key text; credits public.free_processing_credits%rowtype; settings public.processing_limits%rowtype;
  active_reserved integer;
begin
  select * into settings from public.processing_limits where id=1;
  if not found then return jsonb_build_object('ok',false,'status',503,'code','unavailable','message','Processing limits are not configured.'); end if;
  identity_key := public.free_processing_identity(p_user_id);
  if identity_key is null then
    return jsonb_build_object('ok',false,'status',403,'code','google_required','remaining',0,'message','Sign in with Google to use your 3 free video credits.');
  end if;
  select * into credits from public.free_processing_credits where identity_hash=identity_key;
  -- Expired reservations must not lock the Add button/new-save gate. The next begin
  -- reclaims their counters atomically before issuing a new reservation.
  select count(*) into active_reserved from public.processing_attempts
    where identity_hash=identity_key and state='reserved' and expires_at>clock_timestamp();
  return jsonb_build_object('ok',true,'remaining',greatest(0,3-coalesce(credits.used,0)-active_reserved),
    'used',coalesce(credits.used,0),'reserved',active_reserved,'enabled',settings.enabled);
end;
$$;

create or replace function public.begin_free_processing(p_user_id uuid, p_save_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare settings public.processing_limits%rowtype; credits public.free_processing_credits%rowtype;
  saved public.saves%rowtype; expired public.processing_attempts%rowtype;
  identity_key text; attempt_key uuid; today date := (clock_timestamp() at time zone 'UTC')::date;
  daily public.processing_daily_usage%rowtype; recent_count integer; last_started timestamptz;
  lease_time timestamptz := clock_timestamp();
begin
  -- Every mutating RPC locks the same private singleton first. Limits and reservations
  -- are one database transaction, including across multiple app instances.
  select * into settings from public.processing_limits where id=1 for update;
  if not found then return jsonb_build_object('ok',false,'status',503,'code','unavailable','message','Processing limits are not configured.'); end if;
  if not settings.enabled then return jsonb_build_object('ok',false,'status',503,'code','processing_paused','message','Video processing is temporarily paused.'); end if;
  identity_key := public.free_processing_identity(p_user_id);
  if identity_key is null then return jsonb_build_object('ok',false,'status',403,'code','google_required','message','Sign in with Google to use your 3 free video credits.'); end if;
  select * into saved from public.saves where id=p_save_id and user_id=p_user_id for update;
  if not found then return jsonb_build_object('ok',false,'status',404,'code','not_found','message','Save not found.'); end if;
  if saved.status='ready' then return jsonb_build_object('ok',true,'already_ready',true); end if;
  if saved.is_starter or saved.source_url is null then return jsonb_build_object('ok',false,'status',400,'code','no_video','message','This save has no video URL.'); end if;

  for expired in select * from public.processing_attempts where state='reserved' and expires_at<=lease_time for update loop
    update public.free_processing_credits set reserved=reserved-1 where identity_hash=expired.identity_hash;
    update public.processing_attempts set state='expired' where id=expired.id;
  end loop;
  if exists(select 1 from public.processing_attempts where save_id=p_save_id and state in ('reserved','started') and expires_at>lease_time) then
    return jsonb_build_object('ok',false,'status',409,'code','busy','message','This video is already processing.');
  end if;
  insert into public.free_processing_credits(identity_hash) values (identity_key) on conflict do nothing;
  select * into credits from public.free_processing_credits where identity_hash=identity_key for update;
  if credits.used+credits.reserved>=3 then return jsonb_build_object('ok',false,'status',429,'code','trial_exhausted','remaining',0,'message','Your 3 free video credits are used or processing.'); end if;
  insert into public.processing_daily_usage(day) values (today) on conflict do nothing;
  select * into daily from public.processing_daily_usage where day=today for update;
  if daily.summaries>=settings.daily_summary_limit or settings.summary_calls_total>=settings.lifetime_summary_limit or daily.jobs>=settings.daily_job_limit then
    return jsonb_build_object('ok',false,'status',429,'code','global_limit','message','The app has reached its processing limit. Please try again later.');
  end if;
  select count(*),max(created_at) into recent_count,last_started from public.processing_attempts
    where identity_hash=identity_key and created_at>=lease_time-interval '24 hours';
  if recent_count>=settings.identity_daily_job_limit or last_started>lease_time-make_interval(secs=>settings.cooldown_seconds) then
    return jsonb_build_object('ok',false,'status',429,'code','rate_limit','message','Please wait before processing another video.');
  end if;
  update public.free_processing_credits set reserved=reserved+1 where identity_hash=identity_key;
  update public.processing_daily_usage set jobs=jobs+1 where day=today;
  insert into public.processing_attempts(user_id,save_id,identity_hash,state,created_at,expires_at)
    values(p_user_id,p_save_id,identity_key,'reserved',lease_time,lease_time+interval '5 minutes') returning id into attempt_key;
  update public.saves set status='processing',processed_at=lease_time where id=p_save_id;
  return jsonb_build_object('ok',true,'attempt_id',attempt_key,'lease_started_at',lease_time,
    'remaining',2-credits.used-credits.reserved);
end;
$$;

create or replace function public.charge_free_summary(p_user_id uuid, p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare settings public.processing_limits%rowtype; attempt public.processing_attempts%rowtype;
  today date := (clock_timestamp() at time zone 'UTC')::date; daily public.processing_daily_usage%rowtype;
  remaining_count integer;
begin
  select * into settings from public.processing_limits where id=1 for update;
  if not found then return jsonb_build_object('ok',false,'status',503,'code','unavailable','message','Processing limits are not configured.'); end if;
  if not settings.enabled then return jsonb_build_object('ok',false,'status',503,'code','processing_paused','message','Video processing is temporarily paused.'); end if;
  select * into attempt from public.processing_attempts where id=p_attempt_id and user_id=p_user_id for update;
  if not found or attempt.state<>'reserved' or attempt.expires_at<=clock_timestamp() then
    return jsonb_build_object('ok',false,'status',409,'code','invalid_lease','message','Processing attempt expired or was already charged. Please retry.');
  end if;
  if public.free_processing_identity(p_user_id) is distinct from attempt.identity_hash then
    return jsonb_build_object('ok',false,'status',403,'code','google_required','message','Google sign-in is required for free processing.');
  end if;
  insert into public.processing_daily_usage(day) values (today) on conflict do nothing;
  select * into daily from public.processing_daily_usage where day=today for update;
  if daily.summaries>=settings.daily_summary_limit or settings.summary_calls_total>=settings.lifetime_summary_limit then
    return jsonb_build_object('ok',false,'status',429,'code','global_limit','message','The app has reached its processing limit. Please try again later.');
  end if;
  update public.free_processing_credits set used=used+1,reserved=reserved-1 where identity_hash=attempt.identity_hash
    returning 3-used-reserved into remaining_count;
  update public.processing_attempts set state='started' where id=p_attempt_id;
  update public.processing_daily_usage set summaries=summaries+1 where day=today;
  update public.processing_limits set summary_calls_total=summary_calls_total+1 where id=1;
  return jsonb_build_object('ok',true,'remaining',remaining_count);
end;
$$;

create or replace function public.finish_free_processing(p_user_id uuid, p_attempt_id uuid, p_succeeded boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare attempt public.processing_attempts%rowtype;
begin
  perform 1 from public.processing_limits where id=1 for update;
  select * into attempt from public.processing_attempts where id=p_attempt_id and user_id=p_user_id for update;
  if not found then return jsonb_build_object('ok',false,'status',404,'code','not_found'); end if;
  if attempt.state='reserved' then
    update public.free_processing_credits set reserved=reserved-1 where identity_hash=attempt.identity_hash;
  end if;
  if attempt.state in ('reserved','started') then
    update public.processing_attempts set state=case when p_succeeded then 'completed' else 'failed' end where id=p_attempt_id;
  end if;
  return jsonb_build_object('ok',true);
end;
$$;

revoke all on function public.free_processing_identity(uuid), public.free_processing_status(uuid),
  public.begin_free_processing(uuid,uuid), public.charge_free_summary(uuid,uuid),
  public.finish_free_processing(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.free_processing_status(uuid), public.begin_free_processing(uuid,uuid),
  public.charge_free_summary(uuid,uuid), public.finish_free_processing(uuid,uuid,boolean) to service_role;

notify pgrst, 'reload schema';
commit;

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import test, { before, after } from "node:test";
import { PGlite } from "@electric-sql/pglite";

let db: PGlite;
before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
    create table auth.identities(user_id uuid references auth.users(id) on delete cascade,
      provider text, provider_id text, created_at timestamptz default now());
    create table public.saves(id uuid primary key, user_id uuid, status text default 'processing',
      is_starter boolean default false, source_url text default 'https://www.instagram.com/reel/abc/',
      raw_text text, summary text, next_action text, processed_at timestamptz);
  `);
  await db.exec(await readFile(new URL("../../../docs/processing-guardrails.sql", import.meta.url), "utf8"));
  await db.exec("update public.processing_limits set cooldown_seconds=0");
});
after(async () => { await db?.close(); });

async function user(google = true, providerId = randomUUID()) {
  const id = randomUUID();
  await db.query("insert into auth.users values ($1,now())", [id]);
  if (google) await db.query("insert into auth.identities(user_id,provider,provider_id) values ($1,'google',$2)", [id, providerId]);
  return id;
}
async function save(id: string) {
  const saveId = randomUUID();
  await db.query("insert into public.saves(id,user_id) values ($1,$2)", [saveId, id]);
  return saveId;
}
async function rpc(name: string, values: unknown[]) {
  const placeholders = values.map((_, index) => `$${index + 1}`).join(",");
  const response = await db.query<{ result: Record<string, unknown> }>(`select public.${name}(${placeholders}) as result`, values);
  return response.rows[0].result;
}

test("Google identity required even when the user has verified email", async () => {
  const id = await user(false);
  assert.equal((await rpc("begin_free_processing", [id, await save(id)])).code, "google_required");
});

test("three summary attempts are allowed, the fourth is denied before work starts", async () => {
  const id = await user();
  for (let index = 0; index < 3; index++) {
    const lease = await rpc("begin_free_processing", [id, await save(id)]);
    assert.equal(lease.ok, true);
    const charge = await rpc("charge_free_summary", [id, lease.attempt_id]);
    assert.equal(charge.ok, true);
    assert.equal(charge.remaining, 2 - index);
    assert.equal((await rpc("finish_free_processing", [id, lease.attempt_id, true])).ok, true);
  }
  assert.equal((await rpc("begin_free_processing", [id, await save(id)])).code, "trial_exhausted");
});

test("parallel reservations cannot overbook the last three credits", async () => {
  const id = await user();
  const ids = await Promise.all(Array.from({ length: 6 }, () => save(id)));
  const leases = await Promise.all(ids.map(saveId => rpc("begin_free_processing", [id, saveId])));
  assert.equal(leases.filter(lease => lease.ok).length, 3);
  for (const lease of leases.filter(lease => lease.ok)) await rpc("finish_free_processing", [id, lease.attempt_id, false]);
});

test("retrieval failure releases a reservation without spending a credit", async () => {
  const id = await user();
  const lease = await rpc("begin_free_processing", [id, await save(id)]);
  await rpc("finish_free_processing", [id, lease.attempt_id, false]);
  const status = await rpc("free_processing_status", [id]);
  assert.equal(status.remaining, 3);
});

test("a failed AI call still counts and a lease cannot be charged twice", async () => {
  const id = await user();
  const lease = await rpc("begin_free_processing", [id, await save(id)]);
  assert.equal((await rpc("charge_free_summary", [id, lease.attempt_id])).ok, true);
  assert.equal((await rpc("charge_free_summary", [id, lease.attempt_id])).ok, false);
  await rpc("finish_free_processing", [id, lease.attempt_id, false]);
  assert.equal((await rpc("free_processing_status", [id])).remaining, 2);
});

test("deleting saves or recreating an account with the same Google ID does not reset usage", async () => {
  const subject = randomUUID();
  const oldId = await user(true, subject);
  const oldSave = await save(oldId);
  const lease = await rpc("begin_free_processing", [oldId, oldSave]);
  await rpc("charge_free_summary", [oldId, lease.attempt_id]);
  await rpc("finish_free_processing", [oldId, lease.attempt_id, true]);
  await db.query("delete from public.saves where id=$1", [oldSave]);
  await db.query("delete from auth.users where id=$1", [oldId]);
  const newId = await user(true, subject);
  assert.equal((await rpc("free_processing_status", [newId])).remaining, 2);
});

test("another user cannot reserve or charge someone else’s save/lease", async () => {
  const a = await user(); const b = await user(); const saveId = await save(a);
  assert.equal((await rpc("begin_free_processing", [b, saveId])).status, 404);
  const lease = await rpc("begin_free_processing", [a, saveId]);
  assert.equal((await rpc("charge_free_summary", [b, lease.attempt_id])).ok, false);
  await rpc("finish_free_processing", [a, lease.attempt_id, false]);
});

test("expired uncharged leases are released and cannot later spend tokens", async () => {
  const id = await user(); const lease = await rpc("begin_free_processing", [id, await save(id)]);
  await db.query("update public.processing_attempts set expires_at=now()-interval '1 second' where id=$1", [lease.attempt_id]);
  assert.equal((await rpc("charge_free_summary", [id, lease.attempt_id])).ok, false);
  const next = await rpc("begin_free_processing", [id, await save(id)]);
  assert.equal(next.ok, true);
  assert.equal((await rpc("free_processing_status", [id])).remaining, 2); // one reservation, zero spent
  await rpc("finish_free_processing", [id, next.attempt_id, false]);
  assert.equal((await rpc("free_processing_status", [id])).remaining, 3);
});

test("status unlocks an expired final reservation so the new-save gate cannot deadlock", async () => {
  const id = await user();
  for (let i = 0; i < 2; i++) {
    const lease = await rpc("begin_free_processing", [id, await save(id)]);
    await rpc("charge_free_summary", [id, lease.attempt_id]);
    await rpc("finish_free_processing", [id, lease.attempt_id, true]);
  }
  const stale = await rpc("begin_free_processing", [id, await save(id)]);
  await db.query("update public.processing_attempts set expires_at=now()-interval '1 second' where id=$1", [stale.attempt_id]);
  assert.equal((await rpc("free_processing_status", [id])).remaining, 1);
  const next = await rpc("begin_free_processing", [id, await save(id)]);
  assert.equal(next.ok, true);
  await rpc("finish_free_processing", [id, next.attempt_id, false]);
});

test("reinstalling the migration never resets spent credits or shared counters", async () => {
  const id = await user(); const lease = await rpc("begin_free_processing", [id, await save(id)]);
  await rpc("charge_free_summary", [id, lease.attempt_id]);
  await rpc("finish_free_processing", [id, lease.attempt_id, true]);
  const before = await db.query("select summary_calls_total from public.processing_limits");
  await db.exec(await readFile(new URL("../../../docs/processing-guardrails.sql", import.meta.url), "utf8"));
  assert.equal((await rpc("free_processing_status", [id])).remaining, 2);
  assert.deepEqual((await db.query("select summary_calls_total from public.processing_limits")).rows, before.rows);
});

test("daily and lifetime shared caps and the emergency switch block AI starts", async () => {
  for (const setting of ["daily_summary_limit", "lifetime_summary_limit"]) {
    const id = await user(); const lease = await rpc("begin_free_processing", [id, await save(id)]);
    await db.exec(`update public.processing_limits set ${setting}=0`);
    assert.equal((await rpc("charge_free_summary", [id, lease.attempt_id])).code, "global_limit");
    await rpc("finish_free_processing", [id, lease.attempt_id, false]);
    await db.exec(`update public.processing_limits set ${setting}=100`);
  }
  const id = await user(); const lease = await rpc("begin_free_processing", [id, await save(id)]);
  await db.exec("update public.processing_limits set enabled=false");
  assert.equal((await rpc("charge_free_summary", [id, lease.attempt_id])).code, "processing_paused");
  await rpc("finish_free_processing", [id, lease.attempt_id, false]);
  await db.exec("update public.processing_limits set enabled=true");
});

test("clients cannot change counters, settings, or execute privileged quota functions", async () => {
  await db.exec("set role authenticated");
  try {
    await assert.rejects(db.exec("update public.processing_limits set enabled=true"), /permission denied/);
    await assert.rejects(db.exec("update public.free_processing_credits set used=0"), /permission denied/);
    await assert.rejects(db.query("select public.free_processing_status($1)", [randomUUID()]), /permission denied/);
  } finally { await db.exec("reset role"); }
});

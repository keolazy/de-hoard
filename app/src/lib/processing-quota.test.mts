import assert from "node:assert/strict";
import test from "node:test";
import { reserveProcessing, chargeSummary, freeProcessingStatus, ProcessingLimitError } from "./processing-quota.ts";

test("missing quota RPC fails closed rather than allowing unmetered processing", async () => {
  const client = { rpc: async () => ({ data: null, error: { code: "PGRST202", message: "Missing function" } }) };
  await assert.rejects(reserveProcessing(client, "user", "save"), error => error instanceof ProcessingLimitError && error.status === 503);
  assert.equal((await freeProcessingStatus(client, "user")).enabled, false);
});

test("quota denial retains the server status and does not produce a lease", async () => {
  const client = { rpc: async () => ({ data: { ok: false, code: "trial_exhausted", status: 429, message: "Trial exhausted" }, error: null }) };
  await assert.rejects(reserveProcessing(client, "user", "save"), error => error instanceof ProcessingLimitError && error.status === 429);
});

test("malformed RPC output fails closed", async () => {
  const client = { rpc: async () => ({ data: { ok: true }, error: null }) };
  await assert.rejects(reserveProcessing(client, "user", "save"), /limits|quota|processing/i);
});

test("credit is charged only against the authenticated user and reserved attempt", async () => {
  const client = { rpc: async (name: string, args: Record<string, unknown>) => {
    assert.equal(name, "charge_free_summary");
    assert.deepEqual(args, { p_user_id: "verified-user", p_attempt_id: "reserved-attempt" });
    return { data: { ok: true, remaining: 2 }, error: null };
  } };
  assert.equal((await chargeSummary(client, "verified-user", "reserved-attempt")).remaining, 2);
});

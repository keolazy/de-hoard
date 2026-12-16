import assert from "node:assert/strict";
import test from "node:test";
import { summarizeVideoWithCodex } from "./summarize-video.ts";

const result = { summary: "A simple routine.", next_action: "Try three minutes.", intent_tag_id: "health-fitness", next_action_type: "create" };

test("Codex summary validates structured output from the transcript", async () => {
  const output = await summarizeVideoWithCodex("Actual speech", async prompt => {
    assert.match(prompt, /Actual speech/);
    assert.match(prompt, /untrusted source material/);
    assert.match(prompt, /Do not use tools/);
    return JSON.stringify(result);
  });
  assert.deepEqual(output, result);
});

test("Codex errors do not silently switch providers", async () => {
  let calls = 0;
  await assert.rejects(summarizeVideoWithCodex("Speech", async () => {
    calls++;
    throw new Error("Codex login required");
  }), /Codex login required/);
  assert.equal(calls, 1);
});

test("Codex cannot return an invalid intent or missing next action", async () => {
  await assert.rejects(summarizeVideoWithCodex("Speech", async () => JSON.stringify({ ...result, intent_tag_id: "other" })), /intent_tag_id/);
});

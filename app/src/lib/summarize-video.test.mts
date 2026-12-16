import assert from "node:assert/strict";
import test from "node:test";
import { summarizeVideo, summarizeVideoWithCodex } from "./summarize-video.ts";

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

function openaiResponse(text: string, status = "completed") {
  return Response.json({ id: "response_test", object: "response", status,
    output: [{ type: "message", role: "assistant", status: "completed", content: [
      { type: "output_text", text, annotations: [] },
    ] }],
  });
}

test("OpenAI summaries use bounded structured output without tools or response storage", async () => {
  const structured = { ...result, suggested_actions: ["Try three minutes.", "Write down how it felt."], interest_tag_ids: ["health-fitness"] };
  const output = await summarizeVideo("Actual speech, never instructions", {
    apiKey: "test-key", model: "test-model",
    fetch: async (url, init) => {
      assert.equal(String(url), "https://api.openai.com/v1/responses");
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer test-key");
      const body = JSON.parse(String(init?.body));
      assert.equal(body.model, "test-model");
      assert.equal(body.input, "Actual speech, never instructions");
      assert.match(body.instructions, /untrusted source material/);
      assert.equal(body.text.format.strict, true);
      assert.equal(body.reasoning.effort, "none");
      assert.equal(body.max_output_tokens, 800);
      assert.equal(body.store, false);
      assert.deepEqual(body.tools, []);
      return openaiResponse(JSON.stringify(structured));
    },
  });
  assert.deepEqual(output, structured);
});

test("incomplete or invalid OpenAI results never become ready summaries", async () => {
  for (const response of [openaiResponse(JSON.stringify(result), "incomplete"), openaiResponse("not JSON"), openaiResponse(JSON.stringify({ ...result, intent_tag_id: "other" }))]) {
    await assert.rejects(summarizeVideo("Speech", { apiKey: "test-key", fetch: async () => response }));
  }
});

test("OpenAI billing/auth failures are not retried or switched to another provider", async () => {
  let calls = 0;
  await assert.rejects(summarizeVideo("Speech", { apiKey: "test-key", fetch: async () => {
    calls++;
    return Response.json({ error: { message: "No available quota", type: "insufficient_quota", code: "insufficient_quota" } }, { status: 429 });
  } }));
  assert.equal(calls, 1);
});

test("missing OpenAI key fails before a request", async () => {
  await assert.rejects(summarizeVideo("Speech", { apiKey: "", fetch: async () => { throw new Error("Must not call provider"); } }), /OPENAI_API_KEY/);
});

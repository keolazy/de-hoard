import assert from "node:assert/strict";
import test from "node:test";
import { parsePipelineResult } from "./pipeline-result.ts";

const validResult = {
  summary: "A beginner tip about making one tiny project instead of watching more tutorials.",
  intent_tag_id: "learning-skill",
  next_action: "Open a blank file and make one button that increments a number.",
  next_action_type: "create",
};

test("parsePipelineResult accepts a plain JSON object", () => {
  assert.deepEqual(parsePipelineResult(JSON.stringify(validResult)), validResult);
});

test("parsePipelineResult accepts a fenced JSON object", () => {
  assert.deepEqual(
    parsePipelineResult(`\`\`\`json\n${JSON.stringify(validResult, null, 2)}\n\`\`\``),
    validResult
  );
});

test("parsePipelineResult rejects non-object responses", () => {
  assert.throws(() => parsePipelineResult("not json"), /valid JSON object/);
});

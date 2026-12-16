import assert from "node:assert/strict";
import test from "node:test";
import { processVideoSave } from "./process-video-save.ts";

const url = "https://www.instagram.com/reel/abc/";
const transcript = {
  schemaVersion: 1 as const, kind: "video_transcript" as const, text: "Try a small project.",
  language: "en", durationSeconds: 3,
  segments: [{ startSeconds: 0, endSeconds: 3, text: "Try a small project." }],
  source: { url, creator: "Creator", title: "Title", description: "Caption" },
};
const summary = { summary: "A small project.", next_action: "Make one button.",
  intent_tag_id: "learning-skill" as const, next_action_type: "create" as const };

test("persists actual transcript before summarizing, then marks the save ready", async () => {
  const steps: string[] = [];
  await processVideoSave({ source_url: url, raw_text: null }, {
    transcribe: async () => { steps.push("transcribe"); return transcript; },
    summarize: async (text) => { steps.push("summarize"); assert.match(text, /Try a small project/); return summary; },
    write: async (patch) => { steps.push(patch.status ?? "transcript");
      if (patch.raw_text) assert.deepEqual(JSON.parse(patch.raw_text), transcript); },
  });
  assert.deepEqual(steps, ["transcribe", "transcript", "summarize", "ready"]);
});

test("retries summary using stored speech without downloading again", async () => {
  let downloads = 0;
  await processVideoSave({ source_url: url, raw_text: JSON.stringify(transcript) }, {
    transcribe: async () => { downloads++; return transcript; },
    summarize: async () => summary, write: async () => {},
  });
  assert.equal(downloads, 0);
});

test("legacy caption text must be replaced with a real transcript", async () => {
  let downloads = 0;
  await processVideoSave({ source_url: url, raw_text: "oEmbed caption" }, {
    transcribe: async () => { downloads++; return transcript; },
    summarize: async () => summary, write: async () => {},
  });
  assert.equal(downloads, 1);
});

test("retrieval errors do not invoke the LLM and mark the save as error", async () => {
  const statuses: string[] = [];
  await assert.rejects(processVideoSave({ source_url: url, raw_text: null }, {
    transcribe: async () => { throw new Error("Post requires login"); },
    summarize: async () => { assert.fail("No speech available"); },
    write: async (patch) => { if (patch.status) statuses.push(patch.status); },
  }), /requires login/);
  assert.deepEqual(statuses, ["error"]);
});

test("a transcript persistence failure must not spend tokens on a summary", async () => {
  await assert.rejects(processVideoSave({ source_url: url, raw_text: null }, {
    transcribe: async () => transcript,
    summarize: async () => { assert.fail("Transcript not saved"); },
    write: async () => { throw new Error("Database unavailable"); },
  }), /Database unavailable/);
});

test("summary failure keeps the persisted transcript available for retry", async () => {
  let rawText: string | undefined;
  let status: string | undefined;
  await assert.rejects(processVideoSave({ source_url: url, raw_text: null }, {
    transcribe: async () => transcript,
    summarize: async () => { throw new Error("AI unavailable"); },
    write: async (patch) => { if (patch.raw_text) rawText = patch.raw_text; status = patch.status; },
  }), /AI unavailable/);
  assert.deepEqual(JSON.parse(rawText!), transcript);
  assert.equal(status, "error");
});

test("a denied credit check prevents the summary call after saving the transcript", async () => {
  let stored = false;
  await assert.rejects(processVideoSave({ source_url: url, raw_text: null }, {
    transcribe: async () => transcript,
    write: async patch => { if (patch.raw_text) stored = true; },
    beforeSummarize: async () => { assert.equal(stored, true); throw new Error("No credits left"); },
    summarize: async () => { assert.fail("Must not spend tokens without a credit"); },
  }), /No credits left/);
});

test('persists insights inside transcript JSON without inventing database columns or repeating AI', async () => {
  let calls=0;
  const enriched={...summary,suggested_actions:['Make one button.','Test it once.'],interest_tag_ids:['learning-skill' as const,'creative-project' as const]};
  await processVideoSave({source_url:url,raw_text:JSON.stringify(transcript)}, {
    transcribe:async()=>{assert.fail('Reuse transcript');},
    summarize:async()=>{calls++;return enriched;},
    write:async patch=>{if(patch.status==='ready') {
      assert.equal('suggested_actions' in patch,false);
      assert.equal('interest_tag_ids' in patch,false);
      const stored=JSON.parse(patch.raw_text!);
      assert.equal(stored.text,transcript.text);
      assert.deepEqual(stored.insights,{suggested_actions:enriched.suggested_actions,interest_tag_ids:enriched.interest_tag_ids});
    }},
  });
  assert.equal(calls,1);
});

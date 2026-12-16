import assert from "node:assert/strict";
import test from "node:test";
import { fetchVideoTranscript, parseVideoTranscript, readCachedTranscript, transcriptPrompt } from "./video-transcript.ts";

const url = "https://www.instagram.com/reel/Df5uoSBK01n/";
const transcript = {
  schemaVersion: 1, kind: "video_transcript", text: "Try one small step.",
  language: "en", durationSeconds: 3,
  segments: [{ startSeconds: 0, endSeconds: 3, text: "Try one small step." }],
  source: { url, creator: "Creator", title: "Title", description: "Post caption" },
};

test("validates transcript content rather than accepting a caption-only result", () => {
  assert.deepEqual(parseVideoTranscript(transcript, url), transcript);
  for (const invalid of [{ ...transcript, text: "" }, { ...transcript, durationSeconds: 999 },
    { ...transcript, segments: [] }, { ...transcript, schemaVersion: 2 },
    { ...transcript, source: { ...transcript.source, url: "https://example.com" } }]) {
    assert.throws(() => parseVideoTranscript(invalid, url), /transcript/i);
  }
});

test("only reuses a verified video transcript for the same source", () => {
  assert.equal(readCachedTranscript("old oEmbed caption", url), null);
  assert.equal(readCachedTranscript(JSON.stringify(transcript), url + "other"), null);
  assert.deepEqual(readCachedTranscript(JSON.stringify(transcript), url), transcript);
  assert.match(transcriptPrompt(transcript), /Try one small step/);
});

test("cached text cannot hide an oversized prompt in source metadata", () => {
  assert.throws(() => parseVideoTranscript({ ...transcript, source: { ...transcript.source, title: "x".repeat(501) } }, url), /transcript/);
  assert.equal(readCachedTranscript(" ".repeat(100001), url), null);
});

test("worker request returns actual speech and sends auth only to configured worker", async () => {
  let requested: RequestInit | undefined;
  const result = await fetchVideoTranscript(url, {
    workerUrl: "https://worker.example.com", token: "test-token",
    fetch: async (_url, init) => { requested = init; return Response.json(transcript); },
  });
  assert.equal(result.text, transcript.text);
  assert.equal(new Headers(requested?.headers).get("authorization"), "Bearer test-token");
  assert.deepEqual(JSON.parse(String(requested?.body)), { url });
  assert.equal(requested?.redirect, "error");
});

test("worker unavailability gives an actionable error", async () => {
  await assert.rejects(fetchVideoTranscript(url, {
    workerUrl: "http://127.0.0.1:8765", fetch: async () => { throw new TypeError("fetch failed"); },
  }), /worker.*unavailable/i);
});

test("empty development worker configuration uses the local worker", async () => {
  const originalMode = process.env.NODE_ENV;
  const originalUrl = process.env.VIDEO_WORKER_URL;
  try {
    process.env.NODE_ENV = "development";
    process.env.VIDEO_WORKER_URL = "";
    await fetchVideoTranscript(url, { fetch: async (endpoint) => {
      assert.equal(String(endpoint), "http://127.0.0.1:8765/transcribe");
      return Response.json(transcript);
    } });
  } finally {
    if (originalMode === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = originalMode;
    if (originalUrl === undefined) delete process.env.VIDEO_WORKER_URL; else process.env.VIDEO_WORKER_URL = originalUrl;
  }
});

test("remote workers require HTTPS and a server-only token", async () => {
  for (const options of [{ workerUrl: "http://worker.example.com", token: "test" },
    { workerUrl: "https://worker.example.com" }]) {
    await assert.rejects(fetchVideoTranscript(url, options), /HTTPS|token/i);
  }
});

test("preserves useful worker errors without exposing arbitrary server responses", async () => {
  await assert.rejects(fetchVideoTranscript(url, {
    workerUrl: "http://127.0.0.1:8765",
    fetch: async () => Response.json({ error: "This post could not be retrieved. It may require login." }, { status: 422 }),
  }), /require login/);
  await assert.rejects(fetchVideoTranscript(url, {
    workerUrl: "http://127.0.0.1:8765",
    fetch: async () => new Response("<html>secret proxy details</html>", { status: 502 }),
  }), /worker.*failed/i);
});

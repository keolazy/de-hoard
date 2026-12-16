import assert from "node:assert/strict";
import test from "node:test";
import { parseSaveUrl } from "./save-intake.ts";

test("parseSaveUrl trims and classifies TikTok links", () => {
  assert.deepEqual(parseSaveUrl(" https://www.tiktok.com/@demo/video/123 "), {
    source_platform: "tiktok",
    source_url: "https://www.tiktok.com/@demo/video/123",
  });
});

test("parseSaveUrl classifies Instagram links", () => {
  assert.deepEqual(parseSaveUrl("https://www.instagram.com/reel/abc/"), {
    source_platform: "instagram",
    source_url: "https://www.instagram.com/reel/abc/",
  });
});

test("parseSaveUrl rejects unsupported URLs", () => {
  assert.throws(
    () => parseSaveUrl("https://example.com/post/123"),
    /Paste a TikTok or Instagram link/
  );
});

test("parseSaveUrl rejects unsafe protocols, credentials, ports, and unexpected subdomains", () => {
  for (const url of ["file://instagram.com/reel/abc", "http://instagram.com/reel/abc",
    "https://name@instagram.com/reel/abc", "https://instagram.com:444/reel/abc",
    "https://evil.instagram.com/reel/abc", "https://tiktok.com/@demo"]) {
    assert.throws(() => parseSaveUrl(url));
  }
});

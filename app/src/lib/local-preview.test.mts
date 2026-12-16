import assert from "node:assert/strict";
import test from "node:test";
import { handlePreviewRequest } from "./local-preview.ts";
const request = (origin = "http://localhost:3000") => new Request("http://localhost:3000/api/preview", {
  method: "POST", headers: { Origin: origin }, body: JSON.stringify({ url: "https://www.instagram.com/reel/abc/" }),
});
test("preview API is unavailable in production", async () => {
  assert.equal((await handlePreviewRequest(request(), "production")).status, 404);
});
test("cross-site preview API requests are rejected", async () => {
  assert.equal((await handlePreviewRequest(request("https://evil.example"), "development")).status, 403);
});
test("anonymous local preview cannot bypass trial credits", async () => {
  const response = await handlePreviewRequest(request(), "development");
  assert.equal(response.status, 401);
  assert.match((await response.json()).error, /Google/);
});

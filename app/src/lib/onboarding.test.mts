import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_AUTH_REDIRECT,
  normalizeEmailOtpType,
  parseOnboardingTags,
  safeAuthRedirect,
} from "./onboarding.ts";

test("parseOnboardingTags keeps only valid unique intent tags", () => {
  assert.deepEqual(
    parseOnboardingTags(["side-business", "home-life", "bad-tag", "home-life"]),
    ["side-business", "home-life"]
  );
});

test("parseOnboardingTags accepts comma separated input", () => {
  assert.deepEqual(parseOnboardingTags("health-fitness,learning-skill"), [
    "health-fitness",
    "learning-skill",
  ]);
});

test("safeAuthRedirect only allows same-origin relative redirects", () => {
  assert.equal(safeAuthRedirect("/digest"), "/digest");
  assert.equal(safeAuthRedirect("https://evil.example/digest"), DEFAULT_AUTH_REDIRECT);
  assert.equal(safeAuthRedirect("//evil.example/digest"), DEFAULT_AUTH_REDIRECT);
});

test("normalizeEmailOtpType maps magic links to Supabase email OTP type", () => {
  assert.equal(normalizeEmailOtpType("magiclink"), "email");
  assert.equal(normalizeEmailOtpType("email"), "email");
  assert.equal(normalizeEmailOtpType("recovery"), "recovery");
  assert.equal(normalizeEmailOtpType("bad"), null);
});

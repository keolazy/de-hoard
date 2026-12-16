"use client";

// Story (3 screens) -> questionnaire -> sign-in, per the onboarding
// philosophy in docs/build-plan.md: problem -> mechanism -> payoff -> light
// questionnaire -> sign-in wall. The questionnaire selection is the real
// piece of wiring described there (-> starter_cards, Day 2).
import { useState } from "react";
import { DemoPreview } from "@/app/onboarding/demo-preview";
import { INTENT_TAGS, IntentTagId } from "@/lib/mock-data";
import { AmbientQuote } from "@/app/ambient-quote";

const STORY_SLIDES = [
  {
    eyebrow: "sound familiar?",
    headline: "You save the video. You mean to come back to it. You don't.",
    body: `Not because you're lazy -- because "someday" isn't a plan your brain can act on. It's just... more stuff floating out there.`,
  },
  {
    eyebrow: "how it works",
    headline: "Share it when you see it. We pull out the useful bit.",
    body: "No re-watching to remember why you saved it. No manual tagging. Every save lands in one calm place for ideas you actually want to act on.",
  },
  {
    eyebrow: "the payoff",
    headline: "Ten saves. A few shared threads. A place to start.",
    body: "See how saved videos can become a clearer picture of your interests and a small next step. Tap around this example.",
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0); // 0-2 story, 3 questionnaire, 4 sign-in
  const [picked, setPicked] = useState<Set<IntentTagId>>(new Set());
  const [email, setEmail] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<"apple" | "google" | "email" | null>(
    null
  );

  function toggleTag(id: IntentTagId) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function next() {
    setStep((s) => Math.min(s + 1, 4));
  }

  async function startOAuth(provider: "apple" | "google") {
    setLoadingProvider(provider);
    setAuthError(null);
    setAuthNotice(null);

    try {
      const res = await fetch("/api/auth/oauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          top_intent_tags: [...picked],
          next: "/digest",
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.url) {
        throw new Error(json.error ?? "Could not start sign-in.");
      }

      window.location.assign(json.url);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not start sign-in.");
      setLoadingProvider(null);
    }
  }

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setLoadingProvider("email");
    setAuthError(null);
    setAuthNotice(null);

    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          top_intent_tags: [...picked],
          next: "/digest",
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error ?? "Could not send sign-in link.");
      }

      setAuthNotice("Check your email for a sign-in link.");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not send sign-in link.");
    } finally {
      setLoadingProvider(null);
    }
  }

  const isStory = step < 3;
  const isQuestionnaire = step === 3;
  const isSignIn = step === 4;
  const progress = Math.min(step + 1, 4);

  return (
    <main className="app-stage">
      <section className="phone-shell">
        <div className="screen-pad flex flex-col">
          <header className="flex items-center justify-between">
            <div className="brand-lockup">
              <span className="brand-mark">DH</span>
              <span>de-hoard</span>
            </div>
            {isStory && (
              <button
                onClick={() => setStep(3)}
                className="min-h-11 rounded-xl px-3 font-mono text-[12px] text-ink-soft transition-colors hover:bg-mist"
              >
                Skip
              </button>
            )}
          </header>

          <div className="progress-track mt-8" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="progress-segment"
                style={{ "--fill": i < progress ? "100%" : "0%" } as React.CSSProperties}
              />
            ))}
          </div>

          {isStory && (
            <div key={step} className="flow-enter flex flex-1 flex-col justify-center gap-7">
              {step !== 2 && <div className="mini-stack" aria-hidden="true">
                <span className="mini-card" />
                <span className="mini-card" />
                <span className="mini-card" />
              </div>}
              <div>
                <span className="eyebrow">{STORY_SLIDES[step].eyebrow}</span>
                <h1 className="mt-3 font-display text-[32px] font-extrabold leading-[1.04]">
                  {STORY_SLIDES[step].headline}
                </h1>
                <p className="mt-4 text-base leading-7 text-ink-soft">{STORY_SLIDES[step].body}</p>
              </div>
              {step === 2 && <DemoPreview />}
              {step === 0 && <button onClick={() => setStep(2)} className="w-fit text-sm font-bold text-teal-strong underline">See a 10-video example →</button>}
              {step === 1 && <AmbientQuote placement="onboarding" offset={step} />}
            </div>
          )}

          {isQuestionnaire && (
            <div className="flow-enter flex flex-1 flex-col justify-center gap-6">
              <div>
                <span className="eyebrow text-teal-strong">one quick thing</span>
                <h1 className="mt-3 font-display text-[30px] font-extrabold leading-[1.06]">
                  What&apos;s piling up in your saves right now?
                </h1>
                <p className="mt-4 text-base leading-7 text-ink-soft">
                  Pick what fits. Your first queue should feel less blank and more useful.
                </p>
              </div>
              <div className="grid gap-3">
                {INTENT_TAGS.map((tag, index) => {
                  const active = picked.has(tag.id);
                  return (
                    <button
                      key={tag.id}
                      onClick={() => toggleTag(tag.id)}
                      className="choice-chip stagger-in"
                      data-active={active}
                      style={
                        {
                          "--i": index,
                          "--tag-color": tag.color,
                        } as React.CSSProperties
                      }
                    >
                      <span className="tag-chip mr-2" style={{ "--tag-color": tag.color } as React.CSSProperties}>
                        {active ? "picked" : "tap"}
                      </span>
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isSignIn && (
            <div className="flow-enter flex flex-1 flex-col justify-center gap-6">
              <div className="mini-stack" aria-hidden="true">
                <span className="mini-card" />
                <span className="mini-card" />
                <span className="mini-card" />
              </div>
              <div>
                <span className="eyebrow text-teal-strong">ready</span>
                <h1 className="mt-3 font-display text-[30px] font-extrabold leading-[1.06]">
                  Let&apos;s get your someday pile under control.
                </h1>
                <p className="mt-4 text-base leading-7 text-ink-soft">
                  Sign in with Google for 3 free video credits. We only see what you choose to share with us.
                </p>
              </div>
              <div className="grid gap-3">
                <button
                  onClick={() => startOAuth("google")}
                  disabled={loadingProvider !== null}
                  className="btn-dark px-5"
                >
                  {loadingProvider === "google" ? "Opening Google..." : "Continue with Google"}
                </button>
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-ink-soft">Already have an email account?</summary>
                <form onSubmit={sendMagicLink} className="mt-3 grid gap-3">
                  <label htmlFor="email" className="eyebrow text-teal-strong">
                    existing account email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="line-input"
                    required
                  />
                  <button
                    type="submit"
                    disabled={loadingProvider !== null}
                    className="btn-secondary px-5"
                  >
                    {loadingProvider === "email" ? "Sending..." : "Send magic link"}
                  </button>
                </form>
                </details>
                {authError && (
                  <p role="alert" className="rounded-xl border border-coral bg-chip-bg px-4 py-3 text-sm text-coral-ink">
                    {authError}
                  </p>
                )}
                {authNotice && (
                  <p className="rounded-xl border border-mist-line bg-sage px-4 py-3 text-sm text-teal-strong">
                    {authNotice}
                  </p>
                )}
              </div>
            </div>
          )}

          {!isSignIn && (
            <button
              onClick={next}
              disabled={isQuestionnaire && picked.size === 0}
              className="btn-primary mt-8 w-full"
            >
              {isQuestionnaire ? "Continue" : step === 2 ? "Try it with my own saves" : "Next"}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

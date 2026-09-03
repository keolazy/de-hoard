"use client";

// Story (3 screens) -> questionnaire -> sign-in, per the onboarding
// philosophy in docs/build-plan.md: problem -> mechanism -> payoff -> light
// questionnaire -> sign-in wall. The questionnaire selection is the real
// piece of wiring described there (-> starter_cards, Day 2).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { INTENT_TAGS, IntentTagId } from "@/lib/mock-data";

const STORY_SLIDES = [
  {
    eyebrow: "sound familiar?",
    headline: "You save the video. You mean to come back to it. You don't.",
    body: `Not because you're lazy -- because "someday" isn't a plan your brain can act on. It's just... more stuff floating out there.`,
  },
  {
    eyebrow: "how it works",
    headline: "Share it the second you see it. We turn it into one next step.",
    body: "No re-watching to remember why you saved it. No manual tagging. Just a caption in, one small action out.",
  },
  {
    eyebrow: "the payoff",
    headline: "One queue. One card. Nothing to file, nothing to maintain.",
    body: "Executive function doesn't need a category system -- it needs one obvious next thing.",
  },
];

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0); // 0-2 story, 3 questionnaire, 4 sign-in
  const [picked, setPicked] = useState<Set<IntentTagId>>(new Set());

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

  function finishSignIn() {
    // Real flow (Day 2): write picked tag IDs to Supabase Auth user
    // metadata (top_intent_tags), seed matching starter_cards into
    // `saves`, then redirect. Here we just log and move on.
    console.log("onboarding complete, picked tags:", [...picked]);
    router.push("/digest");
  }

  const isStory = step < 3;
  const isQuestionnaire = step === 3;
  const isSignIn = step === 4;

  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-1 flex-col px-6 py-10">
      {isStory && (
        <button
          onClick={() => setStep(3)}
          className="self-end font-mono text-[11.5px] text-ink-soft"
        >
          Skip
        </button>
      )}

      {isStory && (
        <div className="flex flex-1 flex-col justify-center gap-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-coral-ink">
            {STORY_SLIDES[step].eyebrow}
          </span>
          <h1 className="font-display text-2xl font-extrabold leading-tight">
            {STORY_SLIDES[step].headline}
          </h1>
          <p className="text-[14.5px] leading-relaxed text-ink-soft">
            {STORY_SLIDES[step].body}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {STORY_SLIDES.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? "w-5 bg-teal-strong" : "w-1.5 bg-mist-line"
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {isQuestionnaire && (
        <div className="flex flex-1 flex-col justify-center gap-5">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-teal-strong">
              one quick thing
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight">
              What&apos;s piling up in your saves right now?
            </h1>
            <p className="mt-2 text-[13.5px] text-ink-soft">
              Pick all that apply -- this shapes what shows up in your queue on day one.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {INTENT_TAGS.map((tag) => {
              const active = picked.has(tag.id);
              return (
                <button
                  key={tag.id}
                  onClick={() => toggleTag(tag.id)}
                  className={`rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-teal bg-teal text-white"
                      : "border-mist-line bg-chip-bg text-ink hover:bg-mist"
                  }`}
                >
                  {tag.emoji} {tag.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isSignIn && (
        <div className="flex flex-1 flex-col justify-center gap-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-coral" />
            <span className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-teal-strong">
              de-hoard
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold leading-tight">
            Let&apos;s get your someday pile under control.
          </h1>
          <p className="text-[13.5px] text-ink-soft">
            One tap to start. We only ever see what you choose to share with us.
          </p>
          <div className="mt-4 flex flex-col gap-3">
            <button
              onClick={finishSignIn}
              className="rounded-full bg-black px-5 py-3.5 text-[15px] font-semibold text-white"
            >
              Sign in with Apple
            </button>
            <button
              onClick={finishSignIn}
              className="rounded-full border border-mist-line px-5 py-3.5 text-[15px] font-semibold"
            >
              Sign in with Google
            </button>
          </div>
        </div>
      )}

      {!isSignIn && (
        <button
          onClick={next}
          disabled={isQuestionnaire && picked.size === 0}
          className="mt-8 w-full rounded-full bg-coral py-3.5 font-semibold text-white transition-opacity disabled:opacity-40"
        >
          {isQuestionnaire ? "Continue" : "Next"}
        </button>
      )}
    </main>
  );
}

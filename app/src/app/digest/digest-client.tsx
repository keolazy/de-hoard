"use client";

import type { InterestOverview } from "@/lib/video-insights";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AmbientQuote } from "@/app/ambient-quote";
import { tagById } from "@/lib/mock-data";
import { DigestSave } from "@/lib/save-types";
import type { FreeProcessingStatus } from "@/lib/processing-quota";

export function DigestClient({
  initialSaves,
  userEmail,
  preview,
  trial,
  interests,
}: {
  initialSaves: DigestSave[];
  userEmail: string | null;
  preview?: { onAdd: (url: string) => Promise<void>; onOpen: (id: string) => void; title: string };
  trial?: FreeProcessingStatus;
  interests?: InterestOverview;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasProcessing = initialSaves.some(save => save.status === "processing");

  useEffect(() => {
    if (!hasProcessing || preview) return;
    let ticks = 0;
    const timer = setInterval(() => {
      router.refresh();
      if (++ticks >= 100) clearInterval(timer);
    }, 3000);
    return () => clearInterval(timer);
  }, [hasProcessing, router, preview]);

  async function handlePaste(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    setIsAdding(true);
    setError(null);
    const pastedUrl = url.trim();
    setUrl("");

    try {
      if (preview) {
        await preview.onAdd(pastedUrl);
        return;
      }
      const createRes = await fetch("/api/saves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: pastedUrl }),
      });
      const createJson = await createRes.json();
      if (!createRes.ok) {
        throw new Error(createJson.error ?? "Could not add save.");
      }

      router.refresh();

      const pipelineRes = await fetch("/api/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ save_id: createJson.save_id }),
      });
      if (!pipelineRes.ok) {
        const pipelineJson = await pipelineRes.json();
        throw new Error(pipelineJson.error ?? "Pipeline failed.");
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      router.refresh();
    } finally {
      setIsAdding(false);
    }
  }

  async function signOut() {
    setIsSigningOut(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/onboarding");
    router.refresh();
  }

  return (
    <main className="app-stage">
      <section className="phone-shell">
        <div className="screen-pad">
          <header className="mb-8">
            <div className="flex items-center justify-between">
              <div className="brand-lockup">
                <span className="brand-mark">DH</span>
                <span>de-hoard</span>
              </div>
              {preview ? <span className="tag-chip">preview</span> : <button
                onClick={signOut}
                disabled={isSigningOut}
                className="tag-chip transition-colors hover:border-teal disabled:opacity-50"
              >
                {isSigningOut ? "leaving" : "sign out"}
              </button>}
            </div>
            <div className="mt-6 flex items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-[34px] font-extrabold leading-none">
                  {preview?.title ?? "Your queue"}
                </h1>
                {userEmail && <p className="mt-2 text-sm text-ink-soft">{userEmail}</p>}
              </div>
              <span className="tag-chip">{initialSaves.length} {preview && preview.title !== "Your queue" ? "saves" : "pending"}</span>
            </div>
            <p className="mt-4 max-w-sm text-base leading-7 text-ink-soft">
              Paste one save. Get one next step. No folders to maintain.
            </p>
            {trial && (
              <div className="mt-4 rounded-xl border border-mist-line bg-chip-bg p-3 text-sm text-ink-soft">
                <p className="font-bold text-teal-strong">{trial.eligible ? `${trial.remaining} of 3 free credits available` : "Free trial"}</p>
                <p className="mt-1">{trial.message || (trial.remaining ? "Your 3 free credits are yours for life, with no monthly reset. A credit is used when your AI summary starts. Downloads that fail won’t use one." : "Your free credits are used or reserved for videos processing now. Your saved cards are still here.")}</p>
                {trial.eligible && trial.enabled && trial.remaining === 0 && !hasProcessing && (
                  <div className="mt-3 border-t border-mist-line pt-3">
                    <p className="font-bold text-teal-strong">More saves, one calm queue.</p>
                    <p className="mt-1">Continue turning saved videos into summaries and next steps with a monthly plan. Subscriptions are coming soon; you can still use all your saved cards.</p>
                  </div>
                )}
                {trial.code === "google_required" && <Link href="/onboarding" className="mt-2 inline-block font-bold text-teal-strong underline">Continue with Google</Link>}
              </div>
            )}
          </header>

          {interests && interests.total > 0 && (
            <section aria-labelledby="interest-heading" className="queue-card mb-7 p-5">
              <span className="eyebrow text-teal-strong">the threads in your saves</span>
              <h2 id="interest-heading" className="mt-2 text-xl font-bold">What keeps catching your eye</h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Early signals from {interests.total} processed {interests.total === 1 ? "video" : "videos"}. Each video can touch more than one interest.
              </p>
              <dl className="mt-4 space-y-4">
                {interests.interests.map(({ id, count }) => {
                  const interest = tagById(id);
                  return <div key={id}>
                    <div className="mb-2 flex items-start justify-between gap-3 text-sm">
                      <dt>{interest.label}</dt>
                      <dd className="shrink-0 font-bold text-teal-strong">{count} of {interests.total}</dd>
                    </div>
                    <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full" style={{ width: `${100 * count / interests.total}%`, background: interest.color }} />
                    </div>
                  </div>;
                })}
              </dl>
              <p className="mt-4 text-sm leading-6 text-ink-soft">
                {interests.interests.some(interest => interest.count > 1) ? "Repeated interests are a place to start. Pick one small action from a video below." : "No shared interest yet. A few more saves may reveal a pattern."}
              </p>
              <p className="mt-2 text-xs leading-5 text-ink-soft">Counts include completed saves. Older videos use their original category.</p>
            </section>
          )}

          <form onSubmit={handlePaste} className="mb-7">
            <label htmlFor="save-url" className="eyebrow text-teal-strong">
              add a save
            </label>
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
              <input
                id="save-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="TikTok or Instagram link"
                className="line-input min-w-0"
              />
              <button type="submit" disabled={isAdding || !!trial && (!trial.enabled || trial.remaining < 1)} className="btn-dark px-5 disabled:opacity-50">
                {isAdding ? "Adding" : "Add"}
              </button>
            </div>
          </form>

          {error && (
            <p className="mb-4 rounded-xl border border-coral bg-chip-bg px-4 py-3 text-sm text-coral-ink">
              {error}
            </p>
          )}

          {initialSaves.length === 0 && (
            <div className="queue-card p-5">
              <span className="eyebrow">clear</span>
              <p className="mt-2 text-base leading-7 text-ink-soft">
                Nothing pending. Paste a link above, or come back later. No streaks, no guilt.
              </p>
              <AmbientQuote placement="digest" className="mt-5" />
            </div>
          )}

          <div className="flex flex-col gap-3">
            {initialSaves.map((save, index) => {
              const tag = tagById(save.intent_tag_id ?? "side-business");
              const processing = save.status !== "ready";
              return (
                <Link
                  key={save.id}
                  href={`/digest/${save.id}`}
                  onClick={event => { if (preview) { event.preventDefault(); preview.onOpen(save.id); } }}
                  className="queue-card stagger-in p-4"
                  style={{ "--i": index } as React.CSSProperties}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="tag-chip"
                      style={{ "--tag-color": tag.color } as React.CSSProperties}
                    >
                      {tag.label}
                    </span>
                    {save.is_starter && <span className="eyebrow text-ink-soft">starter</span>}
                  </div>
                  <p className="mt-4 text-[17px] font-bold leading-snug">
                    {save.status === "error" ? "Couldn’t process this video. Open to retry."
                      : processing ? "Transcribing and summarizing..." : save.next_action}
                  </p>
                  {!processing && (
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-soft">
                      {save.summary}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
          {initialSaves.length > 0 && <AmbientQuote placement="digest" offset={1} className="mt-7" />}
        </div>
      </section>
    </main>
  );
}

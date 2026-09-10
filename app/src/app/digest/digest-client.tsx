"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AmbientQuote } from "@/app/ambient-quote";
import { tagById } from "@/lib/mock-data";
import { DigestSave } from "@/lib/save-types";

export function DigestClient({
  initialSaves,
  userEmail,
}: {
  initialSaves: DigestSave[];
  userEmail: string | null;
}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePaste(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    setIsAdding(true);
    setError(null);
    const pastedUrl = url.trim();
    setUrl("");

    try {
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
              <button
                onClick={signOut}
                disabled={isSigningOut}
                className="tag-chip transition-colors hover:border-teal disabled:opacity-50"
              >
                {isSigningOut ? "leaving" : "sign out"}
              </button>
            </div>
            <div className="mt-6 flex items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-[34px] font-extrabold leading-none">
                  Your queue
                </h1>
                {userEmail && <p className="mt-2 text-sm text-ink-soft">{userEmail}</p>}
              </div>
              <span className="tag-chip">{initialSaves.length} pending</span>
            </div>
            <p className="mt-4 max-w-sm text-base leading-7 text-ink-soft">
              Paste one save. Get one next step. No folders to maintain.
            </p>
          </header>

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
              <button type="submit" disabled={isAdding} className="btn-dark px-5">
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
              const processing = !save.summary || !save.next_action;
              return (
                <Link
                  key={save.id}
                  href={`/digest/${save.id}`}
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
                    {processing ? "Reading this one now..." : save.next_action}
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

"use client";

// The core loop screen: paste-a-link intake (Day 3 stand-in for the real
// share-sheet) + the queue itself. One list, no folders, no dashboard --
// see "One queue, not a filing system" in docs/build-plan.md.
import { useState } from "react";
import Link from "next/link";
import { useMockStore } from "@/lib/mock-store";
import { tagById } from "@/lib/mock-data";

export default function Digest() {
  const { saves, addPastedLink } = useMockStore();
  const [url, setUrl] = useState("");

  const pending = saves
    .filter((s) => s.action_status === "pending")
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  function handlePaste(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    addPastedLink(url.trim());
    setUrl("");
  }

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-6 py-10">
      <header className="mb-6">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-coral" />
          <span className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-teal-strong">
            de-hoard
          </span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-extrabold">Your queue</h1>
      </header>

      <form onSubmit={handlePaste} className="mb-8 flex gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a TikTok or Instagram link..."
          className="flex-1 rounded-full border border-mist-line bg-chip-bg px-4 py-2.5 text-sm outline-none focus:border-teal"
        />
        <button
          type="submit"
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white"
        >
          Add
        </button>
      </form>

      {pending.length === 0 && (
        <p className="text-sm text-ink-soft">
          Nothing pending. Paste a link above, or come back later -- no streaks, no guilt.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {pending.map((save) => {
          const tag = tagById(save.intent_tag_id);
          const processing = !save.summary;
          return (
            <Link
              key={save.id}
              href={`/digest/${save.id}`}
              className="block rounded-2xl border border-mist-line bg-chip-bg p-4 transition-colors hover:border-teal"
            >
              <div className="flex items-center justify-between">
                <span
                  className="rounded-md px-2 py-0.5 font-mono text-[10.5px] font-medium text-white"
                  style={{ backgroundColor: tag.color }}
                >
                  {tag.emoji} {tag.label}
                </span>
                {save.is_starter && (
                  <span className="font-mono text-[10px] uppercase tracking-wide text-ink-soft">
                    starter
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-[14.5px] font-medium leading-snug">
                {processing ? "Reading this one now..." : save.next_action}
              </p>
              {!processing && (
                <p className="mt-1 text-[12.5px] text-ink-soft">{save.summary}</p>
              )}
            </Link>
          );
        })}
      </div>
    </main>
  );
}

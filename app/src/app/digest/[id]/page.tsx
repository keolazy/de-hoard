"use client";

// Card detail: do it / snooze / archive. Each of these just flips
// `action_status` -- see docs/schema.sql. No streaks, no red numbers on
// snooze/archive (docs/build-plan.md, "No shame language").
import { useParams, useRouter } from "next/navigation";
import { useMockStore } from "@/lib/mock-store";
import { tagById } from "@/lib/mock-data";

export default function CardDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { saves, setStatus } = useMockStore();

  const save = saves.find((s) => s.id === id);

  if (!save) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="text-ink-soft">Couldn&apos;t find that one -- it may have been archived.</p>
        <button onClick={() => router.push("/digest")} className="mt-4 font-medium text-teal-strong">
          ← Back to queue
        </button>
      </main>
    );
  }

  const tag = tagById(save.intent_tag_id);

  function act(status: "done" | "snoozed" | "archived") {
    setStatus(save!.id, status);
    router.push("/digest");
  }

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-6 py-10">
      <button onClick={() => router.push("/digest")} className="font-mono text-[12px] text-ink-soft">
        ← Back
      </button>

      <div className="mt-6 flex items-center gap-2">
        <span
          className="rounded-md px-2 py-0.5 font-mono text-[10.5px] font-medium text-white"
          style={{ backgroundColor: tag.color }}
        >
          {tag.emoji} {tag.label}
        </span>
        <span className="font-mono text-[10.5px] uppercase tracking-wide text-ink-soft">
          {save.next_action_type}
        </span>
      </div>

      <h1 className="mt-4 font-display text-2xl font-extrabold leading-snug">
        {save.next_action || "Still reading this one..."}
      </h1>

      {save.summary && <p className="mt-3 text-[14.5px] text-ink-soft">{save.summary}</p>}

      {save.source_url && (
        <a
          href={save.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block font-mono text-[12.5px] text-teal-strong underline underline-offset-2"
        >
          View original post ↗
        </a>
      )}

      <div className="mt-10 flex flex-col gap-3">
        <button
          onClick={() => act("done")}
          className="rounded-full bg-teal py-3.5 font-semibold text-white"
        >
          Done ✓
        </button>
        <div className="flex gap-3">
          <button
            onClick={() => act("snoozed")}
            className="flex-1 rounded-full border border-mist-line py-3 font-medium"
          >
            Snooze
          </button>
          <button
            onClick={() => act("archived")}
            className="flex-1 rounded-full border border-mist-line py-3 font-medium"
          >
            Archive
          </button>
        </div>
      </div>
    </main>
  );
}

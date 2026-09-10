"use client";

import { useRouter } from "next/navigation";
import { tagById } from "@/lib/mock-data";
import { DetailSave, SaveActionStatus } from "@/lib/save-types";

export function CardDetailClient({ save }: { save: DetailSave }) {
  const router = useRouter();
  const tag = tagById(save.intent_tag_id ?? "side-business");

  async function act(status: Extract<SaveActionStatus, "done" | "snoozed" | "archived">) {
    await fetch(`/api/saves/${save.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action_status: status }),
    });
    router.push("/digest");
    router.refresh();
  }

  return (
    <main className="app-stage">
      <section className="phone-shell">
        <div className="screen-pad flex flex-col">
          <header className="flex items-center justify-between">
            <button onClick={() => router.push("/digest")} className="btn-secondary min-h-11 px-4">
              Back
            </button>
            {save.is_starter && <span className="tag-chip">starter</span>}
          </header>

          <article className="flow-enter flex flex-1 flex-col justify-center py-8">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="tag-chip"
                style={{ "--tag-color": tag.color } as React.CSSProperties}
              >
                {tag.label}
              </span>
              <span className="tag-chip">{save.next_action_type ?? "next step"}</span>
            </div>

            <h1 className="mt-6 font-display text-[34px] font-extrabold leading-[1.05]">
              {save.next_action || "Still reading this one..."}
            </h1>

            {save.summary && <p className="mt-5 text-base leading-7 text-ink-soft">{save.summary}</p>}

            {save.source_url && (
              <a
                href={save.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex w-fit rounded-xl border border-mist-line bg-chip-bg px-4 py-3 font-mono text-[12px] text-teal-strong transition-colors hover:border-teal"
              >
                View original post
              </a>
            )}
          </article>

          <div className="grid gap-3">
            <button onClick={() => act("done")} className="btn-primary">
              Mark done
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => act("snoozed")} className="btn-secondary">
                Snooze
              </button>
              <button onClick={() => act("archived")} className="btn-secondary">
                Archive
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { tagById } from "@/lib/mock-data";
import { DetailSave, SaveActionStatus } from "@/lib/save-types";

export function CardDetailClient({ save, transcript, preview }: { save: DetailSave; transcript?: ReactNode; preview?: {
  onBack: () => void; onAct: (status: SaveActionStatus) => void; onRetry: () => Promise<void>;
  transcript?: ReactNode; error?: string; onRestore?: () => void;
} }) {
  const router = useRouter();
  const tag = tagById(save.intent_tag_id ?? "side-business");
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (save.status !== "processing" || preview) return;
    let ticks = 0;
    const timer = setInterval(() => {
      router.refresh();
      if (++ticks >= 100) clearInterval(timer);
    }, 3000);
    return () => clearInterval(timer);
  }, [save.status, router, preview]);

  async function retry() {
    setRetrying(true);
    setError(null);
    try {
      if (preview) { await preview.onRetry(); return; }
      const response = await fetch("/api/pipeline", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ save_id: save.id }),
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error ?? "Could not process this video.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process this video.");
    } finally {
      setRetrying(false);
      if (!preview) router.refresh();
    }
  }

  async function act(status: Extract<SaveActionStatus, "done" | "snoozed" | "archived">) {
    if (preview) { preview.onAct(status); return; }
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
            <button onClick={() => preview ? preview.onBack() : router.push("/digest")} className="btn-secondary min-h-11 px-4">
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
              {retrying ? "Transcribing and summarizing..."
                : save.status === "error" ? "This video couldn’t be processed."
                : save.next_action || "Transcribing and summarizing..."}
            </h1>

            {save.summary && <p className="mt-5 text-base leading-7 text-ink-soft">{save.summary}</p>}
            {save.status === "ready" && save.next_action && (
              <section className="mt-6 rounded-xl border border-mist-line bg-chip-bg p-5" aria-labelledby="suggested-actions-heading">
                <h2 id="suggested-actions-heading" className="font-bold text-teal-strong">Try one small step</h2>
                <p className="mt-1 text-sm text-ink-soft">AI suggestions · start with one; the rest can wait.</p>
                <ul className="mt-3 list-disc space-y-3 pl-5 text-base leading-7">
                  {(save.suggested_actions?.length ? save.suggested_actions : [save.next_action]).map((action, index) => <li key={index}>{action}</li>)}
                </ul>
              </section>
            )}
            {transcript ?? preview?.transcript}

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
            {(error || preview?.error) && <p role="alert" className="text-sm text-coral-ink">{error || preview?.error}</p>}
            {preview?.onRestore && <button onClick={preview.onRestore} className="btn-secondary">Return to queue</button>}
            {save.status !== "ready" && (
              <button onClick={retry} disabled={retrying} className="btn-primary">
                {retrying ? "Processing video..." : "Retry video processing"}
              </button>
            )}
            <button onClick={() => act("done")} disabled={save.status !== "ready" || retrying} className="btn-primary disabled:opacity-50">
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

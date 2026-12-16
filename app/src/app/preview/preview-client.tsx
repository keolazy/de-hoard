"use client";

import { buildInterestOverview } from "@/lib/video-insights";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { DigestClient } from "@/app/digest/digest-client";
import { CardDetailClient } from "@/app/digest/[id]/card-detail-client";
import type { DigestSave, SaveActionStatus } from "@/lib/save-types";
import type { VideoTranscript } from "@/lib/video-transcript";

type PreviewSave = DigestSave & { transcript?: VideoTranscript; error?: string };
const STORAGE_KEY = "de-hoard-local-preview-v1";
const CHANGE_EVENT = "de-hoard-preview-change";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}
function snapshot() { return localStorage.getItem(STORAGE_KEY) ?? "[]"; }

export function PreviewClient() {
  const router = useRouter();
  const stored = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const saves: PreviewSave[] = useMemo(() => {
    try {
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed.filter(save => save && typeof save.id === "string" && typeof save.status === "string") : [];
    } catch { return []; }
  }, [stored]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<SaveActionStatus>("pending");
  const [notice, setNotice] = useState<string | null>(null);
  const selected = saves.find(save => save.id === selectedId);

  function update(change: (current: PreviewSave[]) => PreviewSave[]) {
    let current: PreviewSave[] = [];
    try { current = JSON.parse(snapshot()); } catch { /* Start with an empty preview. */ }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(change(current)));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  async function add() {
    router.push("/onboarding");
  }

  function act(status: SaveActionStatus) {
    update(current => current.map(save => save.id === selectedId ? { ...save, action_status: status } : save));
    setSelectedId(null);
    setNotice(status === "done" ? "Done. One idea made real." : status === "snoozed" ? "Saved for later." : "Archived.");
  }

  const transcriptView = selected?.transcript && (
    <details className="mt-5 rounded-xl border border-mist-line bg-chip-bg p-4">
      <summary className="cursor-pointer text-sm font-bold">Read transcript · {Math.round(selected.transcript.durationSeconds)}s</summary>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink-soft">{selected.transcript.text}</p>
    </details>
  );

  return (
    <>
      <div className="mx-auto max-w-lg px-4 pt-5 text-center text-sm text-ink-soft">
        <p>Local preview · no sign-in · saves stay in this browser</p>
        <p className="mt-1 text-xs">Existing preview cards are viewable. New videos use your signed-in free trial.</p>
        <a href="/onboarding" className="mt-2 inline-block font-bold text-teal-strong underline">Sign in with Google · 3 free credits</a>
        {!selected && (
          <nav aria-label="Preview saves" className="mt-3 flex flex-wrap justify-center gap-2">
            {(["pending", "done", "snoozed", "archived"] as const).map(status => (
              <button key={status} onClick={() => { setFilter(status); setNotice(null); }}
                aria-pressed={filter === status} className={`tag-chip ${filter === status ? "border-teal font-bold" : ""}`}>
                {status === "pending" ? "Queue" : status === "done" ? "Done" : status === "snoozed" ? "Snoozed" : "Archived"}
                {` (${saves.filter(save => save.action_status === status).length})`}
              </button>
            ))}
          </nav>
        )}
        {notice && <p role="status" className="mt-3 text-teal-strong">{notice}</p>}
      </div>
      {selected ? (
        <CardDetailClient key={selected.id} save={selected} preview={{
          onBack: () => setSelectedId(null), onAct: act,
          onRetry: add, transcript: transcriptView, error: selected.error,
          onRestore: selected.action_status !== "pending" ? () => act("pending") : undefined,
        }} />
      ) : (
        <DigestClient interests={buildInterestOverview(saves)} initialSaves={saves.filter(save => save.action_status === filter)} userEmail={null}
          preview={{ onAdd: add, onOpen: setSelectedId,
            title: filter === "pending" ? "Your queue" : filter === "done" ? "Done" : filter === "snoozed" ? "Snoozed" : "Archived" }} />
      )}
    </>
  );
}

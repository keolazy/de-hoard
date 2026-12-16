"use client";

import { useId, useState } from "react";
import { ONBOARDING_DEMO_VIDEOS } from "@/lib/onboarding-demo";
import { tagById, type IntentTagId } from "@/lib/mock-data";
import { buildInterestOverview } from "@/lib/video-insights";

const overview = buildInterestOverview(ONBOARDING_DEMO_VIDEOS);
const shared = ONBOARDING_DEMO_VIDEOS.filter(video => video.interest_tag_ids?.includes("learning-skill") && video.interest_tag_ids.includes("creative-project"));

export function DemoPreview() {
  const [filter, setFilter] = useState<IntentTagId | "all" | "shared">("all");
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const [opened, setOpened] = useState<string | null>(null);
  const visible = filter === "all" ? ONBOARDING_DEMO_VIDEOS : filter === "shared" ? shared
    : ONBOARDING_DEMO_VIDEOS.filter(video => video.interest_tag_ids?.includes(filter));

  const shown = expanded ? visible : visible.slice(0, 4);
  function selectFilter(next: typeof filter) {
    setFilter(next);
    setOpened(null);
    setExpanded(false);
  }

  return (
    <section className="mt-5" aria-label="Interactive example with ten saved videos">
      <div className="rounded-xl border border-mist-line bg-chip-bg p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="tag-chip">example library</span>
          <span className="text-sm font-bold text-teal-strong">10 saved videos</span>
        </div>
        <p className="mt-3 text-sm leading-6 text-ink-soft">Fictional examples to explore. Your own results come from the videos you share.</p>
        <h2 className="mt-4 text-lg font-bold">See what connects your saves</h2>
        <p className="mt-1 text-sm leading-6 text-ink-soft">Tap an interest to see its videos. A video can touch more than one interest.</p>
        <div className="mt-4 space-y-3" role="group" aria-label="Filter example videos by interest">
          {overview.interests.map(({ id, count }) => {
            const tag = tagById(id);
            return <button key={id} type="button" aria-pressed={filter === id} onClick={() => selectFilter(filter === id ? "all" : id)}
              className={`w-full rounded-lg p-2 text-left transition-colors hover:bg-mist ${filter === id ? "bg-mist ring-1 ring-teal" : ""}`}>
              <span className="flex justify-between gap-3 text-sm"><span>{tag.label}</span><span className="shrink-0 font-bold">{count} of 10</span></span>
              <span aria-hidden="true" className="mt-2 block h-2 overflow-hidden rounded-full bg-mist-line"><span className="block h-full rounded-full" style={{ width: `${count * 10}%`, background: tag.color }} /></span>
            </button>;
          })}
        </div>
        <button type="button" aria-pressed={filter === "shared"} onClick={() => selectFilter(filter === "shared" ? "all" : "shared")}
          className={`mt-4 w-full rounded-xl border p-3 text-left text-sm leading-6 ${filter === "shared" ? "border-teal bg-sage" : "border-mist-line bg-surface"}`}>
          <strong className="block text-teal-strong">A shared thread: learning + creating</strong>
          {shared.length} of these saves connect both interests. Explore the overlap →
        </button>
      </div>

      <div className="mb-3 mt-6 flex items-center justify-between gap-3">
        <h2 className="font-bold" aria-live="polite">{filter === "all" ? "Your example saves" : filter === "shared" ? "Learning + creating" : tagById(filter).label} · {visible.length}</h2>
        {filter !== "all" && <button type="button" onClick={() => selectFilter("all")} className="shrink-0 text-sm font-bold text-teal-strong underline">Clear filter</button>}
      </div>
      <p className="mb-4 text-sm text-ink-soft">Open a video to see its summary and suggested steps.</p>
      <div id={listId} className="space-y-3">
        {shown.map(video => (
          <article key={video.id} className="queue-card overflow-hidden">
            <button type="button" aria-expanded={opened === video.id} aria-controls={`${video.id}-summary`} onClick={() => setOpened(opened === video.id ? null : video.id)} className="w-full p-4 text-left">
              <span className="flex items-center justify-between gap-3 text-xs text-ink-soft"><span>{video.source_platform === "instagram" ? "Instagram Reel" : "TikTok"} · example</span><span aria-hidden="true">{opened === video.id ? "−" : "+"}</span></span>
              <span className="mt-2 block text-base font-bold leading-6">{video.title}</span>
              <span className="mt-3 flex flex-wrap gap-2">{video.interest_tag_ids?.map(id => <span key={id} className="tag-chip" style={{ "--tag-color": tagById(id).color } as React.CSSProperties}>{tagById(id).label}</span>)}</span>
            </button>
            <div id={`${video.id}-summary`} hidden={opened !== video.id} className="border-t border-mist-line px-4 pb-5 pt-4">
              <h3 className="eyebrow text-teal-strong">example summary</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{video.summary}</p>
              <h3 className="mt-4 font-bold text-teal-strong">Try one small step</h3>
              <p className="mt-1 text-xs text-ink-soft">Example AI-style suggestions · choose one to begin.</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">{video.suggested_actions.map(action => <li key={action}>{action}</li>)}</ul>
            </div>
          </article>
        ))}
      </div>
      {visible.length > 4 && (
        <div className="mt-4 text-center">
          <p className="mb-3 text-xs text-ink-soft" aria-live="polite">Showing {shown.length} of {visible.length} videos</p>
          <button type="button" className="btn-secondary w-full" aria-expanded={expanded} aria-controls={listId}
            onClick={() => { setExpanded(!expanded); if (expanded) setOpened(null); }}>
            {expanded ? "Show less" : `Expand · ${visible.length - 4} more ${visible.length - 4 === 1 ? "video" : "videos"}`}
          </button>
        </div>
      )}
      <p className="mt-5 text-xs leading-5 text-ink-soft">Demo only. Exploring these examples uses no credits and adds nothing to your account. Your free trial includes 3 lifetime video credits.</p>
    </section>
  );
}

"use client";

// In-memory stand-in for Supabase while Day 1 (docs/tasks.md) isn't wired
// up yet. Same shape as the `saves` table so every screen built against
// this can point at real queries later with minimal changes. State resets
// on refresh -- that's fine, it's just for feel.
import { createContext, useContext, useState, ReactNode } from "react";
import { MOCK_SAVES, Save, ActionStatus, IntentTagId } from "./mock-data";

interface MockStore {
  saves: Save[];
  addPastedLink: (url: string, intentTagId?: IntentTagId) => string;
  setStatus: (id: string, status: ActionStatus) => void;
  snooze: (id: string) => void;
}

const MockStoreContext = createContext<MockStore | null>(null);

export function MockStoreProvider({ children }: { children: ReactNode }) {
  const [saves, setSaves] = useState<Save[]>(MOCK_SAVES);

  function addPastedLink(url: string) {
    const id = `s-${Date.now()}`;
    const platform = url.includes("instagram") ? "instagram" : "tiktok";
    const newSave: Save = {
      id,
      source_platform: platform,
      source_url: url,
      intent_tag_id: "side-business",
      summary: "",
      next_action: "",
      next_action_type: "consume",
      action_status: "pending",
      is_starter: false,
      created_at: new Date().toISOString(),
    };
    setSaves((prev) => [newSave, ...prev]);

    // Simulate the AI pipeline (Day 3) turning "processing" into a real
    // card after a couple seconds, so the paste-a-link flow feels alive.
    setTimeout(() => {
      setSaves((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                summary: "Just pasted -- once the AI pipeline (Day 3) is live, this fills in automatically.",
                next_action: "For now: open the link and jot down the one thing worth doing about it.",
                next_action_type: "decide",
              }
            : s
        )
      );
    }, 1800);

    return id;
  }

  function setStatus(id: string, status: ActionStatus) {
    setSaves((prev) => prev.map((s) => (s.id === id ? { ...s, action_status: status } : s)));
  }

  function snooze(id: string) {
    setStatus(id, "snoozed");
  }

  return (
    <MockStoreContext.Provider value={{ saves, addPastedLink, setStatus, snooze }}>
      {children}
    </MockStoreContext.Provider>
  );
}

export function useMockStore() {
  const ctx = useContext(MockStoreContext);
  if (!ctx) throw new Error("useMockStore must be used inside MockStoreProvider");
  return ctx;
}

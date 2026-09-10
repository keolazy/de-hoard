import { IntentTagId, NextActionType } from "@/lib/mock-data";

export type SaveActionStatus = "pending" | "done" | "snoozed" | "archived";

export interface DigestSave {
  id: string;
  source_platform: "tiktok" | "instagram";
  source_url: string | null;
  intent_tag_id: IntentTagId | null;
  summary: string | null;
  next_action: string | null;
  next_action_type: NextActionType | null;
  action_status: SaveActionStatus;
  is_starter: boolean;
  created_at: string;
}

export type DetailSave = Omit<DigestSave, "source_platform" | "created_at">;

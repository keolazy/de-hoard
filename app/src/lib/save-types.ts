import { IntentTagId, NextActionType } from "@/lib/mock-data";

export type SaveActionStatus = "pending" | "done" | "snoozed" | "archived";

export interface DigestSave {
  suggested_actions?: string[];
  interest_tag_ids?: IntentTagId[];
  id: string;
  status: "processing" | "ready" | "error";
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

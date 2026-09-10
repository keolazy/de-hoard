const INTENT_TAGS = [
  "side-business",
  "health-fitness",
  "creative-project",
  "learning-skill",
  "home-life",
] as const;

const ACTION_TYPES = ["consume", "create", "share", "decide", "reflect"] as const;

export type PipelineResult = {
  summary: string;
  intent_tag_id: (typeof INTENT_TAGS)[number];
  next_action: string;
  next_action_type: (typeof ACTION_TYPES)[number];
};

function extractJsonObject(raw: string) {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);

  return trimmed;
}

export function parsePipelineResult(raw: string): PipelineResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(extractJsonObject(raw));
  } catch {
    throw new Error("Claude response was not a valid JSON object");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Claude response was not a valid JSON object");
  }

  const result = parsed as Record<string, unknown>;
  if (!INTENT_TAGS.includes(result.intent_tag_id as PipelineResult["intent_tag_id"])) {
    throw new Error(`unexpected intent_tag_id: ${String(result.intent_tag_id)}`);
  }
  if (!ACTION_TYPES.includes(result.next_action_type as PipelineResult["next_action_type"])) {
    throw new Error(`unexpected next_action_type: ${String(result.next_action_type)}`);
  }
  if (
    typeof result.summary !== "string" ||
    typeof result.next_action !== "string" ||
    !result.summary.trim() ||
    !result.next_action.trim()
  ) {
    throw new Error("Claude response was missing required text fields");
  }

  return {
    summary: result.summary,
    intent_tag_id: result.intent_tag_id as PipelineResult["intent_tag_id"],
    next_action: result.next_action,
    next_action_type: result.next_action_type as PipelineResult["next_action_type"],
  };
}

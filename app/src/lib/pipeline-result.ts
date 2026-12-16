export const INTENT_TAGS = [
  "side-business",
  "health-fitness",
  "creative-project",
  "learning-skill",
  "home-life",
] as const;

const ACTION_TYPES = ["consume", "create", "share", "decide", "reflect"] as const;

export type PipelineResult = {
  suggested_actions?: string[];
  interest_tag_ids?: (typeof INTENT_TAGS)[number][];
  summary: string;
  intent_tag_id: (typeof INTENT_TAGS)[number];
  next_action: string;
  next_action_type: (typeof ACTION_TYPES)[number];
};

type VideoInsights = Pick<PipelineResult, 'suggested_actions' | 'interest_tag_ids'>;
export function parseVideoInsights(value: Record<string, unknown>): VideoInsights {
  const result: VideoInsights = {};
  if (value.suggested_actions !== undefined) {
    if (!Array.isArray(value.suggested_actions) || value.suggested_actions.length < 2 || value.suggested_actions.length > 3 || value.suggested_actions.some(a => typeof a !== 'string' || !a.trim() || a.length > 400)) throw new Error('Invalid suggested actions');
    result.suggested_actions = value.suggested_actions.map(a => a.trim());
    if (new Set(result.suggested_actions).size !== result.suggested_actions.length) throw new Error('Duplicate suggested actions');
  }
  if (value.interest_tag_ids !== undefined) {
    if (!Array.isArray(value.interest_tag_ids) || value.interest_tag_ids.length < 1 || value.interest_tag_ids.length > 3 || value.interest_tag_ids.some(id => !INTENT_TAGS.includes(id))) throw new Error('Invalid interest tags');
    result.interest_tag_ids = [...new Set(value.interest_tag_ids)] as NonNullable<VideoInsights['interest_tag_ids']>;
  }
  return result;
}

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

  const insights = parseVideoInsights(result);
  if (insights.interest_tag_ids && !insights.interest_tag_ids.includes(result.intent_tag_id as PipelineResult["intent_tag_id"])) {
    throw new Error("Interest tags must include the primary intent");
  }
  return {
    ...insights,
    summary: result.summary,
    intent_tag_id: result.intent_tag_id as PipelineResult["intent_tag_id"],
    next_action: result.next_action,
    next_action_type: result.next_action_type as PipelineResult["next_action_type"],
  };
}

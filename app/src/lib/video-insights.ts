import { INTENT_TAGS, parseVideoInsights } from './pipeline-result.ts';
import type { PipelineResult } from './pipeline-result.ts';
export type VideoInsights = Pick<PipelineResult, 'suggested_actions' | 'interest_tag_ids'>;
export function readVideoInsights(raw: string | null | undefined): VideoInsights {
  if (!raw || raw.length > 100000) return {};
  try {
    const value = JSON.parse(raw);
    if (value.schemaVersion !== 1 || value.kind !== 'video_transcript' || !value.insights || typeof value.insights !== 'object') return {};
    return parseVideoInsights(value.insights);
  } catch { return {}; }
}
type InterestSave = { status: string; is_starter: boolean; source_url: string | null; intent_tag_id: string | null; interest_tag_ids?: string[] };
export function buildInterestOverview(saves: InterestSave[]) {
  const counts = new Map<string,number>();
  const seen = new Set<string>();
  let total = 0;
  for (const save of saves) {
    if (save.status !== 'ready' || save.is_starter || !save.source_url || seen.has(save.source_url)) continue;
    const tags = [...new Set([save.intent_tag_id, ...(save.interest_tag_ids ?? [])])].filter((id): id is typeof INTENT_TAGS[number] => INTENT_TAGS.includes(id as typeof INTENT_TAGS[number]));
    if (!tags.length) continue;
    seen.add(save.source_url); total++;
    for (const id of tags) counts.set(id,(counts.get(id) ?? 0)+1);
  }
  return {total,interests: [...counts].map(([id,count])=>({id:id as typeof INTENT_TAGS[number],count})).sort((a,b)=>b.count-a.count || a.id.localeCompare(b.id))};
}
export type InterestOverview = ReturnType<typeof buildInterestOverview>;

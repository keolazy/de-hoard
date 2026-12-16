import type { PipelineResult } from "./pipeline-result.ts";
import { parseSaveUrl } from "./save-intake.ts";
import { readCachedTranscript, transcriptPrompt } from "./video-transcript.ts";
import type { VideoTranscript } from "./video-transcript.ts";

export type SavePatch = Partial<Omit<PipelineResult, "suggested_actions" | "interest_tag_ids">> & {
  raw_text?: string;
  status?: "ready" | "error";
  processed_at?: string;
};

export async function processVideoSave(
  save: { source_url: string; raw_text: string | null },
  dependencies: {
    transcribe: (url: string) => Promise<VideoTranscript>;
    summarize: (text: string) => Promise<PipelineResult>;
    write: (patch: SavePatch) => Promise<void>;
    beforeSummarize?: () => Promise<void>;
  },
): Promise<PipelineResult> {
  try {
    const { source_url } = parseSaveUrl(save.source_url);
    let transcript = readCachedTranscript(save.raw_text, source_url);
    if (!transcript) {
      transcript = await dependencies.transcribe(source_url);
      // Keep provenance in the existing text column; legacy captions are never mistaken for speech.
      await dependencies.write({ raw_text: JSON.stringify(transcript) });
    }
    await dependencies.beforeSummarize?.();
    const result = await dependencies.summarize(transcriptPrompt(transcript));
    const { suggested_actions, interest_tag_ids, ...columns } = result;
    await dependencies.write({ ...columns,
      ...(suggested_actions || interest_tag_ids ? { raw_text: JSON.stringify({ ...transcript, insights: { suggested_actions, interest_tag_ids } }) } : {}),
      status: "ready", processed_at: new Date().toISOString() });
    return result;
  } catch (error) {
    try {
      await dependencies.write({ status: "error", processed_at: new Date().toISOString() });
    } catch {
      // Preserve the original failure if storage itself is unavailable.
    }
    throw error;
  }
}

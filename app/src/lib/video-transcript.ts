export interface VideoTranscript {
  schemaVersion: 1;
  kind: "video_transcript";
  text: string;
  language: string;
  durationSeconds: number;
  segments: { startSeconds: number; endSeconds: number; text: string }[];
  source: { url: string; creator: string; title: string; description: string };
}

export function parseVideoTranscript(value: unknown, sourceUrl: string): VideoTranscript {
  const invalid = () => new Error("Video worker returned an invalid transcript.");
  if (!value || typeof value !== "object") throw invalid();
  const data = value as VideoTranscript;
  if (data.schemaVersion !== 1 || data.kind !== "video_transcript" ||
    typeof data.text !== "string" || !data.text.trim() || data.text.length > 20000 ||
    typeof data.language !== "string" || data.language.length > 20 || !Number.isFinite(data.durationSeconds) ||
    data.durationSeconds <= 0 || data.durationSeconds > 180 ||
    !data.source || data.source.url !== sourceUrl ||
    typeof data.source.creator !== "string" || data.source.creator.length > 200 ||
    typeof data.source.title !== "string" || data.source.title.length > 500 ||
    typeof data.source.description !== "string" || data.source.description.length > 2000 ||
    !Array.isArray(data.segments) || !data.segments.length || data.segments.length > 1000) throw invalid();
  for (const segment of data.segments) {
    if (!segment || typeof segment.text !== "string" || !segment.text.trim() ||
      !Number.isFinite(segment.startSeconds) || !Number.isFinite(segment.endSeconds) ||
      segment.startSeconds < 0 || segment.endSeconds <= segment.startSeconds ||
      segment.endSeconds > data.durationSeconds + 0.1) throw invalid();
  }
  return data;
}

export function readCachedTranscript(raw: string | null, url: string): VideoTranscript | null {
  if (!raw || raw.length > 100000) return null;
  try { return parseVideoTranscript(JSON.parse(raw ?? ""), url); }
  catch { return null; }
}

export function transcriptPrompt(transcript: VideoTranscript): string {
  return JSON.stringify({
    source: transcript.source,
    transcript: transcript.text,
  });
}

interface WorkerOptions {
  workerUrl?: string;
  token?: string;
  fetch?: typeof globalThis.fetch;
}

export async function fetchVideoTranscript(url: string, options: WorkerOptions = {}): Promise<VideoTranscript> {
  const configuredUrl = (options.workerUrl ?? process.env.VIDEO_WORKER_URL) ||
    (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8765" : "");
  if (!configuredUrl) throw new Error("Video processing is not configured. Set VIDEO_WORKER_URL on the server.");
  const endpoint = new URL(configuredUrl);
  const token = options.token ?? process.env.VIDEO_WORKER_TOKEN;
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname);
  if ((!local && endpoint.protocol !== "https:") ||
    !["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password) {
    throw new Error("Remote video workers require HTTPS without URL credentials.");
  }
  if (!local && !token) throw new Error("Remote video workers require a server-only VIDEO_WORKER_TOKEN.");
  endpoint.pathname = "/transcribe";
  endpoint.search = "";
  endpoint.hash = "";
  let response: Response;
  try {
    response = await (options.fetch ?? globalThis.fetch)(endpoint, {
      method: "POST", redirect: "error", cache: "no-store",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ url }), signal: AbortSignal.timeout(245000),
    });
  } catch {
    throw new Error("Video worker is unavailable or timed out. Start the video worker and try again.");
  }
  let body;
  try { body = await response.json(); }
  catch { throw new Error("Video worker request failed. Please try again."); }
  if (!response.ok) {
    throw new Error(typeof body?.error === "string" ? body.error.slice(0, 300) : "Video worker request failed.");
  }
  return parseVideoTranscript(body, url);
}

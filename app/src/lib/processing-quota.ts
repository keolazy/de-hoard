export interface QuotaClient {
  rpc(name: string, args: Record<string, unknown>): PromiseLike<{
    data: unknown; error: { message: string; code?: string } | null;
  }>;
}
export interface FreeProcessingStatus {
  eligible: boolean; enabled: boolean; remaining: number; message: string; code?: string;
}
export class ProcessingLimitError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 503, code = "quota_unavailable") {
    super(message); this.status = status; this.code = code;
  }
}

async function quotaRpc(client: QuotaClient, name: string, args: Record<string, unknown>) {
  const { data, error } = await client.rpc(name, args);
  if (error || !data || typeof data !== "object" || !("ok" in data)) {
    throw new ProcessingLimitError("Video processing is unavailable while usage limits are configured.");
  }
  const result = data as Record<string, unknown>;
  if (result.ok !== true) {
    throw new ProcessingLimitError(
      typeof result.message === "string" ? result.message : "Video processing is unavailable.",
      [400, 403, 404, 409, 429, 503].includes(Number(result.status)) ? Number(result.status) : 503,
      typeof result.code === "string" ? result.code : "quota_unavailable",
    );
  }
  return result;
}

export async function freeProcessingStatus(client: QuotaClient, userId: string): Promise<FreeProcessingStatus> {
  try {
    const data = await quotaRpc(client, "free_processing_status", { p_user_id: userId });
    if (!Number.isInteger(data.remaining) || Number(data.remaining) < 0 || Number(data.remaining) > 3 || typeof data.enabled !== "boolean") {
      throw new ProcessingLimitError("Processing limits are unavailable.");
    }
    return { eligible: true, enabled: data.enabled, remaining: Number(data.remaining),
      message: data.enabled ? "" : "Video processing is temporarily paused." };
  } catch (error) {
    return { eligible: false, enabled: false, remaining: 0,
      code: error instanceof ProcessingLimitError ? error.code : "quota_unavailable",
      message: error instanceof Error ? error.message : "Processing limits are unavailable." };
  }
}

export async function reserveProcessing(client: QuotaClient, userId: string, saveId: string) {
  const data = await quotaRpc(client, "begin_free_processing", { p_user_id: userId, p_save_id: saveId });
  if (data.already_ready === true) return { alreadyReady: true as const };
  if (typeof data.attempt_id !== "string" || typeof data.lease_started_at !== "string") {
    throw new ProcessingLimitError("Processing limits returned an invalid reservation.");
  }
  return { alreadyReady: false as const, attemptId: data.attempt_id, startedAt: data.lease_started_at };
}

export async function chargeSummary(client: QuotaClient, userId: string, attemptId: string) {
  return quotaRpc(client, "charge_free_summary", { p_user_id: userId, p_attempt_id: attemptId });
}

export async function finishProcessing(client: QuotaClient, userId: string, attemptId: string, succeeded: boolean) {
  return quotaRpc(client, "finish_free_processing", { p_user_id: userId, p_attempt_id: attemptId, p_succeeded: succeeded });
}

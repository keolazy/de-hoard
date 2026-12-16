import { NextRequest, NextResponse } from "next/server";
import { processVideoSave } from "@/lib/process-video-save";
import { reserveProcessing, chargeSummary, finishProcessing, ProcessingLimitError } from "@/lib/processing-quota";
import { summarizeVideo, summarizeVideoWithCodex } from "@/lib/summarize-video";
import { fetchVideoTranscript } from "@/lib/video-transcript";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const userClient = await createClient();
  const { data } = await userClient.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) {
    return NextResponse.json({ error: "Sign in before processing a save." }, { status: 401 });
  }

  let saveId: string;
  try {
    const body = await req.json();
    if (typeof body?.save_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.save_id)) {
      throw new Error("Invalid save ID");
    }
    saveId = body.save_id;
  } catch {
    return NextResponse.json({ error: "A valid save_id is required." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data: save, error: fetchError } = await supabase.from("saves")
    .select("id, source_url, raw_text, status, is_starter")
    .eq("id", saveId).eq("user_id", userId).single();
  if (fetchError || !save) return NextResponse.json({ error: "Save not found." }, { status: 404 });
  if (save.status === "ready") return NextResponse.json({ ok: true });
  if (!save.source_url || save.is_starter) {
    return NextResponse.json({ error: "This save has no video URL." }, { status: 400 });
  }

  // Fail before reserving/charging a credit when deployment setup is incomplete.
  if (process.env.NODE_ENV === "production" &&
    (!process.env.OPENAI_API_KEY || !process.env.VIDEO_WORKER_URL || !process.env.VIDEO_WORKER_TOKEN)) {
    await supabase.from("saves").update({ status: "error" })
      .eq("id", saveId).eq("user_id", userId).is("processed_at", null);
    return NextResponse.json({ error: "Video processing is temporarily unavailable. Please try again later." }, { status: 503 });
  }

  let lease;
  try {
    lease = await reserveProcessing(supabase, userId, saveId);
  } catch (error) {
    // Only mark an unclaimed new save as failed; never overwrite someone’s active lease.
    await supabase.from("saves").update({ status: "error" })
      .eq("id", saveId).eq("user_id", userId).is("processed_at", null);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Processing is unavailable." },
      { status: error instanceof ProcessingLimitError ? error.status : 503 });
  }
  if (lease.alreadyReady) return NextResponse.json({ ok: true });
  let succeeded = false;

  try {
    await processVideoSave(save, {
      transcribe: fetchVideoTranscript,
      summarize: process.env.NODE_ENV === "development" ? summarizeVideoWithCodex : summarizeVideo,
      beforeSummarize: async () => { await chargeSummary(supabase, userId, lease.attemptId); },
      write: async (patch) => {
        const { data, error } = await supabase.from("saves").update(patch)
          .eq("id", saveId).eq("user_id", userId).eq("processed_at", lease.startedAt).select("id").maybeSingle();
        if (error || !data) throw new Error("Could not save video processing results. Please retry.");
      },
    });
    succeeded = true;
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Provider API errors can include request details; expose only app/worker errors.
    const message = error instanceof ProcessingLimitError ? error.message : error instanceof Error && !('status' in error)
      ? error.message : "AI summarization failed. Your transcript is saved; please retry.";
    return NextResponse.json({ error: message }, { status: error instanceof ProcessingLimitError ? error.status : 502 });
  } finally {
    try { await finishProcessing(supabase, userId, lease.attemptId, succeeded); }
    catch { console.error("Could not finalize processing quota reservation"); }
  }
}

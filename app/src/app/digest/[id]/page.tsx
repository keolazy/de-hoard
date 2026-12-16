import { readVideoInsights } from "@/lib/video-insights";
import { readCachedTranscript } from "@/lib/video-transcript";
import { notFound, redirect } from "next/navigation";
import { CardDetailClient } from "@/app/digest/[id]/card-detail-client";
import { DetailSave } from "@/lib/save-types";
import { createClient } from "@/lib/supabase/server";

export default async function CardDetail({ params }: PageProps<"/digest/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    redirect("/onboarding");
  }

  const { data: save, error } = await supabase
    .from("saves")
    .select(
      "id, status, source_url, intent_tag_id, summary, next_action, next_action_type, action_status, is_starter, raw_text"
    )
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (error || !save) {
    notFound();
  }

  const { raw_text, ...card } = save;
  const transcript = save.source_url ? readCachedTranscript(raw_text, save.source_url) : null;
  return <CardDetailClient save={{ ...card, ...readVideoInsights(raw_text) } as DetailSave}
    transcript={transcript && (
      <details className="mt-5 rounded-xl border border-mist-line bg-chip-bg p-4">
        <summary className="cursor-pointer text-sm font-bold">Read transcript · {Math.round(transcript.durationSeconds)}s</summary>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink-soft">{transcript.text}</p>
      </details>
    )} />;
}

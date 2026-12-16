import { buildInterestOverview, readVideoInsights } from "@/lib/video-insights";
import { redirect } from "next/navigation";
import { DigestClient } from "@/app/digest/digest-client";
import { DigestSave } from "@/lib/save-types";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { freeProcessingStatus } from "@/lib/processing-quota";

export default async function Digest() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    redirect("/onboarding");
  }

  const { data: saves, error } = await supabase
    .from("saves")
    .select(
      "id, status, source_platform, source_url, intent_tag_id, summary, next_action, next_action_type, action_status, is_starter, created_at, raw_text"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const processedSaves = (saves ?? []).map(({ raw_text, ...save }) => ({ ...save, ...readVideoInsights(raw_text) })) as DigestSave[];
  return (
    <DigestClient
      initialSaves={processedSaves.filter(save => save.action_status === "pending")}
      interests={buildInterestOverview(processedSaves)}
      userEmail={data.claims.email ?? null}
      trial={await freeProcessingStatus(createAdminClient(), userId)}
    />
  );
}

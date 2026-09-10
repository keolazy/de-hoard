import { redirect } from "next/navigation";
import { DigestClient } from "@/app/digest/digest-client";
import { DigestSave } from "@/lib/save-types";
import { createClient } from "@/lib/supabase/server";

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
      "id, source_platform, source_url, intent_tag_id, summary, next_action, next_action_type, action_status, is_starter, created_at"
    )
    .eq("user_id", userId)
    .eq("action_status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (
    <DigestClient
      initialSaves={(saves ?? []) as DigestSave[]}
      userEmail={data.claims.email ?? null}
    />
  );
}

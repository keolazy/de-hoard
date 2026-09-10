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
      "id, source_url, intent_tag_id, summary, next_action, next_action_type, action_status, is_starter"
    )
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (error || !save) {
    notFound();
  }

  return <CardDetailClient save={save as DetailSave} />;
}

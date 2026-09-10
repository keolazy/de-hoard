import { NextRequest, NextResponse } from "next/server";
import { parseSaveUrl } from "@/lib/save-intake";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    return NextResponse.json({ error: "Sign in before adding a save." }, { status: 401 });
  }

  try {
    const { url } = await req.json();
    const parsed = parseSaveUrl(String(url ?? ""));

    const { data, error } = await supabase
      .from("saves")
      .insert({
        user_id: userId,
        source_platform: parsed.source_platform,
        source_url: parsed.source_url,
        status: "processing",
      })
      .select("id")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({ save_id: data.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not add save." },
      { status: 400 }
    );
  }
}

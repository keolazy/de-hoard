import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ACTION_STATUSES = ["done", "snoozed", "archived"] as const;

export async function PATCH(req: NextRequest, { params }: RouteContext<"/api/saves/[id]">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    return NextResponse.json({ error: "Sign in before updating a save." }, { status: 401 });
  }

  const body = await req.json();
  const actionStatus = body.action_status;

  if (!ACTION_STATUSES.includes(actionStatus)) {
    return NextResponse.json({ error: "Unsupported save status." }, { status: 400 });
  }

  const snoozedUntil =
    actionStatus === "snoozed" ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null;

  const { error } = await supabase
    .from("saves")
    .update({
      action_status: actionStatus,
      snoozed_until: snoozedUntil,
    })
    .eq("id", (await params).id)
    .eq("user_id", userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

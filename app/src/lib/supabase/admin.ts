// Service-role Supabase client -- bypasses RLS. Server-only (route handlers,
// never a Client Component). Used by the AI pipeline to write `saves` results
// back regardless of which user is "logged in" to the request.
import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

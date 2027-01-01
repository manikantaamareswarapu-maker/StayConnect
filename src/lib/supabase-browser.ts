import type { SupabaseClient } from "@supabase/supabase-js";

// This release is deliberately disconnected from the production backend.
// Preserve all operational workflows on feature/mvp-ui for private testing.
export const supabaseConfigured: boolean = false;
export function getSupabase(): SupabaseClient | null {
  return null;
}

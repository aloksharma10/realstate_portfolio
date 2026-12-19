import "server-only"

import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env"

/**
 * Cookie-less anon client for public website reads. Because it touches no request data it can run
 * inside 'use cache' functions, which keeps public pages static and fast. RLS limits it to published
 * content. Create it inside each cached function — a client instance cannot cross the cache boundary.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // A null token means "no session": requests go out as anon. It also stops supabase-js from building
    // its auth client, whose timer-driven init calls Date.now() outside the cache scope and breaks
    // runtime prerendering under Cache Components.
    accessToken: async () => null,
  })
}

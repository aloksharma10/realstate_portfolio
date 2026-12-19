import "server-only"

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { io } from "next/cache"
import type { Database } from "@/types/database"
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env"

/**
 * Cookie-session client for the admin area and server actions. Acts as the signed-in user, so RLS
 * decides what it may read and write. Never use it inside 'use cache' (cookies are request data).
 */
export async function createClient() {
  const cookieStore = await cookies()
  // Supabase Auth reads the clock (Date.now) while loading the session. With partial prefetching,
  // cookies() can resolve during a runtime prerender, where that read is an error. io() ends the
  // prerender here; in real requests and server actions it resolves immediately.
  await io()
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options)
        } catch {
          // Called from a Server Component render, where cookies are read-only. Safe to ignore:
          // src/proxy.ts refreshes the session cookie on every /admin request.
        }
      },
    },
  })
}

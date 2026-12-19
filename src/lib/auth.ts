import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

/**
 * The signed-in user and whether they are on the admin allowlist (public.admin_users).
 * getUser() verifies the session with Supabase Auth rather than trusting the cookie.
 * Wrapped in cache() so a page and its components share one check per request.
 */
export const getSession = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, isAdmin: false } as const

  const { data } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle()
  return { supabase, user, isAdmin: Boolean(data) } as const
})

/**
 * Call at the top of EVERY admin page and server action. Layouts alone are not enough: they do not
 * re-render on client navigation, and server actions can be invoked directly. RLS is the backstop.
 */
export async function requireAdmin() {
  const session = await getSession()
  if (!session.user) redirect("/admin/login")
  if (!session.isAdmin) redirect("/admin/login?error=not_authorised")
  return { supabase: session.supabase, user: session.user }
}

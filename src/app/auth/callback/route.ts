import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * Password-reset links land here with a one-time `code`. Exchanging it signs the user in (sets the
 * session cookie); they are then sent to choose a new password. `next` is restricted to /admin paths
 * so this can never be used as an open redirect.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/admin/reset-password"
  const safeNext = next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin"

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`)
  }
  return NextResponse.redirect(`${origin}/admin/login?error=link_expired`)
}

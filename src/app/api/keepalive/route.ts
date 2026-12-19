import type { NextRequest } from "next/server"
import { createPublicClient } from "@/lib/supabase/public"

/**
 * Daily Vercel Cron (vercel.json) — one tiny query so a Supabase free-tier project is never paused
 * for inactivity while public pages are being served from cache. Protected by CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  // Auth check first and outside any try: reading the header is what makes this route dynamic.
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 })
  }
  const { error } = await createPublicClient().from("site_settings").select("company_name").limit(1)
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}

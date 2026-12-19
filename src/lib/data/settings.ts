import "server-only"

import { cacheLife, cacheTag } from "next/cache"
import { createPublicClient } from "@/lib/supabase/public"
import { parsePageContent, parseSocialLinks } from "@/lib/validations/settings"
import type { SiteSettings } from "@/types"

const FALLBACK: SiteSettings = {
  company_name: "Parmar Properties",
  logo_path: null,
  phone: null,
  whatsapp_number: null,
  email: null,
  address: null,
  office_maps_url: null,
  about_description: null,
  hero_heading: null,
  hero_description: null,
  hero_image_path: null,
  about_image_path: null,
  social_links: {},
  page_content: parsePageContent({}),
  updated_at: "1970-01-01T00:00:00.000Z",
}

/** Company details and homepage content. Cached; the settings action refreshes it with updateTag("settings"). */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache"
  cacheLife("days")
  cacheTag("settings")

  const { data, error } = await createPublicClient().from("site_settings").select("*").maybeSingle()
  if (error) throw new Error(`Could not load site settings: ${error.message}`)
  if (!data) return FALLBACK
  const { id: _id, ...rest } = data
  void _id
  return { ...rest, page_content: parsePageContent(data.page_content), social_links: parseSocialLinks(data.social_links) }
}

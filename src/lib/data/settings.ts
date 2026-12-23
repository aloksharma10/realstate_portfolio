import "server-only"

import { cacheLife, cacheTag } from "next/cache"
import { SITE, SITES, type SiteKey } from "@/lib/site"
import { createPublicClient } from "@/lib/supabase/public"
import { fillCompany } from "@/lib/validations/content"
import { parsePageContent, parseSocialLinks } from "@/lib/validations/settings"
import type { SiteSettings, SiteSettingsRow } from "@/types"

export const EMPTY_SETTINGS: SiteSettings = {
  company_name: "",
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

export function toSiteSettings({ id: _id, ...row }: SiteSettingsRow): SiteSettings {
  void _id
  return { ...row, page_content: parsePageContent(row.page_content), social_links: parseSocialLinks(row.social_links) }
}

/**
 * Company details and homepage content of one website (this deployment's, unless told otherwise).
 * Cached; the settings action refreshes it with updateTag("settings").
 */
export async function getSiteSettings(site: SiteKey = SITE): Promise<SiteSettings> {
  "use cache"
  cacheLife("content")
  cacheTag("settings")

  const { data, error } = await createPublicClient().from("site_settings").select("*").eq("id", site).maybeSingle()
  if (error) {
    // 22P02: site_settings.id is still the old boolean, so 'main' is not a valid value for it.
    const hint = error.code === "22P02" ? " The database is missing a migration: run `pnpm exec supabase db push`." : ""
    throw new Error(`Could not load site settings: ${error.message}.${hint}`)
  }
  const settings = data ? toSiteSettings(data) : { ...EMPTY_SETTINGS, company_name: SITES[site].name }
  return fillCompany(settings, settings.company_name)
}

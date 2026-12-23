/*
 * One codebase, two websites. NEXT_PUBLIC_SITE picks which one a deployment is; leaving it unset gives the
 * original site. Both use the same database, so listings, enquiries and the admin login are shared, while each
 * site has its own company details (Admin → Settings) and its own layout.
 *
 * To give a site the other look, change its `layout` here. To add a site, add a key here and to the two CHECK
 * constraints in supabase/migrations/20261222000001_second_site.sql (in a new migration).
 */
export const SITES = {
  main: { layout: "classic", name: "Parmar Properties" },
  // `name` is only a stand-in until the company details are saved in Admin → Settings (and on the 404 page title).
  second: { layout: "modern", name: "Property Listings" },
} as const satisfies Record<string, { layout: "classic" | "modern"; name: string }>

export type SiteKey = keyof typeof SITES
export const SITE_KEYS = Object.keys(SITES) as [SiteKey, ...SiteKey[]]

export function resolveSite(value: string | undefined): SiteKey {
  const key = value?.trim() || "main"
  // Fail the build rather than quietly publishing the wrong company's website.
  if (!Object.hasOwn(SITES, key)) throw new Error(`NEXT_PUBLIC_SITE must be one of: ${SITE_KEYS.join(", ")} (got "${key}")`)
  return key as SiteKey
}

/** The website this deployment is. Fixed at build time. */
export const SITE = resolveSite(process.env.NEXT_PUBLIC_SITE)
export const LAYOUT: "classic" | "modern" = SITES[SITE].layout
export const IS_MODERN = LAYOUT === "modern"

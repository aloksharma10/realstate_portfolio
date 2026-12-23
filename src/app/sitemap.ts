import type { MetadataRoute } from "next"
import { cacheLife, cacheTag } from "next/cache"
import { getPublishedSlugs } from "@/lib/data/properties"
import { getSiteSettings } from "@/lib/data/settings"
import { absoluteUrl } from "@/lib/seo"
import { IS_MODERN } from "@/lib/site"
import { guidePath } from "@/lib/validations/content"

/** Static pages plus every published property. Cached; refreshed whenever a listing or a guide changes. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache"
  cacheLife("content")
  cacheTag("properties", "settings")

  const [properties, settings] = await Promise.all([getPublishedSlugs(), getSiteSettings()])
  const { show, guides } = settings.page_content.modern
  const latest = properties[0]?.updated_at
  return [
    { url: absoluteUrl("/"), lastModified: latest, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/properties"), lastModified: latest, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.5 },
    ...(IS_MODERN && show.guides && guides.length ? ["/guides", ...guides.map((g) => guidePath(g.slug))] : []).map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...properties.map((p) => ({
      url: absoluteUrl(`/properties/${p.slug}`),
      lastModified: p.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]
}

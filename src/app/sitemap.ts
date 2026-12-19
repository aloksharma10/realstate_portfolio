import type { MetadataRoute } from "next"
import { cacheLife, cacheTag } from "next/cache"
import { getPublishedSlugs } from "@/lib/data/properties"
import { absoluteUrl } from "@/lib/seo"

/** Static pages plus every published property. Cached; refreshed whenever a listing changes. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache"
  cacheLife("days")
  cacheTag("properties")

  const properties = await getPublishedSlugs()
  const latest = properties[0]?.updated_at
  return [
    { url: absoluteUrl("/"), lastModified: latest, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/properties"), lastModified: latest, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.5 },
    ...properties.map((p) => ({
      url: absoluteUrl(`/properties/${p.slug}`),
      lastModified: p.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]
}

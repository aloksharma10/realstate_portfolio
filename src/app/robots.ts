import type { MetadataRoute } from "next"
import { absoluteUrl, NON_INDEXABLE_PREFIXES } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: NON_INDEXABLE_PREFIXES }],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  }
}

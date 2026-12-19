import type { Metadata } from "next"

/*
 * Site-wide SEO helpers (ported from lorrigo-v2 apps/web/lib/seo/site.ts).
 * NEXT_PUBLIC_SITE_URL must be set in production, or canonical/OG URLs fall back to localhost.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "")

/** Absolute URL for a path. Metadata needs absolute URLs; relative ones break OG tags and canonicals. */
export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`
}

/** Crawlers are kept out of these. Kept next to robots.ts, which uses it. */
export const NON_INDEXABLE_PREFIXES = ["/admin", "/api/", "/auth/"]

/**
 * Per-page metadata with an explicit canonical. Next merges metadata field-by-field from the layout
 * down, so a page that omits `alternates` would inherit the homepage canonical — always set it.
 */
export function pageMetadata(params: {
  title: string
  description: string
  path: string
  image?: string | null
  imageAlt?: string
}): Metadata {
  const url = absoluteUrl(params.path)
  const images = params.image ? [{ url: params.image, alt: params.imageAlt ?? params.title }] : undefined
  return {
    title: params.title,
    description: params.description,
    alternates: { canonical: url },
    openGraph: { title: params.title, description: params.description, url, type: "website", images },
    twitter: { card: images ? "summary_large_image" : "summary", title: params.title, description: params.description },
  }
}

/** Trim long text to a meta-description length on a word boundary. */
export function metaDescription(text: string | null | undefined, fallback: string, max = 158): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim()
  if (!clean) return fallback
  if (clean.length <= max) return clean
  return `${clean.slice(0, clean.lastIndexOf(" ", max - 1))}…`
}

import "server-only"

import { cacheLife, cacheTag } from "next/cache"
import { PAGE_SIZE, type PropertyType } from "@/lib/constants"
import { SITE, type SiteKey } from "@/lib/site"
import { createPublicClient } from "@/lib/supabase/public"
import { escapeLike, type PropertyFilters } from "@/lib/validations/filters"
import type { PropertyCard, PropertyDetail, PropertyImage } from "@/types"

/*
 * Public, cached reads. Everything here uses the cookie-less anon client, so RLS only ever returns
 * published listings — even if a filter below were wrong, drafts could not leak.
 * Admin mutations call updateTag("properties") to refresh these immediately.
 */

const IMAGE_FIELDS = "id, storage_path, alt_text, blur_data_url, width, height, sort_order"
const CARD_FIELDS = `id, slug, title, price, listing_type, property_type, bedrooms, bathrooms, area, area_unit, city, locality, status, is_featured, is_negotiable, created_at, property_images(${IMAGE_FIELDS})`

type CardRow = Omit<PropertyCard, "cover"> & { property_images: PropertyImage[] }

function toCard({ property_images, ...rest }: CardRow): PropertyCard {
  return { ...rest, cover: property_images[0] ?? null }
}

/**
 * The order the owner arranged for a website (Admin → Properties → Arrange order). Sort ascending with nulls first,
 * then newest first: a listing published since the last arrangement has no number yet and leads, so it is never buried.
 */
export function siteOrderColumn(site: SiteKey) {
  return `site_positions->${site}`
}

function fail(what: string, message: string): never {
  // A build against a database without the latest migration stops here, so the live version stays online.
  const hint = message.includes("site_positions") ? " The database is missing a migration: run `pnpm exec supabase db push`." : ""
  // Plain Error: PostgrestError objects cannot cross the 'use cache' boundary intact.
  throw new Error(`Could not load ${what}: ${message}${hint}`)
}

export async function getFeaturedProperties(limit = 6): Promise<PropertyCard[]> {
  "use cache"
  cacheLife("content")
  cacheTag("properties")

  const { data, error } = await createPublicClient()
    .from("properties")
    .select(CARD_FIELDS)
    .eq("is_published", true)
    .eq("is_featured", true)
    .order(siteOrderColumn(SITE), { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })
    .order("sort_order", { referencedTable: "property_images", ascending: true })
    .limit(1, { referencedTable: "property_images" })
    .limit(limit)
  if (error) fail("featured properties", error.message)
  return (data as CardRow[]).map(toCard)
}

export async function searchProperties(filters: PropertyFilters): Promise<{ items: PropertyCard[]; total: number }> {
  "use cache"
  cacheLife("content")
  cacheTag("properties")

  let query = createPublicClient()
    .from("properties")
    .select(CARD_FIELDS, { count: "exact" })
    .eq("is_published", true)

  // Every value goes through the query builder as a bound parameter — no SQL or filter strings
  // are assembled from user input.
  if (filters.q) query = query.ilike("search_text", `%${escapeLike(filters.q.toLowerCase())}%`)
  if (filters.city) query = query.ilike("city", escapeLike(filters.city))
  if (filters.type) query = query.eq("property_type", filters.type)
  if (filters.listing) query = query.eq("listing_type", filters.listing)
  if (filters.status) query = query.eq("status", filters.status)
  if (filters.min !== undefined) query = query.gte("price", filters.min)
  if (filters.max !== undefined) query = query.lte("price", filters.max)

  if (filters.sort === "price_asc") query = query.order("price", { ascending: true, nullsFirst: false })
  if (filters.sort === "price_desc") query = query.order("price", { ascending: false, nullsFirst: false })
  if (filters.sort === "recommended") query = query.order(siteOrderColumn(SITE), { ascending: true, nullsFirst: true })
  query = query.order("created_at", { ascending: false })

  const from = (filters.page - 1) * PAGE_SIZE
  const { data, error, count } = await query
    .order("sort_order", { referencedTable: "property_images", ascending: true })
    .limit(1, { referencedTable: "property_images" })
    .range(from, from + PAGE_SIZE - 1)

  // PGRST103: page is past the end of the results (e.g. an old link) — treat as an empty page.
  if (error?.code === "PGRST103") return { items: [], total: 0 }
  if (error) fail("properties", error.message)
  return { items: (data as CardRow[]).map(toCard), total: count ?? 0 }
}

export async function getPropertyBySlug(slug: string): Promise<PropertyDetail | null> {
  "use cache"
  cacheLife("content")
  cacheTag("properties", `property:${slug}`)

  const { data, error } = await createPublicClient()
    .from("properties")
    .select(`*, property_images(${IMAGE_FIELDS})`)
    .eq("slug", slug)
    .eq("is_published", true)
    .order("sort_order", { referencedTable: "property_images", ascending: true })
    .maybeSingle()
  if (error) fail("the property", error.message)
  if (!data) return null
  const { property_images, search_text: _ignored, ...rest } = data
  void _ignored
  return { ...rest, images: property_images }
}

/** Same city first, then same type; never the property itself. */
export async function getRelatedProperties(
  property: Pick<PropertyDetail, "id" | "city" | "property_type">,
  limit = 3
): Promise<PropertyCard[]> {
  "use cache"
  cacheLife("content")
  cacheTag("properties")

  const base = () =>
    createPublicClient()
      .from("properties")
      .select(CARD_FIELDS)
      .eq("is_published", true)
      .neq("id", property.id)
      .order("created_at", { ascending: false })
      .order("sort_order", { referencedTable: "property_images", ascending: true })
      .limit(1, { referencedTable: "property_images" })
      .limit(limit)

  const sameCity = property.city ? await base().ilike("city", escapeLike(property.city)) : { data: [], error: null }
  if (sameCity.error) fail("related properties", sameCity.error.message)
  const cards = (sameCity.data as CardRow[]).map(toCard)
  if (cards.length >= limit) return cards

  const sameType = await base().eq("property_type", property.property_type)
  if (sameType.error) fail("related properties", sameType.error.message)
  for (const row of sameType.data as CardRow[]) {
    if (cards.length >= limit) break
    if (!cards.some((c) => c.id === row.id)) cards.push(toCard(row))
  }
  return cards
}

/** Distinct cities that have published listings, for the filter dropdowns. */
export async function getCities(): Promise<string[]> {
  "use cache"
  cacheLife("content")
  cacheTag("properties")

  // ponytail: dedupes in JS; fine for a single agency's portfolio (hundreds of rows). Add a DISTINCT
  // view if the catalogue ever grows past a few thousand listings.
  const { data, error } = await createPublicClient().from("properties").select("city").eq("is_published", true)
  if (error) fail("cities", error.message)
  const seen = new Map<string, string>()
  for (const { city } of data) {
    const name = city?.trim()
    if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

/** Property types that have available listings, most common first, so the modern homepage never links to an empty page. */
export async function getTypeCounts(): Promise<{ type: PropertyType; count: number }[]> {
  "use cache"
  cacheLife("content")
  cacheTag("properties")

  const { data, error } = await createPublicClient()
    .from("properties")
    .select("property_type")
    .eq("is_published", true)
    .eq("status", "available")
  if (error) fail("property types", error.message)
  const counts = new Map<PropertyType, number>()
  for (const { property_type } of data) {
    const type = property_type as PropertyType
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }
  return [...counts].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count)
}

export async function getPublishedSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  "use cache"
  cacheLife("content")
  cacheTag("properties")

  const { data, error } = await createPublicClient()
    .from("properties")
    .select("slug, updated_at")
    .eq("is_published", true)
    .order("updated_at", { ascending: false })
  if (error) fail("property list", error.message)
  return data
}

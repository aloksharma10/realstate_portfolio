import { z } from "zod"
import { LISTING_TYPES, PROPERTY_TYPES, SORTS, STATUSES } from "../constants.ts"

// Every field falls back on its own (.catch) so one junk parameter never breaks the whole listing page.
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined)
    .optional()
    .catch(undefined)

const money = z.coerce.number().int().min(0).max(10_000_000_000).optional().catch(undefined)

export const propertyFiltersSchema = z.object({
  q: text(80),
  city: text(80),
  type: z.enum(PROPERTY_TYPES).optional().catch(undefined),
  listing: z.enum(LISTING_TYPES).optional().catch(undefined),
  status: z.enum(STATUSES).optional().catch(undefined),
  min: money,
  max: money,
  sort: z.enum(SORTS).catch("recommended").default("recommended"),
  page: z.coerce.number().int().min(1).max(500).catch(1).default(1),
})

export type PropertyFilters = z.infer<typeof propertyFiltersSchema>

type RawParams = Record<string, string | string[] | undefined>

/** Parse Next.js searchParams into safe, typed filters (first value wins for repeated keys). */
export function parseFilters(params: RawParams): PropertyFilters {
  const flat: Record<string, string> = {}
  for (const [key, value] of Object.entries(params)) {
    const v = Array.isArray(value) ? value[0] : value
    if (v !== undefined && v !== "") flat[key] = v
  }
  return propertyFiltersSchema.parse(flat)
}

/** Build a /properties query string from filters, dropping defaults so URLs stay clean. */
export function filtersToQuery(f: Partial<PropertyFilters>): string {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(f)) {
    if (value === undefined || value === null || value === "") continue
    if (key === "sort" && value === "recommended") continue
    if (key === "page" && value === 1) continue
    qs.set(key, String(value))
  }
  const s = qs.toString()
  return s ? `?${s}` : ""
}

/** Escape LIKE wildcards so a search for "50%" matches literally. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (c) => `\\${c}`)
}

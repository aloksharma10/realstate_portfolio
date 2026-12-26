import { z } from "zod"
import { PROPERTY_TYPES, type PropertyType } from "../constants.ts"
import * as defaults from "../content-defaults.ts"
import { formatPriceShort } from "../format.ts"
import { TEXT_SIZES, TEXT_WEIGHTS } from "../look.ts"
import { slugify } from "../slug.ts"

/*
 * The words, lists and guides of both layouts, stored in site_settings.page_content under `modern` and `classic`.
 * Every field has a starting value, so a site that was never edited, or was saved before a field existed, still
 * shows complete pages.
 */

const line = (max: number) => z.string().trim().min(1, "Required").max(max, `Keep this under ${max} characters`)
const optional = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`)

/** A short list typed one per line. Blank lines are dropped. */
const lines = z
  .array(z.string())
  .transform((v) => v.map((s) => s.trim()).filter(Boolean))
  .refine((v) => v.length <= 20 && v.every((s) => s.length <= 300), "Use at most 20 lines of 300 characters each")

/** A page of this website ("/contact") or a full https link. Anything else, such as javascript:, is refused. */
const href = z
  .string()
  .trim()
  .regex(/^(\/(?![/\\])|https:\/\/)[^\s\\]*$/, "Start with / for a page of this website, e.g. /contact, or paste a full https:// link")
  .max(300)

const number = (min: number, max: number) =>
  z.number("Enter a number").min(min, `Must be ${min} or more`).max(max, `Must be ${max} or less`)

/** An object whose fields all have starting values, so `undefined` gives the complete starting content. */
const section = <T extends z.ZodRawShape>(shape: T) => z.object(shape).prefault({} as never)

type Texts = Record<string, defaults.TextDef>
const texts = <T extends Texts>(defs: T) =>
  section(
    Object.fromEntries(
      Object.entries(defs).map(([key, d]) => [key, (d.long ? optional(600) : line(140)).default(d.value)])
    ) as unknown as { [K in keyof T]: z.ZodDefault<z.ZodString> }
  )

const limits = (values: number[]) =>
  z
    .array(z.object({ amount: number(1000, 10_000_000_000) }))
    .max(8)
    .default(values.map((amount) => ({ amount })))

/** Common questions. Both layouts start with the same ones: they describe what the website does, so they are true for either. */
const faqs = z.array(z.object({ q: line(160), a: line(1200) })).max(30).default(defaults.FAQS)

/** Sections the owner can switch off without losing their text. */
export const MODERN_SECTIONS = ["browse", "steps", "services", "loan", "guides", "faq", "enquiry"] as const
export type ModernSection = (typeof MODERN_SECTIONS)[number]

export const GUIDE_PLACES = ["sale", "rent", "both", "none"] as const

const guideSchema = z
  .object({
    slug: z.string().trim().max(80).regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Use small letters, numbers and hyphens only").default(""),
    show_on: z.enum(GUIDE_PLACES).default("none"),
    title: line(120),
    summary: line(240),
    intro: optional(800),
    sections: z.array(z.object({ heading: line(120), text: optional(2000).default(""), points: lines.default([]) })).max(15),
  })
  .transform((g) => ({ ...g, slug: g.slug || slugify(g.title) }))
export type Guide = z.output<typeof guideSchema>

const guides = z
  .array(guideSchema)
  .max(30)
  .superRefine((items, ctx) => {
    items.forEach((g, i) => {
      const message = !g.slug
        ? "Type a web address in English letters, e.g. home-loan-basics"
        : items.findIndex((o) => o.slug === g.slug) < i
          ? "Another guide already uses this web address"
          : null
      if (message) ctx.addIssue({ code: "custom", path: [i, "slug"], message })
    })
  })

export const modernSchema = section({
  texts: texts(defaults.MODERN_TEXTS),
  show: section(
    Object.fromEntries(MODERN_SECTIONS.map((k) => [k, z.boolean().default(true)])) as Record<ModernSection, z.ZodDefault<z.ZodBoolean>>
  ),
  popular: z.array(z.object({ label: line(40), href })).max(6).default(defaults.POPULAR),
  types: section(
    Object.fromEntries(PROPERTY_TYPES.map((t) => [t, optional(120).default(defaults.TYPE_COPY[t])])) as Record<
      PropertyType,
      z.ZodDefault<z.ZodString>
    >
  ),
  buy_limits: limits(defaults.BUY_LIMITS),
  rent_limits: limits(defaults.RENT_LIMITS),
  loan: section({
    price: number(100_000, 10_000_000_000).default(defaults.LOAN.price),
    down: number(10, 90).default(defaults.LOAN.down),
    rate: number(6, 15).default(defaults.LOAN.rate),
    years: number(1, 30).int("Use whole years").default(defaults.LOAN.years),
  }),
  steps: z.array(z.object({ title: line(60), text: optional(240) })).max(8).default(defaults.STEPS),
  services: z
    .array(z.object({ title: line(60), text: optional(300), points: lines, label: line(60), href }))
    .max(6)
    .default(defaults.SERVICES),
  tell_us: lines.default(defaults.TELL_US),
  owners_tell_us: lines.default(defaults.OWNERS_TELL_US),
  facts: z.array(z.object({ title: line(60), description: line(240) })).max(8).default(defaults.LISTING_FACTS),
  faqs,
  guides: guides.default(defaults.GUIDES.map((g) => guideSchema.parse({ ...g }))),
})
export type ModernContent = z.output<typeof modernSchema>

export const classicSchema = section({ texts: texts(defaults.CLASSIC_TEXTS), faqs })

/**
 * Google Search Console's "HTML tag" check. Owners usually paste the whole tag, so only the code inside
 * content="…" is kept; it is printed into every page's <head>, hence the strict character check.
 */
export const seoSchema = section({
  google_verification: z
    .string()
    .trim()
    .max(300)
    .transform((v) => v.match(/content\s*=\s*["']([^"']*)["']/i)?.[1].trim() ?? v)
    .refine((v) => /^[\w-]{0,100}$/.test(v), "Paste the tag from Search Console, or just the code inside content=\"…\"")
    .default(""),
})

/** How big and how bold the company name and the homepage headline are (lib/look.ts). Defaults: the original look. */
const textSize = z.enum(TEXT_SIZES)
const textWeight = z.enum(TEXT_WEIGHTS)
export const lookSchema = section({
  logo_size: textSize.default("m"),
  logo_weight: textWeight.default("bold"),
  hero_name_size: textSize.default("m"),
  hero_name_weight: textWeight.default("bold"),
  heading_size: textSize.default("m"),
  heading_weight: textWeight.default("medium"),
})
export type Look = z.output<typeof lookSchema>

/** Pictures kept in page_content.photos: the modern home page photos, and the favicon. Saved on upload, apart from the text form. */
export const CONTENT_PHOTOS = ["apartment", "villa", "independent_house", "builder_floor", "office", "guides", "favicon"] as const
export type ContentPhoto = (typeof CONTENT_PHOTOS)[number]

export const guidePath = (slug: string) => `/guides/${slug}`

/** Budget buttons between the owner's limits: under the first, between each pair, above the last. */
export function priceBands(limits: { amount: number }[]): { label: string; min?: number; max?: number }[] {
  const edges = [...new Set(limits.map((l) => l.amount))].sort((a, b) => a - b)
  if (!edges.length) return []
  return [
    { label: `Under ${formatPriceShort(edges[0])}`, max: edges[0] },
    ...edges.slice(1).map((max, i) => ({ label: `${formatPriceShort(edges[i])}–${formatPriceShort(max).slice(1)}`, min: edges[i], max })),
    { label: `Above ${formatPriceShort(edges[edges.length - 1])}`, min: edges[edges.length - 1] },
  ]
}

/**
 * Reads saved content field by field. A value that is missing or no longer valid falls back to its own starting
 * value, so one bad entry never hides the rest of what the owner wrote.
 */
export function readTolerant<S extends z.ZodType>(schema: S, raw: unknown, path = "page_content"): z.output<S> {
  const inner = schema instanceof z.ZodPrefault ? schema.unwrap() : schema
  if (inner instanceof z.ZodObject) {
    const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
    return Object.fromEntries(
      Object.entries(inner.shape).map(([key, field]) => [key, readTolerant(field as z.ZodType, source[key], `${path}.${key}`)])
    ) as z.output<S>
  }
  const parsed = schema.safeParse(raw)
  if (parsed.success) return parsed.data
  console.error(`[settings] ignoring invalid ${path}: ${parsed.error.issues[0]?.message}`)
  return schema.parse(undefined)
}

/** Replaces {company} in every text of a settings object. */
export function fillCompany<T>(value: T, name: string): T {
  return JSON.parse(JSON.stringify(value).replaceAll("{company}", () => JSON.stringify(name).slice(1, -1)))
}

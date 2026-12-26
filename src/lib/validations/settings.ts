import { z } from "zod"
import { SITE_KEYS } from "../site.ts"
import { classicSchema, CONTENT_PHOTOS, lookSchema, modernSchema, readTolerant, seoSchema, type ContentPhoto } from "./content.ts"

const line = (max: number) => z.string().trim().min(1, "Required").max(max)
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null)
const httpsUrl = z
  .string()
  .trim()
  .nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || /^https:\/\/\S+$/.test(v), "Paste a full link starting with https://")

export const statSchema = z.object({ value: line(20), label: line(60) })
export const featureSchema = z.object({ title: line(60), description: line(240) })
export const testimonialSchema = z.object({ name: line(80), quote: line(600), location: z.string().trim().max(80).default("") })
export const teamMemberSchema = z.object({ name: line(80), role: line(80), bio: z.string().trim().max(300).default("") })

const SITE_IMAGE_PATH = /^site\/[0-9a-f-]{36}\.(webp|jpg|jpeg|png)$/
const sitePath = z
  .string()
  .regex(SITE_IMAGE_PATH)
  .nullish()
  .transform((v) => v || null)

/** Everything written on a website that is not a listing or a contact detail (site_settings.page_content). */
export const pageContentSchema = z.object({
  stats: z.array(statSchema).max(6).default([]),
  why_choose_us: z.array(featureSchema).max(6).default([]),
  testimonials: z.array(testimonialSchema).max(12).default([]),
  mission: z.string().trim().max(1500).default(""),
  values: z.array(featureSchema).max(6).default([]),
  team: z.array(teamMemberSchema).max(12).default([]),
  modern: modernSchema,
  classic: classicSchema,
  look: lookSchema,
  seo: seoSchema,
  photos: z.object(Object.fromEntries(CONTENT_PHOTOS.map((k) => [k, sitePath])) as Record<ContentPhoto, typeof sitePath>).prefault({}),
})
export type PageContent = z.output<typeof pageContentSchema>

export const SOCIAL_KEYS = ["instagram", "facebook", "youtube", "linkedin", "x"] as const
export type SocialKey = (typeof SOCIAL_KEYS)[number]
export const socialLinksSchema = z.object({
  instagram: httpsUrl,
  facebook: httpsUrl,
  youtube: httpsUrl,
  linkedin: httpsUrl,
  x: httpsUrl,
})

export const SITE_IMAGE_FIELDS = ["logo_path", "hero_image_path", "about_image_path"] as const
export type SiteImageField = (typeof SITE_IMAGE_FIELDS)[number] | ContentPhoto

/** Which website's details are being edited. */
export const siteKeySchema = z.enum(SITE_KEYS)

/** Logo, hero, about and content photos are saved the moment they are uploaded, separately from the text form. */
export const siteImageSchema = z.object({
  site: siteKeySchema,
  field: z.enum([...SITE_IMAGE_FIELDS, ...CONTENT_PHOTOS]),
  path: z.string().regex(SITE_IMAGE_PATH).nullable(),
})

export const settingsSchema = z.object({
  company_name: line(100),
  logo_path: sitePath,
  phone: optional(30),
  whatsapp_number: optional(30),
  email: z
    .string()
    .trim()
    .max(200)
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v === null || z.email().safeParse(v).success, "Enter a valid email address"),
  address: optional(300),
  office_maps_url: httpsUrl,
  about_description: optional(5000),
  hero_heading: optional(140),
  hero_description: optional(400),
  hero_image_path: sitePath,
  about_image_path: sitePath,
  social_links: socialLinksSchema,
  page_content: pageContentSchema,
})

/** What the settings text form saves — images go through siteImageSchema instead. */
export const settingsFormSchema = settingsSchema
  .omit({ logo_path: true, hero_image_path: true, about_image_path: true })
  .extend({ page_content: pageContentSchema.omit({ photos: true }) })

export type SettingsInput = z.input<typeof settingsFormSchema>
export type SettingsData = z.output<typeof settingsFormSchema>

export const parsePageContent = (raw: unknown): PageContent => readTolerant(pageContentSchema, raw)

export function parseSocialLinks(raw: unknown): Partial<Record<SocialKey, string>> {
  const parsed = socialLinksSchema.partial().safeParse(raw ?? {})
  if (!parsed.success) return {}
  const out: Partial<Record<SocialKey, string>> = {}
  for (const key of SOCIAL_KEYS) {
    const v = parsed.data[key]
    if (v) out[key] = v
  }
  return out
}

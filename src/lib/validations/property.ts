import { z } from "zod"
import { AREA_UNITS, FURNISHING, LISTING_TYPES, PROPERTY_TYPES, STATUSES } from "@/lib/constants"

/** Form inputs arrive as strings ("85,00,000", ""): accept both and normalise to number | null. */
function nullableNumber(opts: { min: number; max: number; int?: boolean; label: string }) {
  return z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v, ctx) => {
      if (v === null || v === undefined) return null
      const raw = typeof v === "number" ? v : v.replace(/[,\s₹]/g, "")
      if (raw === "") return null
      const n = Number(raw)
      if (!Number.isFinite(n)) {
        ctx.addIssue({ code: "custom", message: `${opts.label} must be a number` })
        return z.NEVER
      }
      if (opts.int && !Number.isInteger(n)) {
        ctx.addIssue({ code: "custom", message: `${opts.label} must be a whole number` })
        return z.NEVER
      }
      if (n < opts.min || n > opts.max) {
        ctx.addIssue({ code: "custom", message: `${opts.label} must be between ${opts.min} and ${opts.max}` })
        return z.NEVER
      }
      return n
    })
}

/** "" → null for optional text columns. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .nullish()
    .transform((v) => v || null)

const httpsUrl = z
  .string()
  .trim()
  .nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || /^https:\/\/\S+$/.test(v), "Paste a full link starting with https://")

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const propertySchema = z.object({
  title: z.string().trim().min(3, "Give the property a title (at least 3 characters)").max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "The web address needs at least 3 characters")
    .max(120)
    .regex(SLUG_PATTERN, "Use only lowercase letters, numbers and single hyphens"),
  description: z.string().trim().min(20, "Describe the property in at least 20 characters").max(10000),
  property_type: z.enum(PROPERTY_TYPES),
  listing_type: z.enum(LISTING_TYPES),
  price: nullableNumber({ min: 0, max: 100_000_000_000, label: "Price" }),
  is_negotiable: z.boolean(),
  bedrooms: nullableNumber({ min: 0, max: 50, int: true, label: "Bedrooms" }),
  bathrooms: nullableNumber({ min: 0, max: 50, int: true, label: "Bathrooms" }),
  area: nullableNumber({ min: 1, max: 1_000_000_000, label: "Area" }),
  area_unit: z.enum(AREA_UNITS),
  furnishing: z.enum(FURNISHING).nullish().transform((v) => v ?? null),
  city: z.string().trim().min(2, "Enter the city").max(80),
  locality: optionalText(120),
  address: optionalText(300),
  google_maps_url: httpsUrl,
  status: z.enum(STATUSES),
  is_featured: z.boolean(),
  is_published: z.boolean(),
})

export type PropertyInput = z.input<typeof propertySchema>
export type PropertyData = z.output<typeof propertySchema>

export const imageMetaSchema = z.object({
  propertyId: z.uuid(),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().int().positive().max(5 * 1024 * 1024, "Each photo must be under 5 MB"),
})

export const attachImageSchema = z.object({
  propertyId: z.uuid(),
  path: z.string().regex(/^properties\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpg|jpeg|png)$/),
  altText: z.string().trim().max(200).optional(),
  width: z.number().int().positive().max(20000).optional(),
  height: z.number().int().positive().max(20000).optional(),
  blurDataUrl: z
    .string()
    .max(4000)
    .regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
})

export const reorderSchema = z.object({
  propertyId: z.uuid(),
  imageIds: z.array(z.uuid()).min(1).max(100),
})

export const altTextSchema = z.object({
  imageId: z.uuid(),
  altText: z.string().trim().max(200),
})

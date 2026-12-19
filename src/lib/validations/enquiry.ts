import { z } from "zod"

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{7,20}$/, "Please enter a valid phone number"),
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || z.email().safeParse(v).success, "Please enter a valid email or leave it blank"),
  message: z
    .string()
    .trim()
    .max(2000, "Please keep your message under 2000 characters")
    .optional()
    .transform((v) => v || null),
  property_id: z
    .uuid()
    .optional()
    .or(z.literal(""))
    .transform((v) => v || null),
})

type EnquiryField = keyof z.input<typeof enquirySchema>

export type EnquiryState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error"
      message: string
      fieldErrors?: Partial<Record<EnquiryField, string>>
      /** Echoed back so the form can refill — React resets uncontrolled fields after an action. */
      values?: Partial<Record<EnquiryField, string>>
    }

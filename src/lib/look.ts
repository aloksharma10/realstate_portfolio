/*
 * How big and how bold the company name and the homepage headline are drawn (Admin → Settings, classic layout).
 * Plain values only: the public header imports this, so it must not pull in zod or the default texts.
 * "m" and the weights in validations/content.ts lookSchema are the original look.
 */
export const TEXT_SIZES = ["s", "m", "l", "xl"] as const
export const TEXT_WEIGHTS = ["regular", "medium", "semibold", "bold"] as const
export type TextSize = (typeof TEXT_SIZES)[number]
export type TextWeight = (typeof TEXT_WEIGHTS)[number]
export type LogoLook = { logo_size: TextSize; logo_weight: TextWeight }

export const TEXT_SIZE_LABELS: Record<TextSize, string> = { s: "Small", m: "Medium", l: "Large", xl: "Extra large" }
export const TEXT_WEIGHT_LABELS: Record<TextWeight, string> = { regular: "Regular", medium: "Medium", semibold: "Semi-bold", bold: "Bold" }
export const FONT_WEIGHT: Record<TextWeight, number> = { regular: 400, medium: 500, semibold: 600, bold: 700 }

// On phones the larger logo sizes stop at the original one, so the header never overflows.
export const LOGO_SIZE: Record<TextSize, { text: string; box: string; letter: string }> = {
  s: { text: "1.15rem", box: "2rem", letter: "1.125rem" },
  m: { text: "1.35rem", box: "2.25rem", letter: "1.25rem" },
  l: { text: "min(1.65rem, 5.75vw)", box: "min(2.5rem, 9.6vw)", letter: "min(1.5rem, 5.35vw)" },
  xl: { text: "min(2rem, 5.75vw)", box: "min(2.75rem, 9.6vw)", letter: "min(1.75rem, 5.35vw)" },
}
export const HERO_NAME_SIZE: Record<TextSize, string> = { s: "0.65rem", m: "0.75rem", l: "0.9rem", xl: "1.1rem" }
export const HEADING_SIZE: Record<TextSize, string> = {
  s: "clamp(2.25rem, 1.4rem + 3.6vw, 4.5rem)",
  m: "clamp(2.75rem, 1.6rem + 4.6vw, 5.5rem)",
  l: "clamp(3rem, 1.75rem + 5.4vw, 6.25rem)",
  xl: "clamp(3.25rem, 1.9rem + 6.4vw, 7rem)",
}

import { AREA_UNIT_LABELS, type AreaUnit } from "./constants.ts"

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })
const num = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 })

const LAKH = 100_000
const CRORE = 10_000_000

/** ₹85,00,000 — full Indian grouping. */
export function formatPriceFull(price: number): string {
  return inr.format(price)
}

/** Compact form for cards: ₹1.2 Cr, ₹85 L; amounts under a lakh stay in full (₹45,000). */
export function formatPriceShort(price: number): string {
  if (price >= CRORE) return `₹${trim(price / CRORE)} Cr`
  if (price >= LAKH) return `₹${trim(price / LAKH)} L`
  return inr.format(price)
}

/** "85 Lakh", "1.25 Crore" — shown under the admin price input so the owner can sanity-check zeros. */
export function priceInWords(price: number): string {
  if (price >= CRORE) return `${trim(price / CRORE)} Crore`
  if (price >= LAKH) return `${trim(price / LAKH)} Lakh`
  if (price >= 1000) return `${trim(price / 1000)} Thousand`
  return num.format(price)
}

type Priced = { price: number | null; listing_type: string }

/** The one place that decides how a property's price reads on the public site. */
export function formatPrice(p: Priced, style: "short" | "full" = "short"): string {
  if (p.price === null || p.price === undefined) return "Price on request"
  const amount = style === "short" ? formatPriceShort(p.price) : formatPriceFull(p.price)
  return p.listing_type === "rent" ? `${amount}/month` : amount
}

export function formatArea(area: number | null, unit: string): string | null {
  if (!area) return null
  const label = AREA_UNIT_LABELS[unit as AreaUnit] ?? unit
  return `${num.format(area)} ${label}`
}

// Servers (Vercel) run in UTC; the business and its visitors are in India.
const TIME_ZONE = "Asia/Kolkata"

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE })
}

export function formatLocation(p: { locality: string | null; city: string | null }): string {
  return [p.locality, p.city].filter(Boolean).join(", ")
}

function trim(n: number): string {
  // 1.20 → "1.2", 85.00 → "85", 1.255 → "1.26"
  return String(Math.round(n * 100) / 100)
}

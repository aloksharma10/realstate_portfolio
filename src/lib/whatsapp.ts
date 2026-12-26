import { formatPrice, formatLocation } from "./format.ts"

/** Digits only, with India's country code added to bare 10-digit mobile numbers. */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null
  let digits = raw.replace(/\D/g, "")
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1)
  if (digits.length === 10) digits = `91${digits}`
  return digits.length >= 10 && digits.length <= 15 ? digits : null
}

export function whatsappUrl(number: string | null | undefined, message?: string): string | null {
  const digits = normalizePhone(number)
  if (!digits) return null
  return message ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : `https://wa.me/${digits}`
}

/** The same chat link with another pre-filled message. */
export function withMessage(href: string, message: string): string {
  return `${href.split("?")[0]}?text=${encodeURIComponent(message)}`
}

/** What "Send enquiry" also opens in WhatsApp: the visitor's own words, their name, and the page they asked from. */
export function enquiryFormMessage(e: { name: string; message: string | null }, pageUrl?: string): string {
  const lines = [e.message || "Hello, I would like to know more about your properties.", "", `Name: ${e.name}`]
  if (pageUrl) lines.push(`Link: ${pageUrl}`)
  return lines.join("\n")
}

export function telUrl(number: string | null | undefined): string | null {
  const digits = normalizePhone(number)
  return digits ? `tel:+${digits}` : null
}

type EnquiryProperty = {
  title: string
  price: number | null
  listing_type: string
  locality: string | null
  city: string | null
}

/** The message pre-filled in WhatsApp from a property page — always built from the real listing data. */
export function propertyEnquiryMessage(p: EnquiryProperty, pageUrl?: string): string {
  const lines = [
    "Hello, I am interested in the following property:",
    "",
    `Property: ${p.title}`,
    `Price: ${formatPrice(p, "full")}`,
  ]
  const location = formatLocation(p)
  if (location) lines.push(`Location: ${location}`)
  if (pageUrl) lines.push(`Link: ${pageUrl}`)
  lines.push("", "Please share more details.")
  return lines.join("\n")
}

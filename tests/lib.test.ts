// Run with: pnpm test  (node --test; Node ≥23 strips TypeScript natively, no test framework needed)
import { test } from "node:test"
import assert from "node:assert/strict"

import { emi } from "../src/lib/emi.ts"
import { formatPrice, formatPriceShort, priceInWords, formatArea } from "../src/lib/format.ts"
import { normalizePhone, whatsappUrl, propertyEnquiryMessage, enquiryFormMessage, withMessage } from "../src/lib/whatsapp.ts"
import { resolveSite } from "../src/lib/site.ts"
import { slugify, propertySlug } from "../src/lib/slug.ts"
import { fillCompany, priceBands, seoSchema } from "../src/lib/validations/content.ts"
import { parsePageContent, settingsFormSchema } from "../src/lib/validations/settings.ts"
import { FONT_WEIGHT, HEADING_SIZE, LOGO_SIZE } from "../src/lib/look.ts"
import { parseFilters, filtersToQuery, escapeLike } from "../src/lib/validations/filters.ts"

test("price formatting uses Indian lakh/crore units", () => {
  assert.equal(formatPriceShort(8_500_000), "₹85 L")
  assert.equal(formatPriceShort(12_000_000), "₹1.2 Cr")
  assert.equal(formatPriceShort(45_000), "₹45,000")
  assert.equal(formatPrice({ price: 8_500_000, listing_type: "sale" }, "full"), "₹85,00,000")
  assert.equal(formatPrice({ price: 45_000, listing_type: "rent" }), "₹45,000/month")
  assert.equal(formatPrice({ price: null, listing_type: "sale" }), "Price on request")
  assert.equal(priceInWords(8_500_000), "85 Lakh")
  assert.equal(priceInWords(12_500_000), "1.25 Crore")
  assert.equal(formatArea(1850, "sqft"), "1,850 sq.ft.")
  assert.equal(formatArea(null, "sqft"), null)
})

test("whatsapp numbers are normalised to digits with country code", () => {
  assert.equal(normalizePhone("98765 43210"), "919876543210")
  assert.equal(normalizePhone("+91-98765-43210"), "919876543210")
  assert.equal(normalizePhone("09876543210"), "919876543210")
  assert.equal(normalizePhone("123"), null)
  assert.equal(whatsappUrl(null, "hi"), null)
})

test("whatsapp enquiry message is built from the real property", () => {
  const msg = propertyEnquiryMessage(
    { title: "Luxury 3 BHK Apartment", price: 8_500_000, listing_type: "sale", locality: null, city: "Gurgaon" },
    "https://example.com/properties/x"
  )
  assert.equal(
    msg,
    [
      "Hello, I am interested in the following property:",
      "",
      "Property: Luxury 3 BHK Apartment",
      "Price: ₹85,00,000",
      "Location: Gurgaon",
      "Link: https://example.com/properties/x",
      "",
      "Please share more details.",
    ].join("\n")
  )
  const url = whatsappUrl("9876543210", msg)
  assert.ok(url?.startsWith("https://wa.me/919876543210?text=Hello%2C%20I%20am"))
})

test("send enquiry opens the same chat with the visitor's own words", () => {
  const chat = whatsappUrl("9876543210", "Hello, I have a question about a property.")!
  const msg = enquiryFormMessage({ name: "Asha", message: "Is it still available? 50% down?" }, "https://www.example.co/properties/x")
  assert.equal(msg, "Is it still available? 50% down?\n\nName: Asha\nLink: https://www.example.co/properties/x")
  const url = withMessage(chat, msg)
  assert.ok(url.startsWith("https://wa.me/919876543210?text="))
  assert.equal(new URL(url).searchParams.get("text"), msg) // the generic text is replaced, nothing is lost in encoding
  assert.equal(enquiryFormMessage({ name: "Asha", message: null }), "Hello, I would like to know more about your properties.\n\nName: Asha")
})

test("slugify produces DB-valid slugs", () => {
  const re = /^[a-z0-9]+(-[a-z0-9]+)*$/
  assert.equal(propertySlug("Luxury 3 BHK Apartment", "Gurgaon"), "luxury-3-bhk-apartment-gurgaon")
  assert.equal(slugify("  Café & Lounge — Sector 54!! "), "cafe-and-lounge-sector-54")
  const long = slugify("word ".repeat(40))
  assert.ok(long.length <= 80 && re.test(long))
  assert.equal(slugify("!!!"), "")
})

test("filter params: junk is dropped, page is clamped, defaults hidden in URLs", () => {
  const f = parseFilters({ type: "castle", page: "-4", sort: "random", min: "abc", city: ["Gurgaon", "Delhi"], q: "  " })
  assert.equal(f.type, undefined)
  assert.equal(f.page, 1)
  assert.equal(f.sort, "recommended") // the order the owner arranged in Admin, newest listings first
  assert.equal(f.min, undefined)
  assert.equal(f.city, "Gurgaon")
  assert.equal(f.q, undefined)
  assert.equal(parseFilters({ page: "9999" }).page, 1)
  assert.equal(parseFilters({ listing: "rent", max: "50000" }).max, 50000)
  assert.equal(filtersToQuery({ city: "Gurgaon", sort: "recommended", page: 1 }), "?city=Gurgaon")
  assert.equal(filtersToQuery({ sort: "newest" }), "?sort=newest")
  assert.equal(filtersToQuery({ sort: "price_asc", page: 2 }), "?sort=price_asc&page=2")
  assert.equal(escapeLike("50%_off"), "50\\%\\_off")
})

test("NEXT_PUBLIC_SITE: unset is the original site, a typo stops the build", () => {
  assert.equal(resolveSite(undefined), "main")
  assert.equal(resolveSite(""), "main")
  assert.equal(resolveSite("second"), "second")
  assert.throws(() => resolveSite("secnd"), /must be one of: main, second/)
  assert.throws(() => resolveSite("toString"), /must be one of/)
})

test("loan EMI: known value, zero interest, and it repays the loan exactly", () => {
  assert.equal(Math.round(emi(5_000_000, 8.5, 20)), 43391)
  assert.equal(emi(1_200_000, 0, 10), 10_000)
  assert.equal(emi(0, 8.5, 20), 0)
  let balance = 5_000_000
  for (let m = 0; m < 240; m++) balance = balance * (1 + 8.5 / 1200) - emi(5_000_000, 8.5, 20)
  assert.ok(Math.abs(balance) < 1)
})

test("site content: an untouched site gets complete starting content that the admin form accepts unchanged", () => {
  const content = parsePageContent({})
  assert.equal(content.modern.texts.steps_title, "How it works")
  assert.equal(content.classic.texts.contact_form_title, "Send an enquiry")
  assert.ok(Object.values(content.modern.show).every(Boolean))
  assert.equal(content.modern.guides.length, 5)
  for (const g of content.modern.guides) {
    for (const s of g.sections) assert.ok(s.text || s.points.length, `${g.slug}: ${s.heading}`)
  }
  const { photos, ...editable } = content
  assert.equal(photos.villa, null)
  const saved = settingsFormSchema.safeParse({ company_name: "X", social_links: {}, page_content: editable })
  assert.ok(saved.success, JSON.stringify(saved.error?.issues[0]))
  assert.deepEqual(saved.data.page_content, editable)
})

test("text size and weight: untouched sites keep the original look, a bad saved value falls back alone", (t) => {
  t.mock.method(console, "error", () => {})
  const original = parsePageContent({}).look
  assert.deepEqual(original, { logo_size: "m", logo_weight: "bold", hero_name_size: "m", hero_name_weight: "bold", heading_size: "m", heading_weight: "medium" })
  assert.equal(LOGO_SIZE.m.text, "1.35rem") // the size the wordmark had before it was adjustable
  assert.equal(HEADING_SIZE.m, "clamp(2.75rem, 1.6rem + 4.6vw, 5.5rem)") // = the text-display utility
  assert.equal(FONT_WEIGHT[original.heading_weight], 500)
  const look = parsePageContent({ look: { logo_size: "huge", heading_weight: "semibold" } }).look
  assert.equal(look.logo_size, "m")
  assert.equal(look.heading_weight, "semibold")
})

test("Search Console code: the pasted tag is reduced to its code, anything that could break the page is refused", (t) => {
  t.mock.method(console, "error", () => {})
  const code = (v: string) => seoSchema.safeParse({ google_verification: v })
  const tag = '<meta name="google-site-verification" content="aB3_x-9Yz" />'
  assert.equal(code(tag).data?.google_verification, "aB3_x-9Yz")
  assert.equal(code("  aB3_x-9Yz ").data?.google_verification, "aB3_x-9Yz")
  assert.equal(code("").data?.google_verification, "")
  assert.equal(code('x" /><script>alert(1)</script>').success, false)
  assert.equal(code('<meta content="a b">').success, false)
  // An untouched site prints no tag; a bad saved value is dropped without touching the rest.
  assert.equal(parsePageContent({}).seo.google_verification, "")
  assert.equal(parsePageContent({ seo: { google_verification: "<b>" }, mission: "Ours" }).mission, "Ours")
})

test("common questions: both layouts start with the same true answers, and an emptied list stays empty", () => {
  const content = parsePageContent({})
  assert.ok(content.classic.faqs.length > 0)
  assert.deepEqual(content.classic.faqs, content.modern.faqs)
  assert.deepEqual(parsePageContent({ classic: { faqs: [] } }).classic.faqs, [])
})

test("site content: one invalid saved value falls back alone and hides nothing else", (t) => {
  t.mock.method(console, "error", () => {})
  const content = parsePageContent({
    mission: "Ours",
    modern: { texts: { steps_title: "", faq_title: "Ask away" }, faqs: [], services: [{ title: "x", href: "javascript:alert(1)" }] },
  })
  assert.equal(content.mission, "Ours")
  assert.equal(content.modern.texts.steps_title, "How it works")
  assert.equal(content.modern.texts.faq_title, "Ask away")
  assert.deepEqual(content.modern.faqs, []) // emptied on purpose stays empty
  assert.equal(content.modern.services.length, 3)
})

test("site content: unsafe links and clashing guide addresses are refused, new guides get an address", () => {
  const save = (modern: object) => settingsFormSchema.safeParse({ company_name: "X", social_links: {}, page_content: { modern, classic: {} } })
  for (const href of ["javascript:alert(1)", "//evil.com", "/\\evil.com", "http://x.com", "contact"]) {
    assert.equal(save({ popular: [{ label: "x", href }] }).success, false, href)
  }
  assert.ok(save({ popular: [{ label: "x", href: "/properties?type=villa" }, { label: "y", href: "https://x.com/a" }] }).success)

  const guide = (title: string, slug = "") => ({ title, slug, summary: "s", intro: "", sections: [{ heading: "h", points: ["a", " ", "b "] }] })
  const ok = save({ guides: [guide("Home Loan Basics")] })
  assert.equal(ok.data?.page_content.modern.guides[0].slug, "home-loan-basics")
  assert.deepEqual(ok.data?.page_content.modern.guides[0].sections[0].points, ["a", "b"])
  assert.deepEqual(save({ guides: [guide("Same"), guide("Other", "same")] }).error?.issues[0].path, ["page_content", "modern", "guides", 1, "slug"])
  assert.equal(save({ guides: [guide("घर")] }).success, false)
})

test("budget buttons are made from the owner's amounts, in any order", () => {
  assert.deepEqual(priceBands([{ amount: 10_000_000 }, { amount: 5_000_000 }, { amount: 5_000_000 }]), [
    { label: "Under ₹50 L", max: 5_000_000 },
    { label: "₹50 L–1 Cr", min: 5_000_000, max: 10_000_000 },
    { label: "Above ₹1 Cr", min: 10_000_000 },
  ])
  assert.deepEqual(priceBands([]), [])
})

test("{company} becomes the company name, whatever characters it has", () => {
  assert.deepEqual(fillCompany({ a: ["About {company}"] }, 'A "B" $& \\ Co'), { a: ['About A "B" $& \\ Co'] })
})

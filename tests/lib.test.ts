// Run with: pnpm test  (node --test; Node ≥23 strips TypeScript natively, no test framework needed)
import { test } from "node:test"
import assert from "node:assert/strict"

import { formatPrice, formatPriceShort, priceInWords, formatArea } from "../src/lib/format.ts"
import { normalizePhone, whatsappUrl, propertyEnquiryMessage } from "../src/lib/whatsapp.ts"
import { slugify, propertySlug } from "../src/lib/slug.ts"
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
  assert.equal(f.sort, "newest")
  assert.equal(f.min, undefined)
  assert.equal(f.city, "Gurgaon")
  assert.equal(f.q, undefined)
  assert.equal(parseFilters({ page: "9999" }).page, 1)
  assert.equal(parseFilters({ listing: "rent", max: "50000" }).max, 50000)
  assert.equal(filtersToQuery({ city: "Gurgaon", sort: "newest", page: 1 }), "?city=Gurgaon")
  assert.equal(filtersToQuery({ sort: "price_asc", page: 2 }), "?sort=price_asc&page=2")
  assert.equal(escapeLike("50%_off"), "50\\%\\_off")
})

// Allowed values for property fields. Keep in sync with the CHECK constraints in
// supabase/migrations/20261216000001_schema.sql.

export const PROPERTY_TYPES = [
  "apartment",
  "villa",
  "independent_house",
  "builder_floor",
  "plot",
  "commercial",
  "office",
  "shop",
] as const
export type PropertyType = (typeof PROPERTY_TYPES)[number]

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: "Apartment",
  villa: "Villa",
  independent_house: "Independent House",
  builder_floor: "Builder Floor",
  plot: "Plot",
  commercial: "Commercial",
  office: "Office Space",
  shop: "Shop / Showroom",
}

export const LISTING_TYPES = ["sale", "rent"] as const
export type ListingType = (typeof LISTING_TYPES)[number]
export const LISTING_TYPE_LABELS: Record<ListingType, string> = { sale: "For Sale", rent: "For Rent" }

export const STATUSES = ["available", "sold", "rented"] as const
export type PropertyStatus = (typeof STATUSES)[number]
export const STATUS_LABELS: Record<PropertyStatus, string> = {
  available: "Available",
  sold: "Sold",
  rented: "Rented",
}

export const FURNISHING = ["unfurnished", "semi_furnished", "fully_furnished"] as const
export type Furnishing = (typeof FURNISHING)[number]
export const FURNISHING_LABELS: Record<Furnishing, string> = {
  unfurnished: "Unfurnished",
  semi_furnished: "Semi-furnished",
  fully_furnished: "Fully furnished",
}

export const AREA_UNITS = ["sqft", "sqyd", "acre"] as const
export type AreaUnit = (typeof AREA_UNITS)[number]
export const AREA_UNIT_LABELS: Record<AreaUnit, string> = { sqft: "sq.ft.", sqyd: "sq.yd.", acre: "acre" }

/** "recommended" is the order the owner arranged for this website (Admin → Properties → Arrange order). */
export const SORTS = ["recommended", "newest", "price_asc", "price_desc"] as const
export type Sort = (typeof SORTS)[number]
export const SORT_LABELS: Record<Sort, string> = {
  recommended: "Recommended",
  newest: "Newest first",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
}

/** Price filter presets in rupees. Sale uses lakh/crore bands; rent uses monthly bands. */
export const PRICE_PRESETS: Record<ListingType, number[]> = {
  sale: [2_500_000, 5_000_000, 7_500_000, 10_000_000, 15_000_000, 20_000_000, 30_000_000, 50_000_000, 100_000_000],
  rent: [10_000, 20_000, 30_000, 50_000, 75_000, 100_000, 200_000],
}

export const PAGE_SIZE = 12
export const ADMIN_PAGE_SIZE = 20

/** Demo listings created by scripts/seed-demo.ts use this slug prefix so they are easy to find and remove. */
export const DEMO_SLUG_PREFIX = "demo-"

export const IMAGE_BUCKET = "property-images"
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const

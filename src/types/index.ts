import type { Database } from "./database"
import type { PageContent, SocialKey } from "@/lib/validations/settings"

type Tables = Database["public"]["Tables"]
export type PropertyRow = Tables["properties"]["Row"]
export type PropertyImageRow = Tables["property_images"]["Row"]
export type SiteSettingsRow = Tables["site_settings"]["Row"]
export type EnquiryRow = Tables["enquiries"]["Row"]

export type PropertyImage = Pick<
  PropertyImageRow,
  "id" | "storage_path" | "alt_text" | "blur_data_url" | "width" | "height" | "sort_order"
>

/** What a property card needs — the full row is only loaded on the detail page. */
export type PropertyCard = Pick<
  PropertyRow,
  | "id"
  | "slug"
  | "title"
  | "price"
  | "listing_type"
  | "property_type"
  | "bedrooms"
  | "bathrooms"
  | "area"
  | "area_unit"
  | "city"
  | "locality"
  | "status"
  | "is_featured"
  | "is_negotiable"
  | "created_at"
> & { cover: PropertyImage | null }

export type PropertyDetail = Omit<PropertyRow, "search_text"> & { images: PropertyImage[] }

export type SiteSettings = Omit<SiteSettingsRow, "page_content" | "social_links" | "id"> & {
  page_content: PageContent
  social_links: Partial<Record<SocialKey, string>>
}

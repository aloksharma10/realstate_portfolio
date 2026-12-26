import { absoluteUrl } from "@/lib/seo"
import { storageUrl } from "@/lib/supabase/env"
import { normalizePhone } from "@/lib/whatsapp"
import { PROPERTY_TYPE_LABELS, type PropertyType } from "@/lib/constants"
import type { PropertyDetail, SiteSettings } from "@/types"

// Only fields that are actually filled in are emitted — structured data must be truthful.

/** One id for the company on every page, so search engines join what each page says about it. */
const COMPANY_ID = absoluteUrl("/#company")

export function agentSchema(s: SiteSettings) {
  const phone = normalizePhone(s.phone)
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": COMPANY_ID,
    name: s.company_name,
    url: absoluteUrl("/"),
    ...(s.logo_path ? { logo: storageUrl(s.logo_path) } : {}),
    ...(s.hero_image_path ? { image: storageUrl(s.hero_image_path) } : {}),
    ...(s.about_description ? { description: s.about_description } : {}),
    ...(phone ? { telephone: `+${phone}` } : {}),
    ...(s.email ? { email: s.email } : {}),
    ...(s.address ? { address: s.address } : {}),
    ...(s.office_maps_url ? { hasMap: s.office_maps_url } : {}),
    ...(Object.values(s.social_links).length ? { sameAs: Object.values(s.social_links) } : {}),
  }
}

/** Homepage only. Google reads the site name it shows in results from this. */
export function websiteSchema(s: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: s.company_name,
    url: absoluteUrl("/"),
    publisher: { "@id": COMPANY_ID },
  }
}

export function listingSchema(p: PropertyDetail, path: string) {
  const images = p.images.map((i) => storageUrl(i.storage_path)).filter(Boolean)
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    url: absoluteUrl(path),
    datePosted: p.created_at,
    ...(p.description ? { description: p.description } : {}),
    ...(images.length ? { image: images } : {}),
    about: {
      "@type": "Accommodation",
      name: PROPERTY_TYPE_LABELS[p.property_type as PropertyType],
      ...(p.bedrooms !== null ? { numberOfBedrooms: p.bedrooms } : {}),
      ...(p.bathrooms !== null ? { numberOfBathroomsTotal: p.bathrooms } : {}),
      ...(p.area
        ? {
            floorSize: {
              "@type": "QuantitativeValue",
              value: p.area,
              unitText: p.area_unit === "sqft" ? "sq ft" : p.area_unit === "sqyd" ? "sq yd" : "acre",
            },
          }
        : {}),
      ...(p.city || p.locality
        ? {
            address: {
              "@type": "PostalAddress",
              ...(p.locality ? { streetAddress: p.locality } : {}),
              ...(p.city ? { addressLocality: p.city } : {}),
              addressCountry: "IN",
            },
          }
        : {}),
    },
    ...(p.price !== null
      ? {
          offers: {
            "@type": "Offer",
            price: p.price,
            priceCurrency: p.currency,
            availability: p.status === "available" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
            businessFunction: p.listing_type === "rent" ? "https://schema.org/LeaseOut" : "https://schema.org/Sell",
          },
        }
      : {}),
  }
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

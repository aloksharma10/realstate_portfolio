import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cacheLife, cacheTag } from "next/cache"
import {
  Bath,
  BedDouble,
  Building2,
  CalendarCheck,
  ExternalLink,
  Home,
  MapPin,
  Maximize2,
  Phone,
  Sofa,
  Tag,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { ModernPropertyDetail } from "@/components/modern/property-detail"
import { JsonLd } from "@/components/shared/json-ld"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { Reveal } from "@/components/motion/reveal"
import { PropertyGallery } from "@/components/properties/property-gallery"
import { PropertyGrid } from "@/components/properties/property-grid"
import { ShareButton } from "@/components/properties/share-button"
import { MobileCtaBar } from "@/components/properties/mobile-cta-bar"
import { StatusRibbon, FeaturedBadge, ListingBadge } from "@/components/properties/property-badges"
import { EnquiryForm } from "@/components/website/enquiry-form"
import { Breadcrumbs } from "@/components/website/page-header"
import { SectionHeading } from "@/components/website/section-heading"
import {
  FURNISHING_LABELS,
  LISTING_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  STATUS_LABELS,
  type Furnishing,
  type ListingType,
  type PropertyStatus,
  type PropertyType,
} from "@/lib/constants"
import { getPropertyBySlug, getPublishedSlugs, getRelatedProperties } from "@/lib/data/properties"
import { getSiteSettings } from "@/lib/data/settings"
import { formatArea, formatLocation, formatPrice } from "@/lib/format"
import { absoluteUrl, metaDescription, pageMetadata } from "@/lib/seo"
import { IS_MODERN } from "@/lib/site"
import { breadcrumbSchema, listingSchema } from "@/lib/structured-data"
import { storageUrl } from "@/lib/supabase/env"
import { propertyEnquiryMessage, telUrl, whatsappUrl } from "@/lib/whatsapp"

const PLACEHOLDER = "__placeholder__"

/** Prerender every published listing at build time; new ones render on first visit and are then cached. */
export async function generateStaticParams() {
  const rows = await getPublishedSlugs()
  // Next requires at least one entry; the placeholder renders a 404.
  return rows.length ? rows.map((r) => ({ slug: r.slug })) : [{ slug: PLACEHOLDER }]
}

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
  "use cache"
  cacheLife("content")
  const { slug } = await params
  cacheTag("properties", `property:${slug}`)
  const p = await getPropertyBySlug(slug)
  if (!p) return { title: "Property not found", robots: { index: false } }
  const location = formatLocation(p)
  return pageMetadata({
    title: `${p.title}${location ? ` in ${location}` : ""}`,
    description: metaDescription(
      p.description,
      `${PROPERTY_TYPE_LABELS[p.property_type as PropertyType]} ${LISTING_TYPE_LABELS[p.listing_type as ListingType].toLowerCase()}${location ? ` in ${location}` : ""} — ${formatPrice(p, "full")}.`
    ),
    path: `/properties/${p.slug}`,
    image: storageUrl(p.images[0]?.storage_path),
    imageAlt: p.images[0]?.alt_text ?? p.title,
  })
}

export default async function PropertyPage({ params }: PageProps<"/properties/[slug]">) {
  const { slug } = await params
  // Unknown or unpublished slug → not-found page with noindex. Browsers get HTTP 200 (the shell has already
  // started streaming); Googlebot gets a real 404. See README "Known limits".
  const [property, settings] = await Promise.all([getPropertyBySlug(slug), getSiteSettings()])
  if (!property) notFound()

  const related = await getRelatedProperties(property, IS_MODERN ? 4 : 3)
  const path = `/properties/${property.slug}`
  const price = formatPrice(property, "full")
  const location = formatLocation(property)
  const available = property.status === "available"
  const waMessage = available
    ? propertyEnquiryMessage(property, absoluteUrl(path))
    : `Hello, I saw "${property.title}" (${STATUS_LABELS[property.status as PropertyStatus].toLowerCase()}) on your website. Do you have similar properties available?`
  const wa = whatsappUrl(settings.whatsapp_number, waMessage)
  const tel = telUrl(settings.phone)

  const facts: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: Home, label: "Property type", value: PROPERTY_TYPE_LABELS[property.property_type as PropertyType] },
    { icon: Tag, label: "Listing", value: LISTING_TYPE_LABELS[property.listing_type as ListingType] },
    ...(property.bedrooms !== null ? [{ icon: BedDouble, label: "Bedrooms", value: String(property.bedrooms) }] : []),
    ...(property.bathrooms !== null ? [{ icon: Bath, label: "Bathrooms", value: String(property.bathrooms) }] : []),
    ...(property.area ? [{ icon: Maximize2, label: "Area", value: formatArea(property.area, property.area_unit) ?? "" }] : []),
    ...(property.furnishing
      ? [{ icon: Sofa, label: "Furnishing", value: FURNISHING_LABELS[property.furnishing as Furnishing] }]
      : []),
    { icon: CalendarCheck, label: "Availability", value: STATUS_LABELS[property.status as PropertyStatus] },
    ...(property.city ? [{ icon: Building2, label: "City", value: property.city }] : []),
  ]

  const enquiryMessage = available
    ? `I'm interested in "${property.title}". Please share more details.`
    : `I saw "${property.title}". Please let me know about similar properties.`
  const structuredData = (
    <>
      <JsonLd data={listingSchema(property, path)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Properties", path: "/properties" },
          { name: property.title, path },
        ])}
      />
    </>
  )

  if (IS_MODERN) {
    return (
      <>
        {structuredData}
        <ModernPropertyDetail
          c={settings.page_content.modern}
          property={property}
          related={related}
          facts={facts}
          url={absoluteUrl(path)}
          whatsappHref={wa}
          phoneHref={tel}
          phone={settings.phone}
          enquiryMessage={enquiryMessage}
        />
      </>
    )
  }

  return (
    <>
      {structuredData}

      <div className="container-page pt-[calc(var(--header-height)+1.75rem)] pb-28 lg:pb-24">
        <Breadcrumbs crumbs={[{ name: "Home", href: "/" }, { name: "Properties", href: "/properties" }, { name: property.title }]} />

        <header className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <div className="animate-rise flex flex-wrap items-center gap-2">
              {property.is_featured ? <FeaturedBadge /> : null}
              <ListingBadge type={property.listing_type} className="border border-border bg-card" />
              <StatusRibbon status={property.status} />
            </div>
            <h1 className="animate-rise mt-4 text-title text-primary" style={{ animationDelay: "80ms" }}>
              {property.title}
            </h1>
            {location ? (
              <p className="animate-rise mt-3 flex items-center gap-2 text-muted-foreground" style={{ animationDelay: "160ms" }}>
                <MapPin className="size-4 text-gold-ink" aria-hidden />
                {location}
              </p>
            ) : null}
          </div>
          <div className="animate-rise flex flex-col items-start gap-3 md:items-end" style={{ animationDelay: "200ms" }}>
            <p className="font-display text-4xl leading-none font-medium text-primary md:text-5xl">{price}</p>
            <div className="flex items-center gap-2">
              {property.is_negotiable && property.price !== null ? (
                <span className="text-xs font-semibold tracking-[0.14em] text-gold-ink uppercase">Negotiable</span>
              ) : null}
              <ShareButton title={property.title} url={absoluteUrl(path)} />
            </div>
          </div>
        </header>

        <div className="animate-rise mt-8 [&_button.group]:rounded-lg [&_button>span:not([aria-hidden])]:rounded-md" style={{ animationDelay: "260ms" }}>
          <PropertyGallery images={property.images} title={property.title} />
        </div>

        <div className="mt-14 grid gap-14 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <div className="space-y-14">
            <Reveal as="section" aria-labelledby="facts-heading">
              <h2 id="facts-heading" className="text-subtitle text-primary">
                Key details
              </h2>
              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 xl:grid-cols-4">
                {facts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="bg-card p-5">
                    <dt className="flex items-center gap-2 text-xs tracking-wide text-muted-foreground uppercase">
                      <Icon className="size-3.5 text-gold-ink" aria-hidden />
                      {label}
                    </dt>
                    <dd className="mt-2 font-medium text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            {property.description ? (
              <Reveal as="section" aria-labelledby="description-heading">
                <h2 id="description-heading" className="text-subtitle text-primary">
                  About this property
                </h2>
                <div className="mt-5 space-y-4 text-base leading-relaxed whitespace-pre-line text-foreground/85">
                  {property.description}
                </div>
              </Reveal>
            ) : null}

            {location || property.address || property.google_maps_url ? (
              <Reveal as="section" aria-labelledby="location-heading">
                <h2 id="location-heading" className="text-subtitle text-primary">
                  Location
                </h2>
                <div className="mt-5 flex flex-col gap-5 rounded-lg border border-border bg-secondary/50 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-gold-ink" aria-hidden />
                    <div>
                      {property.address ? <p className="font-medium text-foreground">{property.address}</p> : null}
                      {location ? <p className="text-muted-foreground">{location}</p> : null}
                    </div>
                  </div>
                  {property.google_maps_url ? (
                    <Button asChild variant="outline" size="lg">
                      <a href={property.google_maps_url} target="_blank" rel="noopener noreferrer">
                        Open in Google Maps
                        <ExternalLink aria-hidden />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </Reveal>
            ) : null}
          </div>

          <aside aria-label="Enquire about this property" className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:self-start">
            <div className="overflow-hidden rounded-lg border border-border bg-card shadow-soft">
              <div className="border-b border-border bg-primary p-6 text-white">
                <p className="text-xs tracking-[0.16em] text-white/60 uppercase">
                  {available ? LISTING_TYPE_LABELS[property.listing_type as ListingType] : STATUS_LABELS[property.status as PropertyStatus]}
                </p>
                <p className="mt-1 font-display text-3xl font-medium">{price}</p>
                {property.is_negotiable && property.price !== null ? (
                  <p className="mt-1 text-sm text-gold">Price negotiable</p>
                ) : null}
              </div>
              <div className="space-y-3 p-6">
                {wa ? (
                  <Button asChild variant="whatsapp" size="lg" className="w-full">
                    <a href={wa} target="_blank" rel="noopener noreferrer">
                      <WhatsAppIcon className="size-4" />
                      {available ? "Enquire on WhatsApp" : "Ask about similar properties"}
                    </a>
                  </Button>
                ) : null}
                {tel ? (
                  <Button asChild variant="outline" size="lg" className="w-full">
                    <a href={tel}>
                      <Phone aria-hidden />
                      {settings.phone}
                    </a>
                  </Button>
                ) : null}
              </div>
              <div className="border-t border-border p-6">
                <h2 className="mb-4 font-display text-xl text-primary">
                  {available ? "Request details or a visit" : "Enquire about similar properties"}
                </h2>
                <EnquiryForm
                  compact
                  propertyId={property.id}
                  whatsappHref={wa}
                  defaultMessage={enquiryMessage}
                />
              </div>
            </div>
          </aside>
        </div>
      </div>

      {related.length ? (
        <section aria-labelledby="related-heading" className="border-t border-border bg-secondary/50 py-20 md:py-24">
          <div className="container-page">
            <SectionHeading eyebrow="You may also like" title="Similar properties" className="mb-12" />
            <PropertyGrid properties={related} />
          </div>
        </section>
      ) : null}

      <MobileCtaBar price={formatPrice(property)} whatsappHref={wa} phoneHref={tel} />
    </>
  )
}

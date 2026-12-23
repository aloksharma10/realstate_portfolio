import { ExternalLink, MapPin, Phone, type LucideIcon } from "lucide-react"

import { MobileCtaBar } from "@/components/properties/mobile-cta-bar"
import { PropertyGallery } from "@/components/properties/property-gallery"
import { ShareButton } from "@/components/properties/share-button"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { Button } from "@/components/ui/button"
import { EnquiryForm } from "@/components/website/enquiry-form"
import { Breadcrumbs } from "@/components/website/page-header"
import { formatLocation, formatPrice } from "@/lib/format"
import type { ModernContent } from "@/lib/validations/content"
import type { PropertyCard, PropertyDetail } from "@/types"
import { EmiCalculator } from "./emi-calculator"
import { ModernPropertyGrid } from "./property-card"
import { GuideList } from "./sections"
import { ListingPill, SectionTitle } from "./ui"

export function ModernPropertyDetail({
  c,
  property,
  related,
  facts,
  url,
  whatsappHref,
  phoneHref,
  phone,
  enquiryMessage,
}: {
  c: ModernContent
  property: PropertyDetail
  related: PropertyCard[]
  facts: { icon: LucideIcon; label: string; value: string }[]
  url: string
  whatsappHref: string | null
  phoneHref: string | null
  phone: string | null
  enquiryMessage: string
}) {
  const location = formatLocation(property)
  const available = property.status === "available"
  const forSale = property.listing_type === "sale"
  const guides = c.show.guides ? c.guides.filter((g) => g.show_on === "both" || g.show_on === property.listing_type).slice(0, 4) : []

  return (
    <>
      <div className="container-page pt-6 pb-28 lg:pb-20">
        <Breadcrumbs crumbs={[{ name: "Home", href: "/" }, { name: "Properties", href: "/properties" }, { name: property.title }]} />
        <div className="mt-5 md:overflow-hidden md:rounded-3xl [&_button>span:not([aria-hidden])]:rounded-lg">
          <PropertyGallery images={property.images} title={property.title} />
        </div>

        <div className="mt-8 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_1fr]">
          <div className="space-y-12">
            <header>
              <div className="flex items-center justify-between gap-4">
                <ListingPill listingType={property.listing_type} status={property.status} className={available ? "bg-secondary text-primary" : undefined} />
                <ShareButton title={property.title} url={url} />
              </div>
              <h1 className="mt-4 text-3xl leading-[1.1] font-bold tracking-[-0.03em] md:text-[2.75rem]">{property.title}</h1>
              {location ? (
                <p className="mt-3 flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                  {location}
                </p>
              ) : null}
            </header>

            <section aria-labelledby="facts-heading">
              <h2 id="facts-heading" className="text-2xl font-bold tracking-tight">
                Key details
              </h2>
              <dl className="mt-4 grid gap-x-10 sm:grid-cols-2">
                {facts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3 border-b py-3.5">
                    <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="ml-auto text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {property.description ? (
              <section aria-labelledby="description-heading">
                <h2 id="description-heading" className="text-2xl font-bold tracking-tight">
                  About this property
                </h2>
                <p className="mt-4 max-w-[68ch] leading-relaxed whitespace-pre-line text-foreground/85">{property.description}</p>
              </section>
            ) : null}

            {property.address || property.google_maps_url ? (
              <section aria-labelledby="location-heading">
                <h2 id="location-heading" className="text-2xl font-bold tracking-tight">
                  Location
                </h2>
                <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-secondary p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div>
                    {property.address ? <p className="font-medium">{property.address}</p> : null}
                    {location ? <p className="text-muted-foreground">{location}</p> : null}
                  </div>
                  {property.google_maps_url ? (
                    <Button asChild variant="outline" size="lg" className="rounded-full">
                      <a href={property.google_maps_url} target="_blank" rel="noopener noreferrer">
                        Open in Google Maps
                        <ExternalLink aria-hidden />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </section>
            ) : null}
          </div>

          {/* Spans both rows on desktop. On phones it comes before the calculator, so the form is not pushed down. */}
          <aside aria-label="Enquire about this property" className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:row-span-2 lg:self-start">
            <div className="rounded-3xl border bg-card p-6 shadow-lift">
              <p className="text-3xl font-bold tracking-tight">{formatPrice(property, "full")}</p>
              {property.is_negotiable && property.price !== null ? <p className="mt-1 text-sm text-muted-foreground">Price is negotiable</p> : null}
              <div className="mt-5 grid gap-2.5 empty:hidden">
                {whatsappHref ? (
                  <Button asChild variant="whatsapp" size="lg">
                    <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                      <WhatsAppIcon className="size-4" />
                      {available ? "Ask on WhatsApp" : "Ask about similar properties"}
                    </a>
                  </Button>
                ) : null}
                {phoneHref ? (
                  <Button asChild variant="outline" size="lg">
                    <a href={phoneHref}>
                      <Phone aria-hidden />
                      {phone}
                    </a>
                  </Button>
                ) : null}
              </div>
              <h2 className="mt-7 mb-4 border-t pt-6 text-lg font-semibold">
                {available ? "Ask for details or a visit" : "Ask about similar properties"}
              </h2>
              <EnquiryForm compact propertyId={property.id} whatsappHref={whatsappHref} defaultMessage={enquiryMessage} />
            </div>
          </aside>

          {available ? (
            <div className="space-y-12">
              {c.show.loan && forSale && property.price ? (
                <section aria-labelledby="emi-heading">
                  <h2 id="emi-heading" className="mb-4 text-2xl font-bold tracking-tight">
                    {c.texts.loan_property_title}
                  </h2>
                  <EmiCalculator start={{ ...c.loan, price: property.price }} note={c.texts.loan_note} />
                </section>
              ) : null}

              {guides.length ? (
                <section aria-labelledby="before-heading">
                  <h2 id="before-heading" className="mb-4 text-2xl font-bold tracking-tight">
                    {c.texts.guides_property_title}
                  </h2>
                  <GuideList guides={guides} />
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {related.length ? (
        <section aria-labelledby="related-heading" className="border-t bg-secondary/60 py-14 md:py-20">
          <div className="container-page">
            <SectionTitle id="related-heading" title={c.texts.property_similar_title} />
            <ModernPropertyGrid properties={related} />
          </div>
        </section>
      ) : null}

      <MobileCtaBar price={formatPrice(property)} whatsappHref={whatsappHref} phoneHref={phoneHref} />
    </>
  )
}

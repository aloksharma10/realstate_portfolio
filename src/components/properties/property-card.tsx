import Link from "next/link"
import { cn } from "cn"
import { ArrowUpRight, MapPin } from "lucide-react"

import { PROPERTY_TYPE_LABELS, type PropertyType } from "@/lib/constants"
import { formatLocation, formatPrice } from "@/lib/format"
import type { PropertyCard as PropertyCardData } from "@/types"
import { PropertyPhoto } from "./property-photo"
import { PropertySpecs } from "./property-specs"
import { FeaturedBadge, ListingBadge, StatusRibbon } from "./property-badges"

/** Hover effects are pure CSS (image zoom, card lift, gold underline) — no JavaScript needed. */
export function PropertyCard({ property, className }: { property: PropertyCardData; className?: string }) {
  const location = formatLocation(property)
  const sold = property.status !== "available"

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg border border-border/70 bg-card transition-[transform,box-shadow,border-color] duration-500 ease-out hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift motion-reduce:hover:translate-y-0",
        className
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <PropertyPhoto
          image={property.cover}
          fallbackAlt={property.title}
          sizes="(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw"
          className={cn(
            "transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100",
            sold && "grayscale-[35%]"
          )}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-deep/70 via-navy-deep/0 to-navy-deep/0" />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          {property.is_featured ? <FeaturedBadge /> : null}
          <ListingBadge type={property.listing_type} />
        </div>
        <StatusRibbon status={property.status} className="absolute top-4 right-4" />
        <p className="absolute bottom-4 left-5 font-display text-[1.9rem] leading-none font-medium text-white drop-shadow-sm">
          {formatPrice(property)}
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 pb-6">
        <p className="eyebrow text-[0.65rem]">{PROPERTY_TYPE_LABELS[property.property_type as PropertyType]}</p>
        <h3 className="font-display text-[1.45rem] leading-snug font-medium text-primary">
          <Link
            href={`/properties/${property.slug}`}
            prefetch
            className="bg-[linear-gradient(var(--gold),var(--gold))] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_1px] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {property.title}
          </Link>
        </h3>
        {location ? (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0 text-gold-ink" aria-hidden />
            {location}
          </p>
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border/70 pt-4">
          <PropertySpecs {...property} />
          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold tracking-[0.12em] text-primary uppercase">
            View details
            <ArrowUpRight
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
          </span>
        </div>
      </div>
      {/* Keyboard focus ring for the whole card (the title link covers the card via ::after) */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-ring/50 transition-shadow group-has-[a:focus-visible]:ring-3"
      />
    </article>
  )
}

import Link from "next/link"
import { cn } from "cn"
import { MapPin } from "lucide-react"

import { Stagger, StaggerItem } from "@/components/motion/reveal"
import { PropertyPhoto } from "@/components/properties/property-photo"
import { PropertySpecs } from "@/components/properties/property-specs"
import { PROPERTY_TYPE_LABELS, type PropertyType } from "@/lib/constants"
import { formatLocation, formatPrice } from "@/lib/format"
import type { PropertyCard } from "@/types"
import { ListingPill } from "./ui"

/** Photo card for grids (default), or a wide row with the photo on the left (`wide`) for the listings page. */
export function ModernPropertyCard({ property: p, wide = false }: { property: PropertyCard; wide?: boolean }) {
  const location = formatLocation(p)
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-[box-shadow,border-color] duration-300 hover:border-primary/30 hover:shadow-lift has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50",
        wide && "sm:flex-row"
      )}
    >
      <div className={cn("relative aspect-[4/3] shrink-0 overflow-hidden bg-muted", wide && "sm:aspect-auto sm:min-h-56 sm:w-[42%]")}>
        <PropertyPhoto
          image={p.cover}
          fallbackAlt={p.title}
          sizes={wide ? "(min-width: 1024px) 380px, (min-width: 640px) 42vw, 100vw" : "(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"}
          className={cn(
            "transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100",
            p.status !== "available" && "grayscale-[40%]"
          )}
        />
        <ListingPill listingType={p.listing_type} status={p.status} className="absolute top-3 left-3" />
      </div>

      <div className={cn("flex flex-1 flex-col gap-1.5 p-4", wide && "sm:p-6")}>
        {/* flex-wrap: "Negotiable" moves under the price on a narrow card instead of sticking out of it. */}
        <p className={cn("flex flex-wrap items-baseline gap-x-2 text-xl leading-tight font-bold tracking-tight", wide && "sm:text-2xl")}>
          {formatPrice(p)}
          {p.is_negotiable && p.price !== null ? (
            <span className="text-xs font-medium tracking-normal text-muted-foreground">Negotiable</span>
          ) : null}
        </p>
        <h3 className={cn("leading-snug font-medium", wide && "sm:text-lg")}>
          <Link
            href={`/properties/${p.slug}`}
            prefetch
            className="group-hover:text-primary after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {p.title}
          </Link>
        </h3>
        {location ? (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            {location}
          </p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-3">
          {wide ? <span className="text-[0.8rem] font-medium">{PROPERTY_TYPE_LABELS[p.property_type as PropertyType]}</span> : null}
          <PropertySpecs {...p} />
        </div>
      </div>
    </article>
  )
}

export function ModernPropertyGrid({ properties }: { properties: PropertyCard[] }) {
  return (
    <Stagger as="ul" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {properties.map((p) => (
        <StaggerItem as="li" key={p.id}>
          <ModernPropertyCard property={p} />
        </StaggerItem>
      ))}
    </Stagger>
  )
}

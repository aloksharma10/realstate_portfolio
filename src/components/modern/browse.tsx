import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"
import { ArrowRight, Building2, LandPlot, Store, type LucideIcon } from "lucide-react"

import { Reveal } from "@/components/motion/reveal"
import { PROPERTY_TYPE_LABELS, type ListingType, type PropertyType } from "@/lib/constants"
import { storageUrl } from "@/lib/supabase/env"
import { priceBands, type ContentPhoto, type ModernContent } from "@/lib/validations/content"
import { filtersToQuery } from "@/lib/validations/filters"
import type { PageContent } from "@/lib/validations/settings"
import { SectionTitle } from "./ui"

/** `src` is shown until the owner uploads their own photo. */
const PHOTO_TYPES: { type: PropertyType & ContentPhoto; src: string }[] = [
  { type: "apartment", src: "/images/modern/apartment.jpg" },
  { type: "villa", src: "/images/modern/villa.jpg" },
  { type: "independent_house", src: "/images/modern/house.jpg" },
  { type: "builder_floor", src: "/images/modern/floor.jpg" },
  { type: "office", src: "/images/modern/office.jpg" },
]
const MORE_TYPES: { type: PropertyType; icon: LucideIcon }[] = [
  { type: "plot", icon: LandPlot },
  { type: "shop", icon: Store },
  { type: "commercial", icon: Building2 },
]

const typeHref = (type: PropertyType) => `/properties${filtersToQuery({ type, status: "available" })}`

/** Every property type, then shortcuts by budget. The number of listings shows only when there are some. */
export function BrowseByType({ c, photos, counts }: { c: ModernContent; photos: PageContent["photos"]; counts: Map<PropertyType, number> }) {
  if (!c.show.browse) return null
  return (
    <section aria-labelledby="types-heading" className="container-page py-16 md:py-24">
      <SectionTitle id="types-heading" title={c.texts.browse_title} description={c.texts.browse_text} />
      <Reveal>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:h-[34rem] lg:grid-cols-4 lg:grid-rows-2">
          {PHOTO_TYPES.map(({ type, src }, i) => (
            <li key={type} className={cn("relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto", i === 0 && "col-span-2 aspect-[4/3] lg:row-span-2")}>
              <Link
                href={typeHref(type)}
                className="group absolute inset-0 flex flex-col justify-end overflow-hidden rounded-2xl bg-navy-deep p-4 text-white focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none sm:p-5"
              >
                <Image
                  src={storageUrl(photos[type]) ?? src}
                  alt=""
                  fill
                  sizes={i === 0 ? "(min-width: 1024px) 600px, 100vw" : "(min-width: 1024px) 300px, 50vw"}
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
                />
                <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-transparent" />
                <span className={cn("relative flex items-baseline gap-2 leading-tight font-semibold", i === 0 ? "text-2xl" : "text-base sm:text-lg")}>
                  {PROPERTY_TYPE_LABELS[type]}
                  <Count n={counts.get(type)} className="text-white/85" />
                </span>
                <span className={cn("relative mt-1 text-sm text-white/85", i !== 0 && "hidden sm:block lg:line-clamp-2")}>{c.types[type]}</span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-4 grid gap-3 sm:gap-4 md:grid-cols-3">
          {MORE_TYPES.map(({ type, icon: Icon }) => (
            <li key={type}>
              <Link
                href={typeHref(type)}
                className="group flex h-full items-center gap-4 rounded-2xl border p-4 transition-colors hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none sm:p-5"
              >
                <Icon className="size-6 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2 font-semibold">
                    {PROPERTY_TYPE_LABELS[type]}
                    <Count n={counts.get(type)} className="text-muted-foreground" />
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{c.types[type]}</span>
                </span>
                <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>

      <div className="mt-12 grid gap-8 md:grid-cols-2 md:gap-12">
        <BudgetLinks listing="sale" title={c.texts.browse_buy_title} limits={c.buy_limits} />
        <BudgetLinks listing="rent" title={c.texts.browse_rent_title} limits={c.rent_limits} />
      </div>
    </section>
  )
}

function Count({ n, className }: { n: number | undefined; className?: string }) {
  if (!n) return null
  return (
    <span className={cn("text-sm font-normal", className)}>
      {n}
      <span className="sr-only"> available</span>
    </span>
  )
}

function BudgetLinks({ listing, title, limits }: { listing: ListingType; title: string; limits: ModernContent["buy_limits"] }) {
  const bands = priceBands(limits)
  if (!bands.length) return null
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {bands.map(({ label, ...range }) => (
          <li key={label}>
            <Link
              href={`/properties${filtersToQuery({ listing, ...range })}`}
              className="block rounded-full border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

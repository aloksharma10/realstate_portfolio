import Link from "next/link"
import { Suspense } from "react"

import { Stagger, StaggerItem } from "@/components/motion/reveal"
import { Pagination } from "@/components/properties/pagination"
import { ResultsArea } from "@/components/properties/property-browser"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EnquiryForm } from "@/components/website/enquiry-form"
import { LISTING_TYPE_LABELS, PAGE_SIZE, PROPERTY_TYPE_LABELS } from "@/lib/constants"
import { getCities, searchProperties } from "@/lib/data/properties"
import { getSiteSettings } from "@/lib/data/settings"
import { formatPriceShort } from "@/lib/format"
import type { ModernContent } from "@/lib/validations/content"
import { filtersToQuery, parseFilters, type PropertyFilters } from "@/lib/validations/filters"
import { whatsappUrl } from "@/lib/whatsapp"
import { ModernPropertyBrowser } from "./property-browser"
import { ModernPropertyCard } from "./property-card"
import { CheckList } from "./sections"
import { PageIntro } from "./ui"

type Props = Pick<PageProps<"/properties">, "searchParams">

export async function ModernListings({ searchParams }: Props) {
  const { texts } = (await getSiteSettings()).page_content.modern
  return (
    <>
      <PageIntro
        title={texts.listings_title}
        description={texts.listings_text}
        crumb="Properties"
      />
      <Suspense fallback={<ListingsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function Results({ searchParams }: Props) {
  const filters = parseFilters(await searchParams)
  const [{ items, total }, cities, settings] = await Promise.all([searchProperties(filters), getCities(), getSiteSettings()])

  return (
    <ModernPropertyBrowser filters={filters} cities={cities} total={total}>
      <ResultsArea>
        {items.length ? (
          <>
            <Stagger as="ul" immediate key={filtersToQuery(filters)} className="grid gap-5">
              {items.map((p) => (
                <StaggerItem as="li" key={p.id}>
                  <ModernPropertyCard property={p} wide />
                </StaggerItem>
              ))}
            </Stagger>
            <Pagination
              page={filters.page}
              totalPages={Math.ceil(total / PAGE_SIZE)}
              hrefFor={(page) => `/properties${filtersToQuery({ ...filters, page })}`}
              className="mt-12 [&>a]:rounded-lg"
            />
          </>
        ) : (
          <NoResults
            c={settings.page_content.modern}
            filters={filters}
            whatsappHref={whatsappUrl(settings.whatsapp_number, "Hello, I'm looking for a property. My requirements are: ")}
          />
        )}
      </ResultsArea>
    </ModernPropertyBrowser>
  )
}

/** Nothing to show: offer the enquiry form with the search already written out, so the visit isn't wasted. */
function NoResults({ c, filters, whatsappHref }: { c: ModernContent; filters: PropertyFilters; whatsappHref: string | null }) {
  const filtered = filtersToQuery({ ...filters, sort: "recommended", page: 1 }) !== ""
  return (
    <div className="grid gap-8 rounded-3xl bg-secondary p-6 sm:p-8 xl:grid-cols-[1fr_1.2fr] xl:gap-12">
      <div>
        <h2 className="text-2xl leading-snug font-bold tracking-tight">
          {filtered ? c.texts.listings_none_title : c.texts.listings_empty_title}
        </h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          {filtered ? c.texts.listings_none_text : c.texts.listings_empty_text}
        </p>
        {c.tell_us.length ? <h3 className="mt-7 mb-3 font-semibold">Useful to include</h3> : null}
        <CheckList items={c.tell_us} className="text-muted-foreground" />
        {filtered ? (
          <Button asChild variant="outline" size="lg" className="mt-6 rounded-full">
            <Link href="/properties">Clear filters</Link>
          </Button>
        ) : null}
      </div>
      <div className="rounded-2xl border bg-card p-5 sm:p-6">
        <EnquiryForm compact whatsappHref={whatsappHref} defaultMessage={describeSearch(filters)} />
      </div>
    </div>
  )
}

function describeSearch(f: PropertyFilters): string | undefined {
  const parts = [
    f.type ? PROPERTY_TYPE_LABELS[f.type] : null,
    f.listing ? LISTING_TYPE_LABELS[f.listing].toLowerCase() : null,
    f.city ? `in ${f.city}` : null,
    f.min ? `from ${formatPriceShort(f.min)}` : null,
    f.max ? `up to ${formatPriceShort(f.max)}` : null,
  ].filter(Boolean)
  return parts.length ? `I'm looking for: ${parts.join(" ")}.` : undefined
}

function ListingsSkeleton() {
  return (
    <div className="container-page grid items-start gap-8 pt-8 pb-24 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
      <Skeleton className="hidden h-[33rem] rounded-2xl lg:block" />
      <div className="grid gap-5">
        <Skeleton className="h-11" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-72 rounded-2xl sm:h-56" />
        ))}
      </div>
    </div>
  )
}
